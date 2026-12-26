"use client";

import { ChartNoAxesColumn, Star, Users } from "lucide-react";
import type { ReactElement } from "react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { compactCount, dateLabel, trackingLabel, visitorTotal } from "@/lib/web/growth";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useGrowth } from "./growth-provider";

export function StatsBar({ className }: { className?: string }): ReactElement {
  const { stars = 0, contributors = 0, faces = [] } = useSiteStats() ?? {};
  const { snapshot: growth, select } = useGrowth();
  const visitors = growth && visitorTotal(growth);
  const checked = growth
    ? `${dateLabel.format(new Date(growth.checkedAt))} at ${growth.checkedAt.slice(11, 16)} UTC`
    : "";
  const compact = visitors != null && (stars >= 100 || contributors >= 100 || visitors >= 1000);
  const link = cn(
    "inline-flex min-h-touch items-center gap-1 sm:gap-1.5 rounded-sm",
    "hover:text-foreground focus-visible:outline",
  );

  return (
    <div
      className={cn(
        "flex min-h-touch flex-wrap items-center text-muted-foreground",
        "gap-x-3 text-xs sm:gap-x-5 sm:text-sm",
        "max-[350px]:gap-x-2 max-[350px]:text-[11px] max-sm:[&_svg]:size-4",
        visitors != null && "sm:gap-x-3 max-[375px]:[&_a]:gap-0.5",
        compact && "gap-x-2 max-[375px]:text-[11px] max-sm:[&_a]:gap-0.5",
        "tabular-nums [&_strong]:font-semibold [&_strong]:text-foreground",
        className,
      )}
    >
      {stars > 0 && (
        <a href={`${GITHUB_REPO_URL}/stargazers`} className={link} target="_blank" rel="noreferrer">
          <Star
            aria-hidden="true"
            className="size-5 fill-[#ffcf38] text-amber-700 dark:text-amber-300"
          />
          <strong>{compact ? compactCount.format(stars) : formatCount(stars)}</strong>{" "}
          {stars === 1 ? "star" : "stars"}
        </a>
      )}
      {contributors > 0 && (
        <a href="#contribute" className={link}>
          {faces.length ? (
            <span
              aria-hidden="true"
              className={cn(
                "flex -space-x-3 max-sm:[&>*:nth-child(n+3)]:hidden",
                "max-[350px]:[&>*:nth-child(n+2)]:hidden",
                compact && "max-sm:hidden sm:[&>*:nth-child(n+3)]:hidden",
              )}
            >
              {faces.map(({ id, login }) => (
                <ContributorAvatar
                  key={id}
                  name={login}
                  imageUrl={`https://avatars.githubusercontent.com/u/${id}?s=64`}
                  className={cn(
                    "size-7 border-2 border-background text-[10px] max-[350px]:size-6",
                    "motion-safe:transition-transform motion-safe:hover:-translate-y-1",
                  )}
                />
              ))}
            </span>
          ) : (
            <Users
              aria-hidden="true"
              className={cn("size-5 text-primary", compact && "max-sm:hidden")}
            />
          )}
          <strong>{formatCount(contributors)}</strong>{" "}
          {contributors === 1 ? "contributor" : "contributors"}
        </a>
      )}
      {growth && visitors != null && (
        <Tooltip>
          <TooltipTrigger asChild>
            <a href="#growth" className={link} onClick={() => select("totals")}>
              <ChartNoAxesColumn aria-hidden="true" className="size-5 text-primary" />
              <strong>{compactCount.format(visitors)}</strong>{" "}
              {visitors === 1 ? "total visitor" : "total visitors"}
              <span className="sr-only">
                {" "}estimated since {trackingLabel}. Checked {checked}. View Growth
              </span>
            </a>
          </TooltipTrigger>
          <TooltipContent className="max-w-56 motion-reduce:animate-none">
            {visitors.toLocaleString("en-US")} estimated since {trackingLabel}.
            {" "}Returning visitors can count again on another day. Checked {checked}.
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
