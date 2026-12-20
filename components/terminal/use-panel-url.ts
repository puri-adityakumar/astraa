"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  closePanelTransition,
  initialPanel,
  openPanelTransition,
  popstatePanel,
} from "@/lib/terminal/panel-history";
import type { TerminalToolSlug } from "@/lib/terminal/slugs";
import type { ToolSlug } from "@/lib/terminal/types";

interface UsePanelUrl {
  panel: TerminalToolSlug | null;
  open: (slug: ToolSlug) => void;
  close: () => void;
}

/**
 * Panel URL sync (architecture §8): home→panel pushState("/tools/<slug>")
 * with the tool's metadata title, panel→panel replaceState, closing via
 * history.back() when we pushed the entry or replaceState("/") otherwise,
 * and popstate driving open/close so Back closes and Forward reopens. No
 * path reloads the document.
 */
export function usePanelUrl(initialSlug?: ToolSlug, onPopPanel?: () => void): UsePanelUrl {
  const [initial] = useState(() => typeof window === "undefined"
    ? initialPanel(initialSlug)
    : initialPanel(initialSlug, history.state, location.pathname, performance.timeOrigin));
  const [panel, setPanel] = useState(initial.panel);
  const panelRef = useRef(initial.panel);
  const pushedRef = useRef(initial.pushed);

  useEffect(() => {
    document.title = initial.title;
    const handlePopState = (event: PopStateEvent) => {
      const { pathname } = window.location;
      if (pathname !== "/" && pathname !== "/tools" && !pathname.startsWith("/tools/")) return;
      const next = popstatePanel(event.state, pathname, performance.timeOrigin);
      pushedRef.current = next.pushed;
      panelRef.current = next.panel;
      document.title = next.title;
      if (next.panel !== null) onPopPanel?.();
      setPanel(next.panel);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [initial, onPopPanel]);

  const open = useCallback((slug: ToolSlug) => {
    const transition = openPanelTransition(panelRef.current, slug);
    if (transition.kind !== "push" && transition.kind !== "replace") return;
    const push = transition.kind === "push";
    if (push) pushedRef.current = true;
    const state = pushedRef.current
      ? { ...transition.state, termPushOrigin: performance.timeOrigin }
      : transition.state;
    window.history[push ? "pushState" : "replaceState"](state, "", transition.url);
    panelRef.current = transition.panel;
    document.title = transition.title;
    setPanel(transition.panel);
  }, []);

  const close = useCallback(() => {
    if (panelRef.current === null) return;
    const transition = closePanelTransition(pushedRef.current);
    if (transition.kind === "none") return;
    pushedRef.current = false;
    panelRef.current = null;
    document.title = transition.title;
    setPanel(null);
    if (transition.kind === "back") {
      // Optimistically closed; popstate confirms with the same state.
      window.history.back();
    } else if (transition.kind === "replace") {
      window.history.replaceState(transition.state, "", transition.url);
    }
  }, []);

  return { panel, open, close };
}
