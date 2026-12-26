export const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const REFRESH_MS = HOUR / 4;
const TRACKING_START = "2026-12-22";

export interface VisitorSnapshot {
  checkedAt: string;
  totals?: Record<string, number>;
  days: Record<string, number>;
  hours: Record<string, number>;
  stars: Record<string, number>;
  contributors: Record<string, number>;
}

export const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});

export const trackingLabel = new Date(TRACKING_START).toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export const compactCount = new Intl.NumberFormat("en-US", {
  notation: "compact", maximumSignificantDigits: 3,
});

export function visitorTotal(snapshot: VisitorSnapshot): number | undefined {
  return snapshot.totals?.[snapshot.checkedAt.slice(0, 10)];
}

function buckets(
  value: unknown,
  allowed: string[],
): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, count] of Object.entries(value)) {
    if (!allowed.includes(key) || !Number.isSafeInteger(count) || count < 0) return null;
    result[key] = count;
  }
  return result;
}

export function visitorSnapshot(value: unknown, now: number): VisitorSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const { checkedAt, totals, days, hours, stars, contributors } = value as Record<string, unknown>;
  if (typeof checkedAt !== "string" || checkedAt.length !== 24) return null;
  const checked = Date.parse(checkedAt);
  if (!Number.isFinite(checked) || checked > now || checked <= now - DAY
    || new Date(checked).toISOString() !== checkedAt) {
    return null;
  }
  const dates = Array.from({ length: 28 }, (_, i) =>
    new Date(checked - i * DAY).toISOString().slice(0, 10),
  );
  const times = Array.from({ length: new Date(checked).getUTCHours() + 1 }, (_, i) =>
    String(i).padStart(2, "0"),
  );
  const daily = buckets(days, dates);
  const day = checkedAt.slice(0, 10);
  if (!daily || daily[day] == null) return null;
  const overall = buckets(totals, dates.filter((date) => date >= TRACKING_START));
  const hasTotal = overall && overall[day] != null
    && overall[day] >= Math.max(...Object.values(daily))
    && Object.entries(overall).every(([date, n]) => n >= (daily[date] ?? 0));
  return {
    checkedAt,
    ...(hasTotal && { totals: overall }),
    days: daily,
    hours: buckets(hours, times) ?? {},
    stars: buckets(stars, dates) ?? {},
    contributors: buckets(contributors, dates) ?? {},
  };
}

export type Series = "totals" | "days" | "hours" | "stars" | "contributors";

interface GrowthPoint {
  key: string;
  date: Date;
  count: number | undefined;
  partial: boolean;
}

export function growthSeries(snapshot: VisitorSnapshot, series: Series): GrowthPoint[] {
  const hourly = series === "hours";
  const values = snapshot[series];
  if (!values) return [];
  const end = Date.parse(snapshot.checkedAt);
  const length = hourly ? new Date(end).getUTCHours() + 1 : 28;
  const step = hourly ? HOUR : DAY;
  const points = Array.from({ length }, (_, i) => {
    const date = new Date(end - (length - i - 1) * step);
    const iso = date.toISOString();
    const key = hourly ? iso.slice(11, 13) : iso.slice(0, 10);
    return { key, date, count: values[key], partial: i === length - 1 };
  });
  const start = points.findIndex(({ count }) => count != null);
  return start === -1 ? [] : points.slice(start);
}
