"use client";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";

export function StatsBar({ className }: { className?: string }) {
  const stats = useSiteStats();
  // A zero means the counter behind it is unavailable, not that nobody came.
  const items = (["visitors", "stars", "contributors"] as const)
    .map((label) => ({ label, value: stats?.[label] ?? 0 }))
    .filter(({ value }) => value > 0);

  return (
    <p
      className={cn(
        "flex min-h-6 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      {items.map(({ label, value }) => (
        <span key={label}>
          <span className="font-semibold tabular-nums text-foreground">
            {formatCount(value)}
          </span>{" "}
          {label}
        </span>
      ))}
    </p>
  );
}
