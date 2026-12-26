"use client";

import { ChartNoAxesColumn, Star, Users } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactElement } from "react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import {
  compactCount, dateLabel, growthSeries, trackingLabel, visitorTotal,
  type Series, type VisitorSnapshot,
} from "@/lib/web/growth";
import { useGrowth } from "./growth-provider";
import { GUTTER } from "./styles";

const metrics = [
  { name: "Stars", key: "stars", icon: Star },
  { name: "Contributors", key: "contributors", icon: Users },
  { name: "Visitors", key: "totals", icon: ChartNoAxesColumn },
] as const;

const ranges = [
  { key: "totals", name: "Total" },
  { key: "days", name: "Days" },
  { key: "hours", name: "Hours" },
] as const;

function Trend({ snapshot, series }: { snapshot: VisitorSnapshot; series: Series }): ReactElement {
  const points = growthSeries(snapshot, series);
  const [selected, inspect] = useState<string>();
  if (!points.length) {
    return (
      <p className="my-6 text-sm text-muted-foreground">Total visitor estimate unavailable.</p>
    );
  }
  const index = points.findIndex(({ key }) => key === selected);
  const current = index < 0 ? points.length - 1 : index;
  const point = points[current]!;
  const hourly = series === "hours";
  const overall = series === "totals";
  const visitors = overall || hourly || series === "days";
  const unit = visitors ? "visitors" : series;
  const title = overall ? `Estimated visitors since ${trackingLabel}`
    : visitors ? `Estimated ${hourly ? "hourly" : "daily"} visitors` : `GitHub ${series}`;
  const label = (p: typeof point) => hourly ? `${p.key}:00` : dateLabel.format(p.date);
  const count = point.count == null ? "Unavailable"
    : `${point.count.toLocaleString("en-US")} ${point.count === 1 ? unit.slice(0, -1) : unit}`;
  const partial = point.partial && (hourly || series === "days");
  const detail = `${label(point)}${partial ? " (partial)" : ""} · ${count}`;
  const peak = Math.max(1, ...points.map((p) => p.count ?? 0));
  const width = Math.max(2, Math.round(115 / points.length)) * 2;
  const ticks = new Set(Array.from({ length: 5 }, (_, i) =>
    Math.round(i * (points.length - 1) / 4),
  ));

  return (
    <>
      <div className={cn(
        "my-6 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground sm:text-sm",
      )}>
        <span>{title}</span>
        <output className="font-mono text-foreground">{detail}</output>
      </div>
      <div className="relative h-48 focus-within:outline focus-within:outline-offset-4 sm:h-64">
        <svg
          viewBox={`0 0 ${points.length * width} 60`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="h-full w-full text-growth"
        >
          <defs>
            <pattern id="growth-pixels" width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="1.7" height="1.7" fill="currentColor" />
            </pattern>
            <pattern id="growth-dither" width="4" height="4" patternUnits="userSpaceOnUse">
              <path fill="currentColor" d="M0 0h1.7v1.7H0zM2 2h1.7v1.7H2z" />
            </pattern>
          </defs>
          <rect width="100%" height="60" fill="url(#growth-pixels)" opacity=".065" />
          {points.map(({ key, count }, i) => {
            const y = 60 - 2 * Math.max(1, Math.round(((count ?? 0) / peak) * 29));
            return (
              <g key={key} transform={`translate(${width * i} 0)`}>
                {i === current && (
                  <rect width={width} height="60" fill="currentColor" opacity=".1" />
                )}
                {count === 0 ? (
                  <rect y="59.5" width={width} height=".5" fill="currentColor" />
                ) : count != null && (
                  <>
                    <rect y={y} width={width} height="60" fill="url(#growth-pixels)"
                      opacity={i === current ? 0.8 : 0.15} />
                    <rect y={y} width={width} height="60"
                      fill="url(#growth-dither)" opacity=".48" />
                    <rect y={y} width={width} height="4" fill="url(#growth-pixels)" />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        {points.length > 1 && (
          <input
            aria-label={`Inspect ${overall ? "total visitors" : unit} by ${
              hourly ? "hour" : "day"
            } in UTC`}
            aria-valuetext={detail}
            aria-describedby="growth-note"
            type="range"
            min={0}
            max={points.length - 1}
            value={current}
            onChange={(e) => inspect(points[e.target.valueAsNumber]?.key)}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || e.buttons) return;
              const box = e.currentTarget.getBoundingClientRect();
              const index = Math.floor((e.clientX - box.left) / box.width * points.length);
              inspect(points[index]?.key);
            }}
            style={{ "--column": `${100 / points.length}%` } as CSSProperties}
            className={cn(
              "absolute inset-0 size-full cursor-crosshair appearance-none opacity-0",
              "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-px",
              "[&::-webkit-slider-thumb]:w-[var(--column)] [&::-moz-range-thumb]:w-[var(--column)]",
            )}
          />
        )}
      </div>
      <div aria-hidden
        className="mt-3 flex justify-between font-mono text-xs text-muted-foreground">
        {[...ticks].map((i) => <span key={i}>{label(points[i]!)}</span>)}
      </div>
      <p id="growth-note" className="mt-6 text-sm text-muted-foreground">
        {overall
          ? "Vercel estimates visitors across Astraa. Visitors can count again on another day."
          : visitors
            ? "Estimates are per UTC period. The same visitor can appear in multiple periods."
            : "Recorded GitHub totals. Gaps indicate missing observations."}
        {" "}Checked {dateLabel.format(new Date(snapshot.checkedAt))} at{" "}
        {snapshot.checkedAt.slice(11, 16)} UTC.
      </p>
    </>
  );
}

export function Growth(): ReactElement | null {
  const { snapshot, choice, select } = useGrowth();
  const stats = useSiteStats();
  const ready = snapshot != null;
  useEffect(() => {
    if (ready && location.hash === "#growth") document.getElementById("growth")?.scrollIntoView();
  }, [ready]);
  if (!snapshot) return null;
  const available = (key: Series) => key === "totals"
    || Object.keys(snapshot[key]).length >= (key === "days" || key === "hours" ? 1 : 2);
  const series = available(choice) ? choice : "totals";
  const visitors = series !== "stars" && series !== "contributors";
  const day = snapshot.checkedAt.slice(0, 10);
  const counts = {
    stars: snapshot.stars[day] ?? (stats?.stars || undefined),
    contributors: snapshot.contributors[day] ?? (stats?.contributors || undefined),
    totals: visitorTotal(snapshot),
  };
  return (
    <section
      id="growth"
      aria-labelledby="growth-title"
      className={cn(GUTTER, "mt-32 scroll-mt-24 sm:mt-48")}
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <h2 id="growth-title" className="text-5xl font-semibold tracking-[-0.055em] sm:text-7xl">
            Growth
          </h2>
          {visitors ? (
            <div className="flex text-xs">
              {ranges.filter(({ key }) => available(key)).map(({ key, name }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={series === key}
                  className="min-h-touch min-w-touch px-2 aria-pressed:underline sm:px-3"
                  onClick={() => select(key)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {dateLabel.format(new Date(snapshot.checkedAt))} UTC
            </span>
          )}
        </div>
        <div className="mt-8 grid grid-cols-3 border-b border-border">
          {metrics.map(({ name, key, icon: Icon }) => {
            const active = key === "totals" ? visitors : key === series;
            const count = counts[key];
            const Tag = available(key) ? "button" : "div";
            return (
              <Tag
                key={key}
                {...(Tag === "button" && {
                  type: "button" as const,
                  "aria-pressed": active,
                  onClick: () => select(key),
                })}
                className={cn(
                  "flex flex-col items-start gap-2 border-b-2 border-transparent py-4",
                  "text-muted-foreground sm:px-4",
                  active && "border-growth text-growth-label",
                )}
              >
                <span className="flex items-center gap-1 text-xs sm:gap-2 sm:text-base">
                  <Icon aria-hidden className="size-4 sm:size-5" />
                  {name}
                </span>
                <span className="font-pixel text-3xl sm:text-5xl">
                  {count == null ? "—" : key === "totals"
                    ? compactCount.format(count) : formatCount(count)}
                </span>
                <span className="sr-only">
                  {key === "totals"
                    ? count == null ? "Total unavailable" : `Estimated total since ${trackingLabel}`
                    : snapshot[key][day] != null ? `Recorded ${day} UTC`
                    : count == null ? "Unavailable" : "Current GitHub total"}
                </span>
              </Tag>
            );
          })}
        </div>
        <Trend key={`${day}:${series}`} snapshot={snapshot} series={series} />
      </div>
    </section>
  );
}
