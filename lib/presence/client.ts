import { isPresenceCounts } from "./counts";
import type { PresenceCounts } from "./counts";

const SNAPSHOT = "astraa:presence";
const REFRESH_MS = 120_000;

interface Snapshot {
  counts: PresenceCounts | null;
  until: number;
}

function nextRefresh(now: number): number {
  const midnight = new Date(now).setUTCHours(24, 0, 0, 0);
  return Math.min(midnight, now + REFRESH_MS);
}

function cached(now: number): Snapshot | null {
  try {
    const value = JSON.parse(localStorage.getItem(SNAPSHOT) ?? "null");
    if (
      value && Number.isFinite(value.until) && value.until > now &&
      value.until <= nextRefresh(now) &&
      (value.counts === null || isPresenceCounts(value.counts))
    ) return value;
    if (value) localStorage.removeItem(SNAPSHOT);
  } catch {
    return null;
  }
  return null;
}

async function refresh(): Promise<Snapshot | null> {
  if (document.visibilityState !== "visible" || !navigator.cookieEnabled) return null;
  const now = Date.now();
  const recent = cached(now);
  if (recent) return recent;

  let counts: PresenceCounts | null = null;
  try {
    const response = await fetch("/api/presence", {
      method: "POST",
      headers: { "X-Astraa-Presence": "1" },
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 204) return null;
    if (response.ok) {
      const data: unknown = await response.json();
      if (isPresenceCounts(data)) counts = data;
    }
  } catch {
    counts = null;
  }
  const snapshot = { counts, until: nextRefresh(now) };
  try {
    localStorage.setItem(SNAPSHOT, JSON.stringify(snapshot));
  } catch {
    return snapshot;
  }
  return snapshot;
}

export function observePresence(update: (counts: PresenceCounts | null) => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  let stopped = false;
  let pending = false;
  async function run(): Promise<void> {
    clearTimeout(timer);
    if (stopped || pending || document.visibilityState !== "visible") return;
    pending = true;
    let result: Snapshot | null;
    try {
      result = navigator.locks
        ? await navigator.locks.request(SNAPSHOT, refresh)
        : await refresh();
    } catch {
      result = { counts: null, until: nextRefresh(Date.now()) };
    }
    pending = false;
    if (stopped) return;
    update(result?.counts ?? null);
    if (!result && document.visibilityState === "visible") {
      document.removeEventListener("visibilitychange", run);
    }
    if (result && document.visibilityState === "visible") {
      timer = setTimeout(run, Math.max(0, result.until - Date.now()));
    }
  }
  document.addEventListener("visibilitychange", run);
  void run();
  return () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", run);
  };
}
