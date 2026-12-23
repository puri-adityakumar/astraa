export const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const REFRESH_MS = HOUR / 4;

export interface VisitorSnapshot {
  checkedAt: string;
  days: Record<string, number>;
  hours: Record<string, number>;
  stars: Record<string, number>;
  contributors: Record<string, number>;
}

export const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});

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
  const { checkedAt, days, hours, stars, contributors } = value as Record<string, unknown>;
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
  if (!daily || daily[checkedAt.slice(0, 10)] == null) return null;
  return {
    checkedAt,
    days: daily,
    hours: buckets(hours, times) ?? {},
    stars: buckets(stars, dates) ?? {},
    contributors: buckets(contributors, dates) ?? {},
  };
}

export type Series = "days" | "hours" | "stars" | "contributors";

interface GrowthPoint {
  key: string;
  date: Date;
  count: number | undefined;
  partial: boolean;
}

export function growthSeries(snapshot: VisitorSnapshot, series: Series): GrowthPoint[] {
  const hourly = series === "hours";
  const values = snapshot[series];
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
