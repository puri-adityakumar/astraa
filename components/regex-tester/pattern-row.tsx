"use client";

import { forwardRef, type ReactNode } from "react";
import { AlertCircle, ChevronDown, Link, Share2 } from "lucide-react";
import { useRegexTester } from "@/lib/stores/regex-tester";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CopyButton } from "./copy-button";
import { FlagChips } from "./flag-chips";
import { PatternHighlightInput, type PatternHighlightInputHandle } from "./pattern-highlight-input";
import { ReferenceSheet } from "./reference-sheet";
import styles from "./workspace.module.css";

interface PatternRowProps {
  error: string | null;
  literal: string;
  onShare: () => void;
  onInsertAtCaret: (text: string) => void;
  exportSlot: ReactNode;
}

export const PatternRow = forwardRef<PatternHighlightInputHandle, PatternRowProps>(
  function PatternRow({ error, literal, onShare, onInsertAtCaret, exportSlot }, ref) {
    const pattern = useRegexTester((s) => s.pattern);
    const flags = useRegexTester((s) => s.flags);
    const setPattern = useRegexTester((s) => s.setPattern);
    const prefix = `Invalid regular expression: /${pattern}/${flags}: `;

    return (
      <div className={cn(styles.pattern, "border-b border-border bg-muted/20")}>
        <label htmlFor="regex-pattern" className={cn(styles.label, "text-sm font-semibold")}>
          Pattern
        </label>
        <div
          className={cn(
            styles.expression,
            "flex min-w-0 items-center rounded-md border bg-card px-3 font-mono",
            "focus-within:ring-2",
            error
              ? "border-destructive focus-within:ring-destructive dark:border-red-400 dark:focus-within:ring-red-400"
              : "border-input focus-within:ring-ring",
          )}
        >
          <span aria-hidden className="text-lg text-muted-foreground">
            /
          </span>
          <PatternHighlightInput
            id="regex-pattern"
            ref={ref}
            value={pattern}
            onChange={setPattern}
            placeholder="Enter a pattern"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "pattern-error" : undefined}
            invalid={Boolean(error)}
          />
          <span aria-hidden className="text-lg text-muted-foreground">
            /
          </span>
          <span aria-hidden className={cn(styles.suffix, "text-sm font-semibold text-primary")}>
            {flags}
          </span>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Regex flags: ${flags || "none"}`}
                className={cn(styles.flagMenu, "items-center justify-center text-sm text-primary")}
              >
                {flags || "Flags"} <ChevronDown className="size-4" aria-hidden />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              collisionPadding={8}
              aria-label="Regex flags"
              className="max-h-[var(--radix-popover-content-available-height)] overflow-auto p-2"
            >
              <p className="mb-2 text-sm font-semibold">Flags</p>
              <FlagChips expanded />
            </PopoverContent>
          </Popover>
        </div>
        <div className={styles.flags}>
          <span aria-hidden className="text-xs text-muted-foreground">
            Flags
          </span>
          <FlagChips />
        </div>
        <div role="group" aria-label="Pattern actions" className={styles.actions}>
          <ReferenceSheet onInsertAtCaret={onInsertAtCaret} />
          <CopyButton
            text={literal}
            label="regex literal"
            tooltip
            className="border-0 bg-transparent"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" aria-label="Share" className="min-h-touch px-3 !text-sm">
                <Share2 aria-hidden />
                <span>Share</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-2rem)]">
              <DropdownMenuItem
                className="min-h-touch gap-2"
                onSelect={onShare}
                aria-describedby="regex-share-note"
              >
                <Link className="size-4" aria-hidden />
                Copy shareable link
              </DropdownMenuItem>
              <p id="regex-share-note" className="px-2 pb-2 text-xs text-muted-foreground">
                Includes the pattern, flags, test string and replacement.
              </p>
              {exportSlot}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {error && (
          <p
            id="pattern-error"
            role="alert"
            className="col-span-full flex min-w-0 items-start gap-2 py-1 text-sm
              text-destructive dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="[overflow-wrap:anywhere]">
              {error.startsWith(prefix) ? error.slice(prefix.length) : error}
            </span>
          </p>
        )}
      </div>
    );
  },
);
