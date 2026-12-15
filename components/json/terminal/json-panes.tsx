"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { VIEWS } from "../view-tabs";
import type { View } from "@/lib/json/types";

export type JsonPanesProps = {
  view: View;
  /** Active main view content (text/tree/convert/generate). */
  main: ReactNode;
  /** Tree pane content, rendered inside the side pane. */
  side?: ReactNode;
  /**
   * Command cluster, rendered below the main pane. Below lg it flows at the
   * bottom of the panes (the frame's bottom edge); at lg in the page variant
   * the grid pins it at the bottom of the RIGHT column (DECISION #2).
   */
  command?: ReactNode;
  /** md stacked pane expansion state (from the shared terminal context). */
  panesOpen: boolean;
  /**
   * "page" enables the lg split; "panel" always uses the stacked model (the
   * terminal panel column is capped at 768px, so a split never fits there).
   */
  variant?: "page" | "panel";
};

/**
 * Layout inside the terminal frame — CSS-only per breakpoint, no UA sniffing:
 * - base (<768): main view only; the side pane stays out of the layout.
 * - md (768-1023): `panesOpen` reveals the tree pane stacked BELOW the main
 *   pane, bounded to ~45dvh with internal scroll (collapsed by default) — a
 *   tablet never hosts two cramped columns.
 * - lg+ (page variant only): the split — tree pane left, main view right
 *   with the command cluster pinned at ITS bottom, each column scrolling
 *   internally. The panel variant never splits (its command cluster is the
 *   frame's sticky bottom slot, passed via JsonTerminalFrame instead).
 */
export function JsonPanes({
  view,
  main,
  side,
  command,
  panesOpen,
  variant = "page",
}: JsonPanesProps) {
  // The split needs both columns: when the caller mounts no side pane (the
  // tree tab is active, so the tree IS the main pane), fall back to the
  // single-column flow instead of a grid with an empty right column.
  const split = variant === "page" && side != null;
  return (
    <div
      data-testid="json-panes"
      className={cn(
        "flex min-h-0 min-w-0 flex-1 flex-col gap-3",
        split &&
          "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
      )}
    >
      {VIEWS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`json-panel-${id}`}
          aria-labelledby={`json-tab-${id}`}
          hidden={view !== id}
          data-testid={view === id ? "json-panes-main" : undefined}
          className={cn("min-h-0 min-w-0 flex-1", split && "lg:col-start-2 lg:row-start-1")}
        >
          {view === id ? main : null}
        </div>
      ))}
      {side ? (
        <section
          id="json-tree-pane"
          data-testid="json-panes-side"
          aria-label="JSON tree pane"
          className={cn(
            "hidden min-h-0 min-w-0 border-t border-border",
            "md:max-h-[45dvh] md:overflow-y-auto",
            panesOpen && "md:block",
            split && "lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:block lg:h-[60dvh]",
            split && "lg:max-h-none lg:overflow-hidden lg:border-t-0",
          )}
        >
          {side}
        </section>
      ) : null}
      {command ? (
        <div
          data-testid="json-terminal-command"
          className={cn(
            "shrink-0 border-t bg-muted px-3 py-2",
            split && "lg:col-start-2 lg:row-start-2",
          )}
        >
          {command}
        </div>
      ) : null}
    </div>
  );
}
