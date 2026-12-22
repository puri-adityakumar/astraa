"use client";

import { Eye, Star, Users } from "lucide-react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { ContributorAvatar } from "@/components/contributor-avatar";

export function StatsBar({ className }: { className?: string }) {
  const stats = useSiteStats();
  // A zero means the counter behind it is unavailable, not that nobody came.
  const { stars = 0, contributors = 0, visitors = 0, faces = [] } = stats ?? {};
  const item = "inline-flex min-h-touch items-center gap-1.5";
  const link = cn(item, "rounded-sm hover:text-foreground focus-visible:outline");

  return (
    <p
      className={cn(
        "flex min-h-touch flex-wrap items-center gap-x-4 text-sm text-muted-foreground sm:gap-x-6",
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
          <strong>{formatCount(stars)}</strong> {stars === 1 ? "star" : "stars"}
        </a>
      )}
      {contributors > 0 && (
        <a href="#contribute" className={link}>
          {faces.length ? (
            <span
              aria-hidden="true"
              className="mr-1 flex -space-x-2"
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
            <Users aria-hidden="true" className="size-5 text-primary" />
          )}
          <strong>{formatCount(contributors)}</strong>
          {contributors === 1 ? "contributor" : "contributors"}
        </a>
      )}
      {visitors > 0 && (
        <span className={item}>
          <Eye aria-hidden="true" className="size-4" />
          <strong>{formatCount(visitors)}</strong> {visitors === 1 ? "visitor" : "visitors"}
        </span>
      )}
    </p>
  );
}
