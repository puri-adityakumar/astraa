"use client";

import { useEffect, useState } from "react";
import { Eye, Star, Users } from "lucide-react";

import { cn } from "@/lib/utils";

interface Stats {
  visitors: number;
  stars: number;
  contributors: number;
}

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return num.toString();
}

export function StatsBar() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setStats(data);
        }
      })
      .catch(() => {
        // Silent fail
      });
  }, []);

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
          <span className="font-semibold text-foreground tabular-nums">{formatNumber(value)}</span>
          <span>{label}</span>
        </span>
      ))}
    </div>
  );
}
