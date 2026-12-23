"use client";

import { Eye, Star, Users } from "lucide-react";
import { useContext } from "react";

import { useSiteStats } from "@/hooks/use-site-stats";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/web/format-count";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { PresenceContext } from "@/components/presence-provider";
import styles from "./stats-bar.module.css";

export function StatsBar({ className }: { className?: string }) {
  const stats = useSiteStats();
  const presence = useContext(PresenceContext);
  const { stars = 0, contributors = 0, visitors, faces = [] } = stats ?? {};
  const item = "inline-flex min-h-touch items-center gap-1.5";
  const link = cn(item, "rounded-sm hover:text-foreground focus-visible:outline");
  const total = visitors ? ` · ${formatCount(visitors)} home visits overall` : "";

  return (
    <p
      className={cn(
        "min-h-touch items-center gap-x-4 text-sm text-muted-foreground sm:gap-x-6",
        "tabular-nums [&_strong]:font-semibold [&_strong]:text-foreground",
        presence ? styles.withPresence : "flex flex-wrap",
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
      {presence && (
        <>
          <span title={`Unique browsers since midnight UTC${total}`}>
            <Eye aria-hidden="true" className="size-5 shrink-0" />
            <strong>{formatCount(presence.today)}</strong>
            {presence.today === 1 ? "visitor today" : "visitors today"}
          </span>
          <span title="Browsers with a visible Astraa tab in the last 5 minutes">
            <span
              aria-hidden="true"
              className="mx-1.5 size-2 shrink-0 rounded-full bg-emerald-700 ring-4
                ring-emerald-500/15 dark:bg-emerald-400"
            />
            <strong>{formatCount(presence.active)}</strong>
            <span>
              active <span className="max-[374px]:sr-only">in the last </span>
              <span aria-hidden="true" className="min-[375px]:hidden">· </span>5 min
            </span>
          </span>
        </>
      )}
    </p>
  );
}
