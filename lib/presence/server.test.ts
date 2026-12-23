import { describe, expect, it, vi } from "vitest";

import { recordVisit } from "./server";

const MIDNIGHT = Date.parse("2026-12-24T00:00:00Z");

describe("anonymous presence", () => {
  it("deduplicates a browser across visits without sending its cookie to Redis", async () => {
    const redis = { eval: vi.fn().mockResolvedValue([3, 2]) };
    const first = await recordVisit(redis, undefined, MIDNIGHT - 90_000);
    const next = await recordVisit(redis, first.cookie, MIDNIGHT - 30_000);
    const other = await recordVisit(redis, undefined, MIDNIGHT - 20_000);
    expect(first.counts).toEqual({ today: 3, active: 2 });
    expect(first.expires.getTime()).toBe(MIDNIGHT + 300_000);
    expect(next.cookie).toBe(first.cookie);
    expect(other.cookie).not.toBe(first.cookie);
    const [a, b, c] = redis.eval.mock.calls.map((call) => call[2][1]);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(first.cookie).not.toContain(a);
    expect(redis.eval.mock.calls[1]?.[2][3]).toBe(MIDNIGHT - 330_000);
  });

  it("moves a returning browser out of yesterday's trailing five minutes just once", async () => {
    const redis = { eval: vi.fn().mockResolvedValue([1, 3]) };
    const prior = await recordVisit(redis, undefined, MIDNIGHT - 1);
    const next = await recordVisit(redis, prior.cookie, MIDNIGHT);
    const concurrent = await recordVisit(redis, prior.cookie, MIDNIGHT + 1);
    expect(next.cookie).not.toBe(prior.cookie);
    expect(next.cookie).toBe(concurrent.cookie);
    expect(next.counts).toEqual({ today: 1, active: 3 });
    const [before, after] = redis.eval.mock.calls;
    expect(after?.[1][1]).toBe(before?.[1][0]);
    expect(after?.[2][4]).toBe(before?.[2][1]);
    await recordVisit(redis, prior.cookie, MIDNIGHT + 300_000);
    expect(redis.eval.mock.lastCall?.[1]).toHaveLength(1);
    expect(redis.eval.mock.lastCall?.[2][4]).toBe("");
  });

  it.each([[null], [[0, 0]], [[4, null]], [[-1, 2]], [[2, 1.5]], [["3", 2]]])(
    "rejects unavailable or malformed counters (%j)",
    async (result) => {
      const redis = { eval: vi.fn().mockResolvedValue(result) };
      await expect(recordVisit(redis, "invalid")).rejects.toThrow("Invalid presence");
    },
  );
});
