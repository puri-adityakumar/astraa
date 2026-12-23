"use client";

import { ChartNoAxesColumn, Star, Users } from "lucide-react";
import type { ReactElement } from "react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { dateLabel } from "@/lib/web/growth";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useGrowth } from "./growth-provider";

const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumSignificantDigits: 3 });

export function StatsBar({ className }: { className?: string }): ReactElement {
  const { stars = 0, contributors = 0, faces = [] } = useSiteStats() ?? {};
  const growth = useGrowth();
  const visitors = growth?.days[growth.checkedAt.slice(0, 10)];
  const checked = growth
    ? `${dateLabel.format(new Date(growth.checkedAt))} at ${growth.checkedAt.slice(11, 16)} UTC`
    : "";
  const compact = visitors != null && [stars, contributors, visitors].some((n) => n >= 1000);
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
        compact && "gap-x-2 sm:gap-x-3 max-[375px]:text-[11px] max-sm:[&_a]:gap-0.5",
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
          <strong>{compact ? short.format(stars) : formatCount(stars)}</strong>{" "}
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
            <a href="#growth" className={link}>
              <ChartNoAxesColumn aria-hidden="true" className="size-5 text-primary" />
              <strong>{short.format(visitors)}</strong>{" "}
              {visitors === 1 ? "visitor" : "visitors"}
              <span className="sr-only"> estimated as of {checked}. View Growth</span>
            </a>
          </TooltipTrigger>
          <TooltipContent className="max-w-56 motion-reduce:animate-none">
            {visitors.toLocaleString("en-US")} estimated across Astraa from midnight
            through {checked}.
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
