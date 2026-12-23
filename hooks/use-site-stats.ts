import { useEffect, useState } from "react";

export interface SiteStats {
  visitors: number | null;
  stars: number;
  contributors: number;
  faces?: { id: number; login: string }[];
}

function isSiteStats(value: unknown): value is SiteStats {
  if (typeof value !== "object" || value === null) return false;
  const { visitors, stars, contributors } = value as Record<string, unknown>;
  const faces = "faces" in value ? value.faces : undefined;
  return (visitors === null || typeof visitors === "number")
    && [stars, contributors].every((count) => typeof count === "number")
    && (faces === undefined || (Array.isArray(faces) && faces.every(
      (face) => Number.isSafeInteger(face?.id) && typeof face.login === "string",
    )));
}

// Components that mount together (the landing header and stats bar) share one
// in-flight request; the next mount after it settles fetches fresh numbers.
let inFlight: Promise<SiteStats | null> | null = null;

function loadSiteStats(): Promise<SiteStats | null> {
  inFlight ??= fetch("/api/stats", { referrerPolicy: "no-referrer" })
    .then((response) => response.json())
    .then((data: unknown) => (isSiteStats(data) ? data : null))
    .catch(() => null)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Visitor, star and contributor counts from /api/stats; null until loaded or on failure. */
export function useSiteStats(): SiteStats | null {
  const [stats, setStats] = useState<SiteStats | null>(null);

  useEffect(() => {
    let active = true;
    void loadSiteStats().then((next) => {
      if (active) setStats(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return stats;
}
