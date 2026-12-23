"use client";

import { createContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { observePresence } from "@/lib/presence/client";
import type { PresenceCounts } from "@/lib/presence/counts";

export const PresenceContext = createContext<PresenceCounts | null>(null);

export function PresenceProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<PresenceCounts | null>(null);
  useEffect(() => observePresence(setCounts), []);
  return <PresenceContext value={counts}>{children}</PresenceContext>;
}
