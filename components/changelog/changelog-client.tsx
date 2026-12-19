"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import {
  formatReleaseDate,
  formatShortReleaseDate,
  groupReleasesByMajor,
  latestReleasedVersion,
  parseInlineMarkdown,
  type ChangelogCategory,
  type ChangelogRelease,
} from "@/lib/web/changelog";

const CATEGORY_STYLES: Record<ChangelogCategory, string> = {
  Added: "border-primary/30 bg-primary/10 text-primary",
  Changed: "border-border bg-muted text-foreground",
  Deprecated: "border-warning/40 bg-warning/10 text-amber-700 dark:text-amber-300",
  Removed: "border-destructive/40 bg-destructive/10 text-destructive",
  Fixed: "border-success/40 bg-success/10 text-success",
  Security: "border-warning/40 bg-warning/10 text-amber-700 dark:text-amber-300",
};

const INLINE_LINK_CLASS = cn(
  "font-medium text-primary underline underline-offset-4",
  "focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2",
  "focus-visible:outline-offset-2 focus-visible:outline-primary",
);

function InlineText({ text }: { text: string }): React.JSX.Element {
  const tokens = parseInlineMarkdown(text);

  return (
    <>
      {tokens.map((token, index) => {
        if (token.type === "code") {
          return (
            <code
              key={index}
              className="rounded bg-muted px-1 py-0.5 font-mono text-[0.875em]"
            >
              {token.value}
            </code>
          );
        }
        if (token.type === "link") {
          if (token.href.startsWith("/")) {
            return (
              <Link key={index} href={token.href} className={INLINE_LINK_CLASS}>
                {token.label}
              </Link>
            );
          }
          return (
            <a
              key={index}
              href={token.href}
              target="_blank"
              rel="noopener noreferrer"
              className={INLINE_LINK_CLASS}
            >
              {token.label}
            </a>
          );
        }
        return <span key={index}>{token.value}</span>;
      })}
    </>
  );
}

interface ChangelogClientProps {
  releases: ChangelogRelease[];
}

