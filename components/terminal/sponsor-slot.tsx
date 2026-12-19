import {
  SPONSOR,
  SPONSOR_CONTACT_HREF,
  type Sponsor,
} from "@/lib/terminal/sponsor";
import { cn } from "@/lib/utils";
import { FoldoutMark } from "./foldout-mark";

interface SponsorSlotProps {
  compact?: boolean;
  sponsor?: Sponsor | null;
}

export function SponsorSlot({ compact = false, sponsor = SPONSOR }: SponsorSlotProps) {
  return (
    <section aria-label="Sponsor" className="space-y-2">
      <h2 className="font-mono text-xs text-term-muted">Sponsor</h2>
      {sponsor === null ? (
        <a
          href={SPONSOR_CONTACT_HREF}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "relative flex min-h-touch flex-col items-center justify-center gap-2 rounded-xl",
            "border border-dashed border-[var(--term-rim)] px-3 text-center font-mono",
            "hover:bg-[var(--term-low)] focus-visible:bg-[var(--term-low)]",
            compact ? "h-16" : "term-sponsor-callout h-40",
          )}
        >
          {!compact && (
            <>
              <svg
                aria-hidden="true"
                className="absolute inset-0 size-full text-term-muted opacity-75"
                viewBox="0 0 190 160"
                fill="none"
              >
                <path
                  d="M14 24h9m-4-4v9M167 117h9m-4-4v9M16 117h6m-3-3v6M160 31h6m-3-3v6"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M58 19h3v3h-3zm112 76h3v3h-3zm-151-7h3v3h-3zm128-68h3v3h-3z"
                  fill="currentColor"
                />
                <path d="M10 50v-8h8m154 76h8v-8" stroke="currentColor" opacity=".6" />
              </svg>
              <FoldoutMark className="size-20 text-term-accent [shape-rendering:crispEdges]" />
            </>
          )}
          <span className="text-xs text-[var(--term-strong)]">Sponsor astraa &rarr;</span>
        </a>
      ) : (
        <a
          href={sponsor.href}
          target="_blank"
          rel="sponsored noopener"
          className={cn(
            "flex min-h-touch flex-col items-center justify-center gap-2 rounded-lg",
            "border border-term-surface2 px-3 py-4 text-center font-mono",
            "hover:bg-term-surface2 focus-visible:bg-term-surface2",
            compact ? "min-h-28" : "min-h-40",
          )}
        >
          {/* Sponsor assets can be hosted externally without changing Next image configuration. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sponsor.logoSrc}
            alt={sponsor.logoAlt}
            width={120}
            height={40}
            className="h-10 max-w-full object-contain"
            loading="lazy"
          />
          <span className="text-sm text-term-fg">{sponsor.name}</span>
          <span className="text-xs text-term-muted">{sponsor.tagline}</span>
        </a>
      )}
    </section>
  );
}
