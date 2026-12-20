"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { matchesToCsv, matchesToJson } from "@/lib/regex-tester/export";
import type { MatchResult } from "@/lib/regex-tester/types";

export interface MatchesPanelProps {
  matches: MatchResult[];
  hoveredMatchId: number | null;
  onHoverMatch: (id: number | null) => void;
  onJumpToMatch: (matchId: number) => void;
  onBackToText?: () => void;
  emptyMessage: string;
  compact?: boolean;
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max - 1) + "…";
}

function downloadBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function MatchesPanel({
  matches,
  hoveredMatchId,
  onHoverMatch,
  onJumpToMatch,
  onBackToText,
  emptyMessage,
  compact = false,
}: MatchesPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const tabIndex = Math.min(activeIndex, matches.length - 1);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      let nextIndex: number;
      switch (e.key) {
        case "ArrowUp":
          nextIndex = Math.max(0, tabIndex - 1);
          break;
        case "ArrowDown":
          nextIndex = Math.min(matches.length - 1, tabIndex + 1);
          break;
        case "Home":
          nextIndex = 0;
          break;
        case "End":
          nextIndex = matches.length - 1;
          break;
        default:
          return;
      }
      e.preventDefault();
      const nextRow = listRef.current?.querySelector<HTMLButtonElement>(
        `[data-match-id="${nextIndex}"]`,
      );
      nextRow?.focus();
    },
    [matches.length, tabIndex],
  );

  if (matches.length === 0) {
    return (
      <div className={compact ? "space-y-2" : "space-y-1.5"}>
        <p className={compact ? "text-sm font-medium text-foreground"
          : "flex min-h-touch items-center text-sm font-semibold text-foreground"}
        >
          Matches
        </p>
        <p className={compact ? "text-sm italic text-muted-foreground"
          : "rounded-md border border-border bg-muted/30 px-3 py-4 text-sm text-muted-foreground"}
        >
          {emptyMessage}
        </p>
      </div>
    );
  }

  const handleExportJson = () =>
    downloadBlob(matchesToJson(matches), "regex-matches.json", "application/json");
  const handleExportCsv = () =>
    downloadBlob(matchesToCsv(matches), "regex-matches.csv", "text/csv");

  return (
    <div className={compact ? "space-y-2" : "min-w-0 space-y-1.5"}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-sm text-foreground", compact ? "font-medium" : "font-semibold")}>
          Matches{" "}
          <span className="text-muted-foreground tabular-nums">
            ({matches.length})
          </span>
        </p>
        <div className="flex items-center gap-1">
          {onBackToText && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-touch px-2 md:hidden
                [@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:hidden"
              onClick={onBackToText}
            >
              Edit text
            </Button>
          )}
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Export matches"
              className="min-h-touch"
            >
              <Download className="h-4 w-4 mr-2" aria-hidden="true" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handleExportJson} className={cn(!compact && "min-h-touch")}>
              JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleExportCsv} className={cn(!compact && "min-h-touch")}>
              CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div
        ref={listRef}
        role="listbox"
        aria-label="Regex matches"
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) onHoverMatch(null);
        }}
        className={cn(
          "overflow-y-auto rounded-md border border-border",
          compact ? "max-h-36" : "max-h-48 xl:max-h-56",
          "bg-muted/30",
          "focus-within:ring-2 focus-within:ring-ring",
          "focus-within:ring-offset-2 focus-within:ring-offset-background",
        )}
      >
        {matches.map((match, matchId) => {
          const isHovered = hoveredMatchId === matchId;
          return (
            <button
              key={matchId}
              type="button"
              role="option"
              aria-selected={matchId === tabIndex}
              tabIndex={matchId === tabIndex ? 0 : -1}
              data-match-id={matchId}
              onMouseEnter={() => onHoverMatch(matchId)}
              onMouseLeave={() => onHoverMatch(null)}
              onFocus={() => {
                setActiveIndex(matchId);
                onHoverMatch(matchId);
              }}
              onClick={() => onJumpToMatch(matchId)}
              className={cn(
                "w-full min-h-touch px-3 py-2 text-left font-mono text-xs",
                "border-b border-border/60 last:border-b-0",
                "hover:bg-muted/60",
                "focus:outline-none focus:bg-muted",
                "transition-colors duration-100 ease-out",
                isHovered && "bg-muted/60",
              )}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-muted-foreground tabular-nums">
                  #{matchId + 1}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  idx {match.index}
                </span>
                <span className={cn(
                  "truncate text-foreground",
                  compact ? "max-w-[50%] sm:max-w-none" : "max-w-full",
                )}>
                  &quot;{truncate(match.full, 40)}&quot;
                </span>
              </div>
              {(match.groups.length > 0 ||
                Object.keys(match.namedGroups).length > 0) && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                  {match.groups.map((group, groupIdx) => (
                    <span
                      key={`g${groupIdx}`}
                      className={cn(
                        "max-w-full break-all rounded bg-background/60 px-1.5 py-0.5",
                        "border border-border/60 text-muted-foreground",
                      )}
                    >
                      g{groupIdx + 1}:{" "}
                      <span className="text-foreground">
                        {group === undefined
                          ? "—"
                          : `"${truncate(group, 16)}"`}
                      </span>
                    </span>
                  ))}
                  {Object.entries(match.namedGroups).map(([name, value]) => (
                    <span
                      key={`n${name}`}
                      className={cn(
                        "max-w-full break-all rounded bg-background/60 px-1.5 py-0.5",
                        "border border-border/60 text-muted-foreground",
                      )}
                    >
                      {name}:{" "}
                      <span className="text-foreground">
                        {value === undefined
                          ? "—"
                          : `"${truncate(value, 16)}"`}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
