import { afterEach, describe, expect, it, vi } from "vitest";

import { growthSeries, HOUR, REFRESH_MS, visitorSnapshot, visitorTotal } from "./growth";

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

describe("overall visitors", () => {
  const checkedAt = "2027-01-31T23:45:00.000Z";
  const now = Date.parse(checkedAt);
  const row = {
    checkedAt,
    days: { "2027-01-04": 8, "2027-01-29": 5, "2027-01-31": 3 },
    totals: { "2027-01-29": 601, "2027-01-31": 643 },
    hours: { "20": 2, "23": 2 },
  };

  it("uses the checked total independently of window size and missing observations", () => {
    const snapshot = visitorSnapshot(row, now)!;
    expect(visitorTotal(snapshot)).toBe(643);
    expect(growthSeries(snapshot, "totals").map((p) => p.count)).toEqual([601, undefined, 643]);
    expect(visitorSnapshot(snapshot, now)).toEqual(snapshot);
    expect(visitorSnapshot(snapshot, now + 24 * HOUR)).toBeNull();
  });

  it("keeps the total across UTC midnight and accepts corrections instead of adding them", () => {
    const midnight = Date.parse("2027-02-01T00:00:00.000Z");
    expect(visitorTotal(visitorSnapshot(row, midnight)!)).toBe(643);
    const next = {
      checkedAt: new Date(midnight).toISOString(),
      days: { "2027-01-31": 4, "2027-02-01": 0 },
      totals: { "2027-01-31": 644, "2027-02-01": 644 },
    };
    expect(visitorTotal(visitorSnapshot(next, midnight)!)).toBe(644);
    const revised = { ...next, totals: { "2027-01-31": 641, "2027-02-01": 641 } };
    expect(visitorTotal(visitorSnapshot(revised, midnight)!)).toBe(641);
    const empty = { "2026-12-22": 0 };
    const first = { checkedAt: "2026-12-22T21:00:00.000Z", days: empty, totals: empty };
    expect(visitorTotal(visitorSnapshot(first, Date.parse(first.checkedAt))!)).toBe(0);
  });

  it("keeps breakdowns but never promotes them or an older total to the headline", () => {
    for (const totals of [
      undefined, null, [], {}, { "2027-01-29": 601 }, { ...row.totals, "2027-01-03": 10 },
      { ...row.totals, "2027-02-01": 651 }, { "2027-01-31": 3 },
      ...[null, -1, 1.5, "19", 2, Number.MAX_SAFE_INTEGER + 1].map((n) => ({ "2027-01-31": n })),
    ]) {
      const snapshot = visitorSnapshot({ ...row, totals }, now)!;
      expect(visitorTotal(snapshot)).toBeUndefined();
      expect(growthSeries(snapshot, "totals")).toEqual([]);
      expect(snapshot.days).toEqual(row.days);
      expect(snapshot.hours).toEqual(row.hours);
    }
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

  it("passes through cumulative observations but no publisher state", async () => {
    const checkedAt = "2026-12-25T18:00:00.000Z";
    vi.useFakeTimers().setSystemTime(Date.parse(checkedAt));
    vi.stubEnv("ARCADE_DATABASE_URL", "test");
    vi.stubEnv("VERCEL_ENV", "production");
    const { GET } = await import("@/app/api/growth/route");
    const totals = { "2026-12-24": 12, "2026-12-25": 15 };
    const days = { "2026-12-25": 3 };
    get.mockResolvedValue(undefined);
    set.mockResolvedValue(undefined);
    sql.mockResolvedValueOnce([{ payload: { checkedAt, totals, days, internal: 12 } }]);
    const response = await GET(new Request("https://example.org/api/growth"));
    expect(await response.json()).toEqual({
      checkedAt, totals, days, hours: {}, stars: {}, contributors: {},
    });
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
