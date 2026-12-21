"use client";

import { Eye, Star, Users } from "lucide-react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";

export function StatsBar() {
  const stats = useSiteStats();

  if (!stats) {
    return null;
  }

  const items = [
    { label: "visitors", value: stats.visitors, icon: Eye },
    { label: "stars", value: stats.stars, icon: Star },
    { label: "contributors", value: stats.contributors, icon: Users },
  ];

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1",
        "text-sm text-muted-foreground sm:gap-x-8",
      )}
    >
      {items.map(({ label, value, icon: Icon }) => (
        <span key={label} className="flex items-center gap-1.5">
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold text-foreground tabular-nums">{formatCount(value)}</span>
          <span>{label}</span>
        </span>
      ))}
    </div>
  );
}
