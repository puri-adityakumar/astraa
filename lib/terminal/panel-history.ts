/**
 * Pure decisions for panel URL sync (architecture §8): which History API
 * call a panel open or close needs, and which document.title belongs to
 * each state. The hook in components/terminal applies these to
 * window.history — pushState home→panel, replaceState panel→panel,
 * history.back() on close when we pushed the entry, replaceState("/")
 * otherwise. Fragment navigation on the Regex route can lack panel state.
 */
import type { Metadata } from "next";
import { homeMetadata, toolMetadataBySlug, toolsMetadata } from "@/lib/site-metadata";
import { isTerminalToolSlug, type TerminalToolSlug } from "./slugs";
import type { ToolSlug } from "./types";

/** Key carried by history entries that open a tool panel. */
export const PANEL_STATE_KEY = "termPanel";

export interface PanelHistoryState {
  [PANEL_STATE_KEY]?: string;
  termPushOrigin?: number;
}

/** Keep in sync with the root layout's title template ("%s | Astraa"). */
const TITLE_TEMPLATE = "%s | Astraa";

function metadataTitle(title: Metadata["title"]): string {
  if (typeof title === "string") return TITLE_TEMPLATE.replace("%s", title);
  if (title && typeof title === "object" && "absolute" in title && title.absolute) {
    return title.absolute;
  }
  return "";
}

/** The home document title, from the shared home metadata. */
export function homeDocTitle(): string {
  return metadataTitle(homeMetadata.title);
}

/** A tool's document title, from the shared per-tool metadata. */
export function toolDocTitle(slug: TerminalToolSlug): string {
  return metadataTitle(toolMetadataBySlug[slug]?.title);
}

export type PanelTransition =
  | {
      kind: "push";
      url: string;
      state: PanelHistoryState;
      title: string;
      panel: TerminalToolSlug;
    }
  | {
      kind: "replace";
      url: string;
      state: PanelHistoryState;
      title: string;
      panel: TerminalToolSlug | null;
    }
  | { kind: "back"; panel: null; title: string }
  | { kind: "none" };

/** Open `next` while `current` shows (null = home): push or replace. */
export function openPanelTransition(
  current: TerminalToolSlug | null,
  next: ToolSlug,
): PanelTransition {
  if (current === next || !isTerminalToolSlug(next)) return { kind: "none" };
  const url = `/tools/${next}`;
  const state: PanelHistoryState = { [PANEL_STATE_KEY]: next };
  const title = toolDocTitle(next);
  if (current === null) {
    return { kind: "push", url, state, title, panel: next };
  }
  return { kind: "replace", url, state, title, panel: next };
}

/** Close the current panel; `pushed` says whether our pushState created the entry. */
export function closePanelTransition(pushed: boolean): PanelTransition {
  const title = homeDocTitle();
  if (pushed) return { kind: "back", panel: null, title };
  return { kind: "replace", url: "/", state: {}, title, panel: null };
}

/** Where a popstate (Back/Forward) leaves the panel and title. */
export function popstatePanel(state: unknown, pathname?: string, timeOrigin?: number): {
  panel: TerminalToolSlug | null;
  pushed: boolean;
  title: string;
} {
  const marker = state as PanelHistoryState | null;
  const slug = marker?.[PANEL_STATE_KEY];
  if (
    marker && typeof slug === "string" && isTerminalToolSlug(slug) &&
    (pathname === undefined || pathname === `/tools/${slug}`) &&
    (marker.termPushOrigin === undefined || Number.isFinite(marker.termPushOrigin))
  ) {
    return {
      panel: slug,
      pushed: marker.termPushOrigin === timeOrigin,
      title: toolDocTitle(slug),
    };
  }
  if (pathname === "/tools/regex") {
    return { panel: "regex", pushed: false, title: toolDocTitle("regex") };
  }
  const title = pathname === "/tools" ? metadataTitle(toolsMetadata.title) : homeDocTitle();
  return { panel: null, pushed: false, title };
}

export function initialPanel(
  initialSlug: ToolSlug | undefined,
  state: unknown = null,
  pathname = initialSlug ? `/tools/${initialSlug}` : "/",
  timeOrigin?: number,
): ReturnType<typeof popstatePanel> {
  const entry = popstatePanel(state, pathname, timeOrigin);
  if (
    entry.panel === null && initialSlug && isTerminalToolSlug(initialSlug) &&
    pathname === `/tools/${initialSlug}`
  ) {
    return { panel: initialSlug, pushed: false, title: toolDocTitle(initialSlug) };
  }
  return entry;
}
