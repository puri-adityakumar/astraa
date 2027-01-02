"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { VIEWS } from "../view-tabs";
import type { View } from "@/lib/json/types";

export type JsonPanesProps = {
  view: View;
  content: Partial<Record<View, ReactNode>>;
  tabsVisible: boolean;
  /** Tree pane content, rendered inside the side pane. */
  side?: ReactNode;
  /** Web desktop command line, below the workspace panes. */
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
 * - lg+ (page variant only): the active view and tree preview sit side by
 *   side above the command line. The panel variant never splits.
 */
export function JsonPanes({
  view,
  content,
  tabsVisible,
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
          "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start",
      )}
    >
      {VIEWS.map(({ id, label }) => (
        <div
          key={id}
          role={tabsVisible ? "tabpanel" : "region"}
          id={`json-panel-${id}`}
          aria-labelledby={tabsVisible ? `json-tab-${id}` : undefined}
          aria-label={tabsVisible ? undefined : label}
          hidden={view !== id}
          data-testid={view === id ? "json-panes-main" : undefined}
          className={cn(
            "min-h-0 min-w-0 flex-1",
            split && "peer lg:col-start-1 lg:row-start-1 lg:has-[[data-csv-import]]:col-span-full",
          )}
        >
          {content[id]}
        </div>
      ))}
      {side ? (
        <section
          id="json-tree-pane"
          data-testid="json-panes-side"
          aria-label="JSON tree pane"
          className={cn(
            "hidden min-h-0 min-w-0",
            variant === "panel" && [
              "border-t border-border md:max-h-[45dvh] md:overflow-y-auto",
              panesOpen && "md:block",
            ],
            variant === "page" && [
              "flex-col overflow-hidden rounded-md border bg-background",
              panesOpen && "md:flex md:h-[min(45dvh,22rem)]",
              split && "lg:col-start-2 lg:row-start-1 lg:flex lg:h-[var(--json-document-height)]",
              split && "lg:peer-has-[[data-csv-import]]:hidden",
            ],
          )}
        >
          {variant === "page" && (
            <p className="shrink-0 border-b bg-muted/30 px-3 py-2 text-sm font-medium">
              Tree preview
            </p>
          )}
          {side}
        </section>
      ) : null}
      {command ? (
        <div
          data-testid="json-terminal-command"
          className={cn(
            "hidden shrink-0 lg:block",
            split && "lg:col-span-2 lg:row-start-2",
          )}
        >
          {command}
        </div>
      ) : null}
    </div>
  );
}
