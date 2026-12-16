"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type JsonTerminalFrameVariant = "page" | "panel";

export type JsonTerminalFrameProps = {
  /** Main pane: the active view (text/tree/convert/generate). */
  main: ReactNode;
  /** Status line pinned at the bottom of the frame. */
  status?: ReactNode;
  /** "panel" drops page-only spacing (terminal panels already have chrome). */
  variant?: JsonTerminalFrameVariant;
};

export function JsonTerminalFrame({
  main,
  status,
  variant = "page",
}: JsonTerminalFrameProps) {
  return (
    <div
      data-testid="json-terminal-frame"
      className="flex min-h-0 min-w-0 max-w-full flex-col rounded-xl border bg-card text-foreground"
    >
      <div
        data-testid="json-terminal-main"
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col p-3 xs:p-4 sm:p-6",
          variant === "page" && "max-[374px]:p-2",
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
