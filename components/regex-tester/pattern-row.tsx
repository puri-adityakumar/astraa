"use client";

import { forwardRef, useCallback } from "react";
import { AlertCircle, Link, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { FlagChips } from "./flag-chips";
import {
  PatternHighlightInput,
  type PatternHighlightInputHandle,
} from "./pattern-highlight-input";
import { useRegexTester } from "@/lib/stores/regex-tester";

export interface PatternRowProps {
  error: string | null;
  literal: string;
  onShare: () => void;
  exportSlot?: React.ReactNode;
  compact: boolean;
}

export const PatternRow = forwardRef<
  PatternHighlightInputHandle,
  PatternRowProps
>(function PatternRow({ error, literal, onShare, exportSlot, compact }, ref) {
  const pattern = useRegexTester((s) => s.pattern);
  const setPattern = useRegexTester((s) => s.setPattern);

  const handleChange = useCallback(
    (next: string) => setPattern(next),
    [setPattern],
  );

  const hasError = Boolean(error);

  const label = (
    <label
      htmlFor="regex-pattern"
      className={cn("text-sm text-foreground", compact ? "font-medium" : "font-semibold")}
    >
      {compact ? "Regular expression pattern" : "Pattern"}
    </label>
  );

  const input = (
    <div className={cn("flex items-center", compact ? "gap-2" : "min-w-0 gap-1.5")}>
      <span
        aria-hidden="true"
        className="font-mono text-lg text-muted-foreground select-none"
      >
        /
      </span>
      <PatternHighlightInput
        id="regex-pattern"
        ref={ref}
        value={pattern}
        onChange={handleChange}
        placeholder="Enter a regular expression"
        aria-invalid={hasError}
        aria-describedby={hasError ? "pattern-error" : undefined}
        invalid={hasError}
      />
      <span
        aria-hidden="true"
        className="font-mono text-lg text-muted-foreground select-none"
      >
        /
      </span>
    </div>
  );

  const terminalActions = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <FlagChips />
      <div className="flex items-center gap-2">
        <CopyButton text={literal} label="regex literal" size="icon" />
        <Tooltip delayDuration={150}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onShare}
              aria-label="Copy shareable link"
              className="shrink-0 min-h-touch min-w-touch"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Copy shareable link</TooltipContent>
        </Tooltip>
        {exportSlot}
      </div>
    </div>
  );

  return (
    <div className={compact ? "space-y-3" : "space-y-1.5"}>
      {compact ? (
        <>
          {label}
          {input}
          {terminalActions}
        </>
      ) : (
        <>
          <div className="flex min-h-touch items-center justify-between gap-2">
            {label}
            <div role="group" aria-label="Pattern actions" className="flex items-center gap-1">
              <CopyButton text={literal} label="regex literal" tooltip />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="min-h-touch gap-1.5">
                    <Share2 className="size-4" aria-hidden="true" />
                    Share
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 max-w-[calc(100vw-2rem)]">
                  <DropdownMenuItem
                    className="min-h-touch gap-2"
                    onSelect={onShare}
                    aria-describedby="regex-share-note"
                  >
                    <Link className="size-4" aria-hidden="true" />
                    Copy shareable link
                  </DropdownMenuItem>
                  <p id="regex-share-note" className="px-2 pb-2 text-xs text-muted-foreground">
                    The link includes your pattern, flags, test string and replacement.
                  </p>
                  {exportSlot}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="grid min-w-0 items-center gap-2 pb-1 lg:grid-cols-[minmax(0,1fr)_auto]
            [@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:grid-cols-[minmax(0,1fr)_auto]">
            {input}
            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-muted-foreground min-[390px]:inline">Flags</span>
              <FlagChips web />
            </div>
          </div>
        </>
      )}
      {hasError && (
        <p
          id="pattern-error"
          role="alert"
          className="flex items-start gap-2 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});
