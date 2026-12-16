"use client";

import { forwardRef, useCallback } from "react";
import { AlertCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  onShare?: () => void;
  exportSlot?: React.ReactNode;
}

export const PatternRow = forwardRef<
  PatternHighlightInputHandle,
  PatternRowProps
>(function PatternRow({ error, literal, onShare, exportSlot }, ref) {
  const pattern = useRegexTester((s) => s.pattern);
  const setPattern = useRegexTester((s) => s.setPattern);

  const handleChange = useCallback(
    (next: string) => setPattern(next),
    [setPattern],
  );

  const hasError = Boolean(error);

  return (
    <div className="space-y-3">
      <label htmlFor="regex-pattern" className="text-sm font-medium text-foreground">
        Regular expression pattern
      </label>
      <div className="flex items-center gap-2">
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
                disabled={!onShare}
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
