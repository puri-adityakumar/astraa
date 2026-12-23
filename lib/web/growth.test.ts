import { afterEach, describe, expect, it, vi } from "vitest";

import { growthSeries, HOUR, REFRESH_MS, visitorSnapshot } from "./growth";

const checkedAt = "2025-12-31T23:45:00.000Z";
const checked = Date.parse(checkedAt);
const data = {
  checkedAt,
  days: { "2025-12-29": 1, "2025-12-31": 3 },
  hours: { "20": 2, "22": 0, "23": 2 },
  stars: { "2025-12-31": 12 },
  contributors: {},
};

describe("Web Growth", () => {
  it("takes the provider's daily count and keeps gaps distinct from zero", () => {
    const snapshot = visitorSnapshot({ ...data, privateField: true }, checked)!;
    expect(snapshot).toEqual(data);
    expect(growthSeries(snapshot, "hours").map((p) => p.count)).toEqual([2, undefined, 0, 2]);
    expect(growthSeries(snapshot, "days").map((p) => [p.count, p.partial])).toEqual([
      [1, false], [undefined, false], [3, true],
    ]);
    expect(growthSeries(snapshot, "contributors")).toEqual([]);
    expect(growthSeries(snapshot, "stars")).toHaveLength(1);
  });

  it("omits invalid optional series and never infers today's value", () => {
    const days = { "2025-12-31": 0 };
    expect(visitorSnapshot({ checkedAt, days, hours: { "24": 1 }, stars: { x: 2 } }, checked))
      .toEqual({ checkedAt, days, hours: {}, stars: {}, contributors: {} });
    for (const count of [-1, 1.2, "0", null, undefined, Number.MAX_SAFE_INTEGER + 1]) {
      expect(visitorSnapshot({ checkedAt, days: { "2025-12-31": count } }, checked)).toBeNull();
    }
    expect(visitorSnapshot({ checkedAt, days: { "2025-12-30": 3 } }, checked)).toBeNull();
    expect(visitorSnapshot({ checkedAt: "not a date", days }, checked)).toBeNull();
    expect(visitorSnapshot(data, checked - 1)).toBeNull();
  });

  it("keeps dated history across midnight without calling yesterday's count today's", () => {
    const midnight = Date.parse("2026-01-01T00:00:00.000Z");
    expect(visitorSnapshot(data, midnight)).toEqual(data);
    expect(visitorSnapshot(data, midnight + 8 * HOUR)?.days["2026-01-01"]).toBeUndefined();
    expect(visitorSnapshot(data, checked + 24 * HOUR)).toBeNull();
    const fresh = visitorSnapshot({
      checkedAt: new Date(midnight).toISOString(),
      days: { "2025-12-31": 4, "2026-01-01": 0 },
    }, midnight)!;
    expect(growthSeries(fresh, "days").map((p) => [p.key, p.partial])).toEqual([
      ["2025-12-31", false], ["2026-01-01", true],
    ]);
  });
});

const { sql, get, set } = vi.hoisted(() => ({ sql: vi.fn(), get: vi.fn(), set: vi.fn() }));
vi.mock("@/lib/games/score-store", () => ({ scoreStore: () => sql }));
vi.mock("@vercel/functions", () => ({ getCache: () => ({ get, set }) }));

describe("aggregate reader", () => {
  afterEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("leaves previews and unconfigured installations offline", async () => {
    const { GET } = await import("@/app/api/growth/route");
    const request = new Request("https://example.org/api/growth");
    vi.stubEnv("ARCADE_DATABASE_URL", "");
    expect((await GET(request)).status).toBe(204);
    vi.stubEnv("ARCADE_DATABASE_URL", "test");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await GET(request)).status).toBe(204);
    expect(get).not.toHaveBeenCalled();
    expect(sql).not.toHaveBeenCalled();
  });

  it("shares a read per window, caches failures and revalidates shared hits", async () => {
    vi.useFakeTimers().setSystemTime(checked);
    vi.stubEnv("ARCADE_DATABASE_URL", "test");
    vi.stubEnv("VERCEL_ENV", "production");
    const { GET } = await import("@/app/api/growth/route");
    const request = () => GET(new Request("https://example.org/api/growth?ignored=1"));
    get.mockResolvedValue(undefined);
    set.mockResolvedValue(undefined);
    sql.mockResolvedValueOnce([{ payload: { ...data, other: "not public" } }]);
    for (const response of await Promise.all([request(), request()])) {
      expect(await response.json()).toEqual(data);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
    expect(sql).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith(expect.any(String), data, { ttl: 900 });
    vi.setSystemTime(checked + REFRESH_MS);
    get.mockResolvedValueOnce({ ...data, other: "not public" });
    expect(await (await request()).json()).toEqual(data);
    expect(sql).toHaveBeenCalledTimes(1);
    vi.setSystemTime(checked + 2 * REFRESH_MS);
    sql.mockRejectedValueOnce(new Error("private database error"));
    expect(await (await request()).json()).toBeNull();
    expect(await (await request()).json()).toBeNull();
    expect(sql).toHaveBeenCalledTimes(2);
    expect(set).toHaveBeenLastCalledWith(expect.any(String), false, { ttl: 900 });
  });
});
