"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type JsonTerminalFrameVariant = "page" | "panel";

export type JsonTerminalFrameProps = {
  toolbar?: ReactNode;
  /** Main pane: the active view (text/tree/convert/generate). */
  main: ReactNode;
  /** Status line pinned at the bottom of the frame. */
  status?: ReactNode;
  /** "panel" drops page-only spacing (terminal panels already have chrome). */
  variant?: JsonTerminalFrameVariant;
};

export function JsonTerminalFrame({
  toolbar,
  main,
  status,
  variant = "page",
}: JsonTerminalFrameProps) {
  return (
    <div
      data-testid="json-terminal-frame"
      className={cn(
        "flex min-h-0 min-w-0 max-w-full flex-col rounded-xl border bg-card text-foreground",
        variant === "page" && [
          "[--json-document-height:clamp(14rem,56dvh,38rem)]",
          "lg:[--json-document-height:clamp(16rem,min(54dvh,calc(100dvh-27rem)),46rem)]",
        ],
      )}
    >
      {toolbar && (
        <div className="rounded-t-xl border-b bg-muted/30 px-2 py-1 sm:px-4 sm:py-2
          [@media(orientation:landscape)_and_(max-height:480px)]:py-1">
          {toolbar}
        </div>
      )}
      <div
        data-testid="json-terminal-main"
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          variant === "panel" ? "p-3 xs:p-4 sm:p-6"
            : "p-2 sm:p-4 [@media(orientation:landscape)_and_(max-height:480px)]:py-2",
        )}
      >
        {main}
      </div>
      {status && (
        <div data-testid="json-terminal-status" className="shrink-0 border-t">
          {status}
        </div>
      )}
    </div>
  );
}