export function ChangelogClient({ releases }: ChangelogClientProps): React.JSX.Element {
  const latest = useMemo(() => latestReleasedVersion(releases), [releases]);
  const defaultRelease = latest ?? releases[0];
  const groups = useMemo(() => groupReleasesByMajor(releases), [releases]);

  const [selectedId, setSelectedId] = useState<string>(defaultRelease?.id ?? "");

  const resolveReleaseId = useCallback(
    (hash: string): string | null => {
      const target = hash.replace(/^#/, "").trim().toLowerCase();
      if (!target) return null;
      const match = releases.find((release) => release.id === target);
      return match ? match.id : null;
    },
    [releases],
  );

  useEffect(() => {
    const syncFromHash = (): void => {
      const matched = resolveReleaseId(window.location.hash);
      if (matched) setSelectedId(matched);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [resolveReleaseId]);

  const selectedIndex = useMemo(() => {
    const idx = releases.findIndex((release) => release.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [releases, selectedId]);

  const activeRelease = releases[selectedIndex] ?? defaultRelease;
  const newerRelease = selectedIndex > 0 ? releases[selectedIndex - 1] : undefined;
  const olderRelease =
    selectedIndex < releases.length - 1 ? releases[selectedIndex + 1] : undefined;

  const selectRelease = useCallback((id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
      if (window.scrollY > 180) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }, []);

  const releaseLabel = (release: ChangelogRelease): string =>
    release.unreleased ? "Unreleased" : `v${release.version}`;

  return (
    <div className="grid items-start gap-8 pt-6 md:grid-cols-[13.5rem_minmax(0,1fr)] md:gap-12">
      <nav
        aria-label="Changelog versions"
        className={cn(
          "space-y-6 pb-6 border-b border-border",
          "md:sticky md:top-28 md:max-h-[calc(100vh-9rem)] md:overflow-y-auto",
          "md:border-b-0 md:border-r md:pb-0 md:pr-6",
        )}
      >
        {groups.map((group) => (
          <div key={group.id} className="space-y-1.5">
            <p
              id={`changelog-group-${group.id}`}
              className="px-2.5 font-mono text-[11px] font-medium uppercase tracking-widest text-muted-foreground"
            >
              {group.label}
            </p>
            <ol
              aria-labelledby={`changelog-group-${group.id}`}
              className="flex flex-wrap gap-1.5 md:flex-col md:gap-0.5"
            >
              {group.releases.map((release) => {
                const isActive = activeRelease?.id === release.id;

                return (
                  <li key={release.id}>
                    <a
                      href={`#${release.id}`}
                      aria-current={isActive ? "page" : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        selectRelease(release.id);
                      }}
                      className={cn(
                        "flex min-h-touch items-center justify-between gap-3 rounded-md px-2.5",
                        "text-sm transition-colors focus-visible:outline focus-visible:outline-2",
                        "focus-visible:outline-offset-2 focus-visible:outline-primary",
                        isActive
                          ? "bg-primary/10 font-semibold text-primary"
                          : "font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono">{releaseLabel(release)}</span>
                      <span
                        className={cn(
                          "hidden font-mono text-xs md:inline",
                          isActive ? "text-primary/80" : "text-muted-foreground",
                        )}
                      >
                        {release.date ? formatShortReleaseDate(release.date) : "Next"}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </nav>

      {activeRelease && (
        <section
          key={activeRelease.id}
          aria-labelledby={`release-heading-${activeRelease.id}`}
          className="min-w-0"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-border pb-4">
            <h2
              id={`release-heading-${activeRelease.id}`}
              className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              <span className="font-mono">{releaseLabel(activeRelease)}</span>
              {activeRelease.unreleased && (
                <span
                  className={cn(
                    "rounded-full border border-border bg-muted px-2.5 py-0.5",
                    "font-mono text-[11px] font-medium text-muted-foreground",
                  )}
                >
                  Upcoming
                </span>
              )}
              {latest?.id === activeRelease.id && (
                <span
                  className={cn(
                    "rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5",
                    "font-mono text-[11px] font-medium text-primary",
                  )}
                >
                  Latest
                </span>
              )}
            </h2>
            {activeRelease.date ? (
              <time
                dateTime={activeRelease.date}
                className="font-mono text-xs text-muted-foreground"
              >
                {formatReleaseDate(activeRelease.date)}
              </time>
            ) : (
              <span className="font-mono text-xs text-muted-foreground">In progress</span>
            )}
          </div>

          <div className="mt-6 space-y-6">
            {activeRelease.sections.map((section) => (
              <div key={section.category} className="space-y-3">
                <h3
                  className={cn(
                    "inline-flex items-center rounded-md border px-2 py-0.5",
                    "font-mono text-[11px] font-semibold uppercase tracking-wider",
                    CATEGORY_STYLES[section.category],
                  )}
                >
                  {section.category}
                </h3>
                <ul
                  className={cn(
                    "max-w-[65ch] list-disc space-y-2.5 pl-5",
                    "text-base leading-relaxed text-foreground",
                  )}
                >
                  {section.items.map((item, idx) => (
                    <li key={idx}>
                      <InlineText text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {(olderRelease || newerRelease) && (
            <nav
              aria-label="Adjacent releases"
              className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-4"
            >
              <div>
                {olderRelease && (
                  <a
                    href={`#${olderRelease.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      selectRelease(olderRelease.id);
                    }}
                    className={cn(
                      "inline-flex min-h-touch items-center gap-1.5 rounded-sm font-mono text-xs",
                      "font-medium text-muted-foreground transition-colors hover:text-foreground",
                      "focus-visible:outline focus-visible:outline-2",
                      "focus-visible:outline-offset-2 focus-visible:outline-primary",
                    )}
                  >
                    <ChevronLeft aria-hidden="true" className="size-3.5" />
                    {releaseLabel(olderRelease)}
                  </a>
                )}
              </div>
              <div>
                {newerRelease && (
                  <a
                    href={`#${newerRelease.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      selectRelease(newerRelease.id);
                    }}
                    className={cn(
                      "inline-flex min-h-touch items-center gap-1.5 rounded-sm font-mono text-xs",
                      "font-medium text-muted-foreground transition-colors hover:text-foreground",
                      "focus-visible:outline focus-visible:outline-2",
                      "focus-visible:outline-offset-2 focus-visible:outline-primary",
                    )}
                  >
                    {releaseLabel(newerRelease)}
                    <ChevronRight aria-hidden="true" className="size-3.5" />
                  </a>
                )}
              </div>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
