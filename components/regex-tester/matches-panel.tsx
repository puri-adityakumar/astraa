"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Download, TextCursorInput } from "lucide-react";
import { matchesToCsv, matchesToJson } from "@/lib/regex-tester/export";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { captureColor } from "./highlight-overlay";
import styles from "./workspace.module.css";
import type { MatchResult } from "@/lib/regex-tester/types";

interface MatchesPanelProps {
  matches: MatchResult[];
  activeIndex: number;
  hoveredMatchId: number | null;
  onHoverMatch: (id: number | null) => void;
  onJumpToMatch: (matchId: number, preview: boolean) => void;
  onBackToText: () => void;
  emptyMessage: string;
  onTryExample?: (() => void) | undefined;
  capped: boolean;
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

function captureValue(value: string | undefined): string {
  if (value === undefined) return "—";
  if (value === "") return '""';
  return value.length > 80 ? `${value.slice(0, 79)}…` : value;
}

function MatchAction({ label, children, onClick, className }: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  className?: string | undefined;
}) {
  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          onClick={onClick}
          className={cn("min-h-touch min-w-touch text-muted-foreground", className)}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function MatchesPanel({
  matches,
  activeIndex,
  hoveredMatchId,
  onHoverMatch,
  onJumpToMatch,
  onBackToText,
  emptyMessage,
  onTryExample,
  capped,
}: MatchesPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const count = matches.length;

  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[activeIndex];
    if (!list || !(row instanceof HTMLElement)) return;
    if (row.offsetTop < list.scrollTop || row.offsetHeight > list.clientHeight) {
      list.scrollTop = row.offsetTop;
    } else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
  }, [activeIndex, matches]);

  const stepTo = (index: number) => {
    onJumpToMatch(index, true);
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest" });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = {
      ArrowUp: Math.max(0, activeIndex - 1),
      ArrowDown: Math.min(count - 1, activeIndex + 1),
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const row = listRef.current?.children[next];
    if (row instanceof HTMLElement) row.focus();
  };

  return (
    <section className={cn(styles.results, "min-w-0 border-border bg-muted/20")}>
      <div
        className="flex min-h-touch items-center justify-between border-b border-border/70
        pl-[var(--inset)] pr-1"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          Matches
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs tabular-nums text-primary">
            {count}
            {capped && "+"}
          </span>
        </h2>
        {count > 0 && (
          <div className="flex items-center">
            <MatchAction label="Edit text" onClick={onBackToText} className={styles.editText}>
              <TextCursorInput />
            </MatchAction>
            {count > 1 && (
              <>
                <MatchAction label="Previous match"
                  onClick={() => stepTo((activeIndex + count - 1) % count)}>
                  <ChevronUp />
                </MatchAction>
                <MatchAction label="Next match" onClick={() => stepTo((activeIndex + 1) % count)}>
                  <ChevronDown />
                </MatchAction>
              </>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Export matches"
                  title="Export matches"
                  className="min-h-touch min-w-touch text-muted-foreground"
                >
                  <Download aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="min-h-touch"
                  onSelect={() =>
                    downloadBlob(matchesToJson(matches), "regex-matches.json", "application/json")
                  }
                >
                  JSON
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-touch"
                  onSelect={() =>
                    downloadBlob(matchesToCsv(matches), "regex-matches.csv", "text/csv")
                  }
                >
                  CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      {count === 0 ? (
        <div
          className="flex flex-wrap items-center gap-x-2 px-[var(--inset)] py-3 text-sm
          text-muted-foreground"
        >
          <p>{emptyMessage}</p>
          {onTryExample && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="min-h-touch px-0 !text-sm"
              onClick={onTryExample}
            >
              Try email pattern
            </Button>
          )}
        </div>
      ) : (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Regex matches"
          onKeyDown={handleKeyDown}
          className="relative max-h-[var(--list-height)] overflow-y-auto"
        >
          {matches.map((match, id) => {
            const active = id === activeIndex;
            return (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                data-match-id={id}
                aria-label={`Match ${id + 1} at index ${match.index}: ${match.full || "Empty match"}`}
                aria-describedby={match.groups.length ? `regex-groups-${id}` : undefined}
                onMouseEnter={() => onHoverMatch(id)}
                onMouseLeave={() => onHoverMatch(null)}
                onFocus={() => onJumpToMatch(id, true)}
                onClick={() => onJumpToMatch(id, false)}
                className={cn(
                  "grid min-h-touch w-full grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2",
                  "border-b border-border/70 py-2 pl-[var(--inset)] pr-2 text-left font-mono",
                  "!text-sm last:border-b-0 focus-visible:!outline-offset-[-2px]",
                  active && "bg-primary/[0.07] shadow-[inset_3px_0_hsl(var(--primary))]",
                  hoveredMatchId === id && "bg-primary/10",
                )}
              >
                <span className="text-xs tabular-nums text-muted-foreground">#{id + 1}</span>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-medium" title={match.full}>
                    {match.full || "Empty match"}
                  </span>
                  <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">
                    at {match.index}
                  </span>
                </span>
                {match.groups.length > 0 && (
                  <span
                    id={`regex-groups-${id}`}
                    className="col-start-2 mt-1 flex min-w-0 flex-wrap gap-1 text-xs"
                  >
                    {match.groups.map((value, index) => (
                      <span
                        key={index}
                        title={value}
                        className={cn(
                          "max-w-full break-all rounded px-1.5 py-0.5",
                          captureColor(index),
                        )}
                      >
                        <b className="font-semibold">${index + 1}</b> {captureValue(value)}
                      </span>
                    ))}
                    {Object.entries(match.namedGroups).map(([name, value]) => (
                      <span
                        key={name}
                        title={value}
                        className="max-w-full break-all rounded bg-muted px-1.5 py-0.5"
                      >
                        <b className="font-semibold">{name}</b> {captureValue(value)}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
