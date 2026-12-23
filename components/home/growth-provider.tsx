"use client";

import {
  createContext, useContext, useEffect, useState, type ReactElement, type ReactNode,
} from "react";

import { HOUR, REFRESH_MS, visitorSnapshot, type VisitorSnapshot } from "@/lib/web/growth";

const GrowthContext = createContext<VisitorSnapshot | null>(null);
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

export function useGrowth(): VisitorSnapshot | null {
  return useContext(GrowthContext);
}

export function GrowthProvider({ children }: { children: ReactNode }): ReactElement {
  const [data, setData] = useState<VisitorSnapshot | null>(null);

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

  return <GrowthContext.Provider value={data}>{children}</GrowthContext.Provider>;
}
