"use client";

import { forwardRef, useMemo } from "react";
import { buildHighlightSegments } from "@/lib/regex-tester/highlight-segments";
import type { MatchResult } from "@/lib/regex-tester/types";
import { cn } from "@/lib/utils";

export interface HighlightOverlayProps {
  text: string;
  matches: MatchResult[];
  hoveredMatchId: number | null;
  className?: string;
}

const GROUP_COLORS = [
  "bg-emerald-500/25",
  "bg-amber-500/25",
  "bg-violet-500/25",
  "bg-sky-500/25",
  "bg-rose-500/25",
] as const;

export function captureColor(index: number): string {
  return GROUP_COLORS[index % GROUP_COLORS.length] ?? GROUP_COLORS[0];
}

type MatchPart =
  | { kind: "outside"; text: string }
  | { kind: "group"; text: string; groupIndex: number };

function partitionMatch(match: MatchResult): MatchPart[] {
  const { full, groups, groupIndices } = match;
  if (groups.length === 0 || !groupIndices) {
    return [{ kind: "outside", text: full }];
  }

  // Place capture groups by their real offsets (from the `d` flag) rather than
  // substring search, so colours stay correct when captured text recurs.
  type Span = { idx: number; start: number; end: number };
  const spans: Span[] = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const off = groupIndices[i];
    if (g === undefined || g.length === 0 || off === undefined || off === null) {
      continue;
    }
    // Skip groups captured outside the match span (e.g. lookahead captures).
    if (off < 0 || off + g.length > full.length) continue;
    spans.push({ idx: i, start: off, end: off + g.length });
  }

  if (spans.length === 0) {
    return [{ kind: "outside", text: full }];
  }

  // Earliest first; on a tie prefer the longer span (outer of a nested pair).
  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const parts: MatchPart[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start < cursor) continue; // nested/overlapping — already covered
    if (span.start > cursor) {
      parts.push({ kind: "outside", text: full.slice(cursor, span.start) });
    }
    parts.push({
      kind: "group",
      text: full.slice(span.start, span.end),
      groupIndex: span.idx,
    });
    cursor = span.end;
  }
  if (cursor < full.length) {
    parts.push({ kind: "outside", text: full.slice(cursor) });
  }

  return parts;
}

export const HighlightOverlay = forwardRef<HTMLPreElement, HighlightOverlayProps>(
  function HighlightOverlay(
    { text, matches, hoveredMatchId, className },
    ref,
  ) {
    const segments = useMemo(() => buildHighlightSegments(text, matches), [text, matches]);

    return (
      <pre
        ref={ref}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 m-0 overflow-hidden px-3 py-2 pointer-events-none",
          "rounded-md border border-transparent [scrollbar-gutter:stable]",
          "font-mono text-sm leading-relaxed whitespace-pre-wrap break-words",
          "text-foreground select-none",
          className,
        )}
      >
        {segments.map((segment, segmentIndex) => {
          if (segment.kind === "text") {
            return <span key={`t-${segmentIndex}`}>{segment.text}</span>;
          }

          const { matchId, match } = segment;
          const isHovered = hoveredMatchId === matchId;
          const parts = partitionMatch(match);

          return (
            <mark
              key={`m-${matchId}`}
              data-match-id={matchId}
              className={cn(
                "rounded-sm bg-primary/10 text-foreground",
                "transition-shadow",
                (isHovered || match.length === 0) && "ring-1 ring-primary",
              )}
            >
              {parts.map((part, partIndex) => {
                if (part.kind === "outside") {
                  return (
                    <span key={`p-${matchId}-${partIndex}`}>{part.text}</span>
                  );
                }
                return (
                  <span
                    key={`p-${matchId}-${partIndex}`}
                    className={cn("rounded-sm text-foreground", captureColor(part.groupIndex))}
                  >
                    {part.text}
                  </span>
                );
              })}
            </mark>
          );
        })}
        {text.endsWith("\n") && <span className="inline-block h-px w-0" />}
      </pre>
    );
  },
);
