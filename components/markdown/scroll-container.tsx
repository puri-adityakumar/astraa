"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";

const SCROLL_EDGE_TOLERANCE_PX = 2;

export function getScrollEdges(el: HTMLElement): { up: boolean; down: boolean } {
  const maxScroll = el.scrollHeight - el.clientHeight;
  if (maxScroll <= SCROLL_EDGE_TOLERANCE_PX) return { up: false, down: false };
  return {
    up: el.scrollTop > SCROLL_EDGE_TOLERANCE_PX,
    down: el.scrollTop < maxScroll - SCROLL_EDGE_TOLERANCE_PX,
  };
}

export function getScrollMask({ up, down }: { up: boolean; down: boolean }): string | undefined {
  if (up && down) {
    return (
      "linear-gradient(to bottom, transparent 0%, black 2.25rem,"
      + " black calc(100% - 2.25rem), transparent 100%)"
    );
  }
  if (down) {
    return "linear-gradient(to bottom, black calc(100% - 2.25rem), transparent 100%)";
  }
  if (up) {
    return "linear-gradient(to bottom, transparent 0%, black 2.25rem, black 100%)";
  }
  return undefined;
}

export const HIDDEN_SCROLLBAR_CLASS =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const OWN_SCROLL_SELECTOR = "[data-scroll-area], .cm-scroller, [role='menu'], [role='dialog']";

/**
 * Scrolls `scroller` for wheel events that land on non-scrolling chrome inside `host`
 * (toolbar, status bar, page margins), so the wheel never hits a dead zone.
 */
export function forwardWheel(
  event: WheelEvent,
  scroller: HTMLElement | null | undefined,
  host: HTMLElement | null | undefined,
): void {
  const target = event.target;
  if (!scroller || !host || event.ctrlKey || event.deltaY === 0) return;
  if (!(target instanceof Element) || !host.contains(target) || scroller.contains(target)) return;
  if (target.closest(OWN_SCROLL_SELECTOR)) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientHeight : 1;
  scroller.scrollBy({ top: event.deltaY * unit });
}

type ScrollFadeAreaProps = {
  children: ReactNode;
  className?: string;
  viewportClassName?: string;
  "aria-label"?: string;
  role?: string;
  tabIndex?: number;
  observeMutations?: boolean;
};

export function ScrollFadeArea({
  children,
  className,
  viewportClassName,
  "aria-label": ariaLabel,
  role,
  tabIndex,
  observeMutations = true,
}: ScrollFadeAreaProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [edges, setEdges] = useState({ up: false, down: false });

  const sync = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const next = getScrollEdges(el);
    setEdges((prev) => (prev.up === next.up && prev.down === next.down ? prev : next));
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    sync();
    const resize = new ResizeObserver(sync);
    resize.observe(el);
    const content = el.firstElementChild;
    if (content) resize.observe(content);
    const mutation = observeMutations ? new MutationObserver(sync) : undefined;
    mutation?.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      resize.disconnect();
      mutation?.disconnect();
    };
  }, [sync, observeMutations]);

  const mask = getScrollMask(edges);

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col", className)}>
      {edges.up && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-1 z-10 flex justify-center",
            "text-muted-foreground/75",
          )}
        >
          <ChevronUp
            className={cn("size-4", !reducedMotion && "animate-scroll-hint-up")}
          />
        </div>
      )}
      <div
        ref={viewportRef}
        data-scroll-area=""
        onScroll={sync}
        aria-label={ariaLabel}
        role={role}
        tabIndex={tabIndex}
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          HIDDEN_SCROLLBAR_CLASS,
          viewportClassName,
        )}
      >
        {children}
      </div>
      {edges.down && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-1 z-10 flex justify-center",
            "text-muted-foreground/75",
          )}
        >
          <ChevronDown
            className={cn("size-4", !reducedMotion && "animate-scroll-hint-down")}
          />
        </div>
      )}
    </div>
  );
}
