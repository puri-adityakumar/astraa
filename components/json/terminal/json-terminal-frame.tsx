"use client";

import type { ReactNode } from "react";

export type JsonTerminalFrameVariant = "page" | "panel";

export type JsonTerminalFrameProps = {
  /** Pixel/mono title-bar text, e.g. "json". */
  title: string;
  /** Title-bar right side (e.g. validity hint). */
  titleAside?: ReactNode;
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
 * A's terminal frame around the JSON tool at every size: thin border, mono
 * title bar, main area, then the command cluster and status line pinned to
 * the frame's bottom edge. Switching is CSS-only. In the panel flavour the
 * bottom cluster is `sticky bottom-0` inside the shell's scrolling column —
 * never `position: fixed`.
 */
export function JsonTerminalFrame({
  title,
  titleAside,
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
      className="flex min-h-0 min-w-0 max-w-full flex-col rounded-md border bg-card text-foreground"
    >
      <div
        data-testid="json-terminal-frame-title"
        className="flex shrink-0 items-center gap-2 rounded-t-md border-b bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground"
      >
        <span className="min-w-0 truncate text-foreground">{title}</span>
        {titleAside ? (
          <span className="ml-auto flex min-w-0 shrink-0 items-center gap-2">
            {titleAside}
          </span>
        ) : null}
      </div>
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
        className="flex min-h-0 min-w-0 flex-1 flex-col p-3 sm:p-4"
      >
        {main}
      </div>
      {bottom}
    </div>
  );
}
