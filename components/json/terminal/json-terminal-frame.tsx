"use client";

import type { ReactNode } from "react";

export type JsonTerminalFrameVariant = "page" | "panel";

export type JsonTerminalFrameProps = {
  /** Main pane: the active view (text/tree/convert/generate). */
  main: ReactNode;
  /** Side pane: the tree pane (md stacked via panesOpen, lg split). */
  side?: ReactNode;
  /** Command cluster pinned at the bottom of the main column. */
  command?: ReactNode;
  /** Status line pinned at the bottom of the frame. */
  status?: ReactNode;
  /** "panel" drops page-only spacing (terminal panels already have chrome). */
  variant?: JsonTerminalFrameVariant;
};

/**
 * Frame around the JSON tool: main area, then the command cluster and status line pinned to
 * the frame's bottom edge. Switching is CSS-only. In the panel flavour the
 * bottom cluster is `sticky bottom-0` inside the shell's scrolling column —
 * never `position: fixed`.
 */
export function JsonTerminalFrame({
  main,
  side,
  command,
  status,
  variant = "page",
}: JsonTerminalFrameProps) {
  let bottom: ReactNode = null;
  if (command || status) {
    const cluster = (
      <>
        {command ? (
          <div
            data-testid="json-terminal-command"
            className="shrink-0 border-t bg-muted px-3 py-2"
          >
            {command}
          </div>
        ) : null}
        {status ? (
          <div data-testid="json-terminal-status" className="shrink-0 border-t">
            {status}
          </div>
        ) : null}
      </>
    );
    bottom =
      variant === "panel" ? (
        <div className="bottom-0 z-10 [@media(min-height:568px)]:sticky">{cluster}</div>
      ) : (
        cluster
      );
  }

  return (
    <div
      data-testid="json-terminal-frame"
      className="flex min-h-0 min-w-0 max-w-full flex-col rounded-xl border bg-card text-foreground"
    >
      {side ? (
        <div
          data-testid="json-terminal-side"
          className="min-h-0 min-w-0 border-b"
        >
          {side}
        </div>
      ) : null}
      <div
        data-testid="json-terminal-main"
        className="flex min-h-0 min-w-0 flex-1 flex-col p-3 xs:p-4 sm:p-6"
      >
        {main}
      </div>
      {bottom}
    </div>
  );
}
