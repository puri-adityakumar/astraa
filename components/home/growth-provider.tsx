"use client";

import {
  createContext, useContext, useEffect, useState, type ReactElement, type ReactNode,
} from "react";

import {
  HOUR, REFRESH_MS, visitorSnapshot, type Series, type VisitorSnapshot,
} from "@/lib/web/growth";

interface GrowthState {
  snapshot: VisitorSnapshot | null;
  choice: Series;
  select: (series: Series) => void;
}

const GrowthContext = createContext<GrowthState>({
  snapshot: null,
  choice: "totals",
  select: () => {},
});
let pending: Promise<VisitorSnapshot | null | undefined> | undefined;

function readSnapshot() {
  pending ??= fetch("/api/growth", {
    signal: AbortSignal.timeout(8_000),
    referrerPolicy: "no-referrer",
  }).then(async (response) => {
    if (response.status === 204) return undefined;
    return response.ok ? visitorSnapshot(await response.json(), Date.now()) : null;
  }).catch(() => null).finally(() => {
    pending = undefined;
  });
  return pending;
}

export function useGrowth(): GrowthState {
  return useContext(GrowthContext);
}

export function GrowthProvider({ children }: { children: ReactNode }): ReactElement {
  const [data, setData] = useState<VisitorSnapshot | null>(null);
  const [choice, select] = useState<Series>("totals");

  useEffect(() => {
    let snapshot: VisitorSnapshot | null = null;
    let timer: number;
    let active = true;
    let slot = -1;

    function display() {
      const now = Date.now();
      snapshot = visitorSnapshot(snapshot, now);
      setData(snapshot);
      const next = Math.min(
        now + REFRESH_MS - now % REFRESH_MS,
        snapshot ? Date.parse(snapshot.checkedAt) + 24 * HOUR : Infinity,
      );
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, next - now);
    }

    async function refresh() {
      if (document.hidden) return;
      display();
      const current = Math.floor(Date.now() / REFRESH_MS);
      if (current === slot) return;
      slot = current;
      const next = await readSnapshot();
      if (!active) return;
      if (next === undefined) {
        stop();
        setData(null);
      } else if (next) {
        snapshot = next;
        display();
      }
    }

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    function stop() {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    }
    return stop;
  }, []);

  return (
    <GrowthContext.Provider value={{ snapshot: data, choice, select }}>
      {children}
    </GrowthContext.Provider>
  );
}
