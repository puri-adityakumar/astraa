"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";

export interface StatusFooterProps {
  matchCount: number;
  elapsedMs: number;
  bytes: number;
  cap: number;
  timedOut: boolean;
  hardTimeout: boolean;
  pending: boolean;
  error: string | null;
}

function formatKb(bytes: number): string {
  return (bytes / 1024).toFixed(1);
}

export function StatusFooter({
  matchCount,
  elapsedMs,
  bytes,
  cap,
  timedOut,
  hardTimeout,
  pending,
  error,
}: StatusFooterProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-end gap-x-2 text-xs tabular-nums
        text-muted-foreground"
    >
      <div className="flex flex-wrap items-center justify-end gap-x-2">
        <span className="sr-only">
          {matchCount} match{matchCount === 1 ? "" : "es"}
        </span>
        <span title="Match time">{elapsedMs.toFixed(1)} ms</span>
        <span>{formatKb(bytes)} / {cap / 1024} KB</span>
      </div>
      <div className="flex items-center gap-2">
        {pending ? (
          <span>Matching…</span>
        ) : error ? (
          <span className="text-destructive">{error}</span>
        ) : hardTimeout ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-destructive/50 bg-destructive/10 px-2 py-0.5 text-destructive">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            Pattern hangs &mdash; simplify
          </span>
        ) : timedOut ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-warning">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Slow pattern
          </span>
        ) : null}
      </div>
    </div>
  );
}
