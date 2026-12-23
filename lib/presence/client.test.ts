import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { observePresence } from "./client";

const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
const request = vi.fn();
const update = vi.fn();
const counts = { today: 17, active: 2 };
const stop: (() => void)[] = [];

function visibility(state: string) {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-23T12:00:00Z"));
  page.visibilityState = "visible";
  const store = new Map<string, string>();
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", {
    cookieEnabled: true,
    locks: { request: (_name: string, enter: () => Promise<unknown>) => enter() },
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key),
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  request.mockImplementation(() => Promise.resolve(Response.json(counts)));
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  stop.splice(0).forEach((close) => close());
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  vi.useRealTimers();
});

describe("visible visits", () => {
  it("skips concurrent fresh tabs when the browser cannot coordinate check-ins", async () => {
    vi.stubGlobal("navigator", { cookieEnabled: true });
    stop.push(observePresence(update), observePresence(update));
    await vi.advanceTimersByTimeAsync(120_000);
    expect(request).not.toHaveBeenCalled();
  });

  it("shares a bodyless, referrer-free measurement between tabs and reloads", async () => {
    stop.push(observePresence(update));
    await vi.advanceTimersByTimeAsync(1000);
    stop.push(observePresence(update));
    await vi.advanceTimersByTimeAsync(1000);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe("/api/presence");
    expect(request.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      referrerPolicy: "no-referrer",
    });
    expect(request.mock.calls[0]?.[1]).not.toHaveProperty("body");
    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenLastCalledWith(counts);
  });

  it("never refreshes hidden tabs, resumes when visible and stops on unmount", async () => {
    visibility("hidden");
    const close = observePresence(update);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(request).not.toHaveBeenCalled();
    visibility("visible");
    await vi.advanceTimersByTimeAsync(120_000);
    expect(request).toHaveBeenCalledTimes(2);
    visibility("hidden");
    await vi.advanceTimersByTimeAsync(600_000);
    expect(request).toHaveBeenCalledTimes(2);
    close();
    visibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("refreshes at UTC midnight and drops unavailable counts", async () => {
    vi.setSystemTime(new Date("2026-12-23T23:59:59Z"));
    stop.push(observePresence(update));
    await vi.advanceTimersByTimeAsync(999);
    expect(update).toHaveBeenLastCalledWith(counts);
    request.mockRejectedValueOnce(new Error("offline"));
    await vi.advanceTimersByTimeAsync(1);
    expect(update).toHaveBeenLastCalledWith(null);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(update).toHaveBeenLastCalledWith(counts);
  });

  it("does not poll a deployment without the shared store", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 204 }));
    stop.push(observePresence(update));
    await vi.advanceTimersByTimeAsync(600_000);
    visibility("hidden");
    visibility("visible");
    expect(request).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(null);
  });
});
