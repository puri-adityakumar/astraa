import { randomUUID } from "node:crypto";
import { getCache } from "@vercel/functions";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScoreCache } from "./score-cache";

const leaders = [{ name: "BEST", score: 42 }];

beforeEach(() => {
  vi.stubEnv("RUNTIME_CACHE_DISABLE_BUILD_CACHE", "true");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("Arcade read cache", () => {
  it("preserves score-specific handles and thumbnails across workers", async () => {
    const namespace = randomUUID();
    const entries = [
      { name: "X", score: 3, social: { platform: "x", handle: "sample", photo: "YWJj" } },
      { name: "IG", score: 2, social: { platform: "instagram", handle: "my.game" } },
      { name: "OLD", score: 1 },
    ] as const;
    const query = vi.fn(async () => [...entries]);
    const worker = () => new ScoreCache(namespace, getCache());
    expect(await worker().read("snake", query)).toEqual(entries);
    expect(await worker().read("snake", query)).toEqual(entries);
    expect(query).toHaveBeenCalledOnce();
  });

  it("shares empty boards and collapses concurrent cold reads", async () => {
    const namespace = randomUUID();
    const query = vi.fn(async () => []);
    const workers = Array.from({ length: 4 }, () => new ScoreCache(namespace, getCache()));
    const results = await Promise.all(workers.flatMap((worker) =>
      Array.from({ length: 10 }, () => worker.read("memory", query))));
    expect(results).toEqual(Array(40).fill([]));
    expect(query).toHaveBeenCalledTimes(1);

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 60_000);
    const coldWorker = new ScoreCache(namespace, getCache());
    expect(await coldWorker.read("memory", query)).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 300_000);
    await coldWorker.read("memory", query);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("prevents a late reader or a delayed invalidation from restoring older scores", async () => {
    const namespace = randomUUID();
    const reader = new ScoreCache(namespace, getCache());
    const writer = new ScoreCache(namespace, getCache());
    let release!: (value: never[]) => void;
    const stale = vi.fn(() => new Promise<never[]>((resolve) => { release = resolve; }));
    const first = reader.read("snake", stale);
    await vi.waitFor(() => expect(stale).toHaveBeenCalledOnce());
    await writer.invalidate("snake");
    const fresh = vi.fn(async () => leaders);
    expect(await reader.read("snake", fresh)).toEqual(leaders);
    release([]);
    expect(await first).toEqual([]);
    expect(await writer.read("snake", fresh)).toEqual(leaders);
    expect(fresh).toHaveBeenCalledTimes(1);
    await writer.invalidate("snake");
    expect(await reader.read("snake", fresh)).toEqual(leaders);
    expect(fresh).toHaveBeenCalledTimes(2);
  });

  it("uses a bounded local fallback if the shared cache is down", async () => {
    const cache = getCache();
    const fail = vi.fn(async () => { throw new Error("unavailable"); });
    const worker = new ScoreCache(randomUUID(), {
      ...cache, get: fail, delete: fail, expireTag: fail,
    });
    const query = vi.fn(async () => leaders);
    vi.useFakeTimers({ toFake: ["Date"] });
    await Promise.all(Array.from({ length: 20 }, () => worker.read("dino", query)));
    await worker.read("dino", query);
    expect(fail).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 15_001);
    await worker.read("dino", query);
    expect(query).toHaveBeenCalledTimes(2);
    await worker.invalidate("dino");
    await worker.read("dino", query);
    expect(query).toHaveBeenCalledTimes(3);
  });

  it("rejects old snapshots on the writer if the cache silently ignores purges", async () => {
    const namespace = randomUUID();
    const peer = new ScoreCache(namespace, getCache());
    const writer = new ScoreCache(namespace, {
      ...getCache(), delete: async () => {}, expireTag: async () => {},
    });
    vi.useFakeTimers({ toFake: ["Date"] });
    await peer.read("memory", async () => []);
    vi.setSystemTime(Date.now() + 1000);
    await writer.invalidate("memory");
    const fresh = vi.fn(async () => leaders);
    expect(await writer.read("memory", fresh)).toEqual(leaders);
    expect(await peer.read("memory", fresh)).toEqual(leaders);
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  it("times out a stuck query, backs off, then lets the worker recover", async () => {
    vi.useFakeTimers();
    const worker = new ScoreCache("local");
    const query = vi.fn(async () => leaders)
      .mockImplementationOnce(() => new Promise(() => {}));
    const first = worker.read("memory", query);
    const result = vi.fn();
    void first.catch(result);
    await vi.advanceTimersByTimeAsync(4500);
    expect(result).toHaveBeenCalledOnce();
    await expect(worker.read("memory", query)).rejects.toThrow("timed out");
    expect(query).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5001);
    expect(await worker.read("memory", query)).toEqual(leaders);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("keeps a healthy peer's fill when the first query fails late", async () => {
    const namespace = randomUUID();
    const worker = () => new ScoreCache(namespace, getCache());
    let fail!: (reason: Error) => void;
    const slow = vi.fn(() => new Promise<never>((_, reject) => { fail = reject; }));
    const first = worker().read("memory", slow);
    await vi.waitFor(() => expect(slow).toHaveBeenCalledOnce());
    const fresh = vi.fn(async () => leaders);
    expect(await worker().read("memory", fresh)).toEqual(leaders);
    fail(new Error("late failure"));
    await expect(first).rejects.toThrow("late failure");
    expect(await worker().read("memory", fresh)).toEqual(leaders);
    expect(fresh).toHaveBeenCalledOnce();
  });

  it("limits database retries across workers without inventing an empty board", async () => {
    const namespace = randomUUID();
    const first = new ScoreCache(namespace, getCache());
    const second = new ScoreCache(namespace, getCache());
    const query = vi.fn(async () => leaders).mockRejectedValueOnce(new Error("offline"));
    await expect(first.read("sudoku", query)).rejects.toThrow("offline");
    await expect(first.read("sudoku", query)).rejects.toThrow("offline");
    await expect(second.read("sudoku", query)).rejects.toThrow("offline");
    expect(query).toHaveBeenCalledTimes(1);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 5_001);
    expect(await second.read("sudoku", query)).toEqual(leaders);
    expect(query).toHaveBeenCalledTimes(2);
  });
});
