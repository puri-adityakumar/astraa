"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { unitCategories } from "@/lib/unit-conversions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UnitConverterForm } from "@/components/units/unit-converter-form";
import type { UnitCategory } from "@/lib/unit-conversions";

export type UnitConverterVariant = "page" | "panel";

interface UnitConverterClientProps {
  variant?: UnitConverterVariant;
}

const WEB_CATEGORY_FOCUS_INSET =
  "max-md:landscape:[@media(min-height:24rem)]:focus-visible:scroll-mt-24";

const SCROLL_EDGE_TOLERANCE_PX = 2;

function getScrollEdges(el: HTMLElement): { up: boolean; down: boolean } {
  const maxScroll = el.scrollHeight - el.clientHeight;
  if (maxScroll <= SCROLL_EDGE_TOLERANCE_PX) return { up: false, down: false };
  return {
    up: el.scrollTop > SCROLL_EDGE_TOLERANCE_PX,
    down: el.scrollTop < maxScroll - SCROLL_EDGE_TOLERANCE_PX,
  };
}

function getScrollMask({ up, down }: { up: boolean; down: boolean }): string | undefined {
  if (up && down) {
    return "linear-gradient(to bottom, transparent 0%, black 2.25rem,"
      + " black calc(100% - 2.25rem), transparent 100%)";
  }
  if (down) {
    return "linear-gradient(to bottom, black calc(100% - 2.25rem), transparent 100%)";
  }
  if (up) {
    return "linear-gradient(to bottom, transparent 0%, black 2.25rem, black 100%)";
  }
  return undefined;
}

function initialSelection(category?: UnitCategory) {
  const [from, to] = category?.units ?? [];
  return category && from && to ? { category, from, to } : null;
}

export function UnitConverterClient({ variant = "page" }: UnitConverterClientProps) {
  const [selection, setSelection] = useState(() => initialSelection(unitCategories[0]));
  const [expanded, setExpanded] = useState(false);
  const [scrollEdges, setScrollEdges] = useState({ up: false, down: false });
  const toggle = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const restoreFocus = useRef(false);
  const id = useId();
  const compact = variant === "panel";
  const reducedMotion = useReducedMotion();

  const syncScrollEdges = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const next = getScrollEdges(nav);
    setScrollEdges((prev) => (prev.up === next.up && prev.down === next.down ? prev : next));
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    syncScrollEdges();
    const observer = new ResizeObserver(syncScrollEdges);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [compact, expanded, syncScrollEdges]);

  useLayoutEffect(() => {
    const button = toggle.current;
    if (!compact || expanded || !button) return;
    if (restoreFocus.current) {
      restoreFocus.current = false;
      button.focus({ preventScroll: true });
    }
    const disclosure = button.parentElement;
    const transcript = button.closest("main");
    if (!disclosure || !transcript || document.activeElement !== button) return;

    const reveal = () => {
      if (document.activeElement !== button) return;
      const target = button.getBoundingClientRect();
      const viewport = transcript.getBoundingClientRect();
      const top = target.top - viewport.top - 4;
      const bottom = target.bottom - viewport.bottom + 4;
      const offset = top < 0 ? top : Math.max(0, bottom);
      if (offset) transcript.scrollBy({ top: offset, behavior: "instant" });
    };

    reveal();
    const afterResize = new ResizeObserver(() => {
      afterResize.disconnect();
      reveal();
    });
    afterResize.observe(disclosure);
    return () => afterResize.disconnect();
  }, [compact, expanded]);

  if (!selection) return null;
  const { category, from, to } = selection;

  function selectCategory(next: UnitCategory) {
    setSelection(initialSelection(next));
    if (compact) {
      restoreFocus.current = true;
    } else if (toggle.current?.offsetWidth) {
      toggle.current.focus();
    }
    setExpanded(false);
  }

  const scrollMask = getScrollMask(scrollEdges);
  const isScrollable = scrollEdges.up || scrollEdges.down;
  const indicatorClass = cn(
    "pointer-events-none flex h-5 items-center justify-center transition-opacity",
    compact ? "text-term-muted" : "text-muted-foreground",
  );

  const categories = (
    <div
      className="min-w-0"
      data-units-categories={compact ? (expanded ? "open" : "closed") : undefined}
    >
      {!compact && (
        <h2 className={cn(
          "hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground md:block",
          isScrollable ? "mb-0.5" : "mb-3",
        )}>
          Categories
        </h2>
      )}
      <Button
        ref={toggle}
        type="button"
        variant={compact ? "ghost" : "outline"}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-current`}
        aria-expanded={expanded}
        aria-controls={`${id}-categories`}
        onClick={() => setExpanded((open) => !open)}
        className={cn(
          "h-11 w-full justify-between gap-2 px-3",
          compact
            ? "rounded-none border-b border-term-surface2 text-term-fg hover:bg-term-surface"
              + " hover:text-term-fg"
            : "border-border bg-card md:hidden",
          !compact && WEB_CATEGORY_FOCUS_INSET,
        )}
      >
        <span id={`${id}-label`} className={compact ? "text-xs text-term-muted" : undefined}>
          Categories
        </span>
        <span id={`${id}-current`} className={cn(
          "ml-auto min-w-0 truncate",
          compact ? "text-term-accent" : "text-primary",
        )}>
          {category.name}
        </span>
        <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0", expanded && "rotate-180")} />
      </Button>
      <div
        className={cn(
          "relative",
          !expanded && (compact ? "hidden" : "hidden md:block"),
          compact && "border-b border-term-surface2",
        )}
      >
        {isScrollable && (
          <div aria-hidden="true" className={cn(indicatorClass, !scrollEdges.up && "opacity-0")}>
            <ChevronUp
              className={cn(
                "size-4",
                !reducedMotion && scrollEdges.up && "animate-scroll-hint-up",
              )}
            />
          </div>
        )}
        <nav
          ref={navRef}
          id={`${id}-categories`}
          aria-label="Conversion categories"
          onScroll={syncScrollEdges}
          style={scrollMask ? { maskImage: scrollMask, WebkitMaskImage: scrollMask } : undefined}
          className={cn(
            "grid scroll-py-6 gap-1 overscroll-contain",
            "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
            expanded && "max-h-[min(38dvh,12rem)] overflow-y-auto",
            !isScrollable && expanded && "mt-1",
            compact
              ? "grid-cols-2 pb-1 sm:grid-cols-3"
              : "grid-cols-2 md:mt-0 md:max-h-[min(56dvh,35rem)] md:grid-cols-1"
                + " md:overflow-y-auto",
          )}
        >
          {unitCategories.map((option) => (
            <Button
              key={option.name}
              type="button"
              variant="ghost"
              aria-pressed={category.name === option.name}
              onClick={() => selectCategory(option)}
              className={cn(
                "h-auto min-h-touch min-w-0 justify-start whitespace-normal px-3 text-left"
                  + " focus-visible:ring-inset focus-visible:ring-offset-0",
                compact
                  ? "text-xs text-term-muted hover:bg-term-surface hover:text-term-fg"
                    + " aria-pressed:bg-term-surface aria-pressed:text-term-accent"
                  : "text-sm text-muted-foreground aria-pressed:bg-primary/10"
                    + " aria-pressed:text-primary",
                !compact && WEB_CATEGORY_FOCUS_INSET,
              )}
            >
              {option.name}
            </Button>
          ))}
        </nav>
        {isScrollable && (
          <div aria-hidden="true" className={cn(indicatorClass, !scrollEdges.down && "opacity-0")}>
            <ChevronDown
              className={cn(
                "size-4",
                !reducedMotion && scrollEdges.down && "animate-scroll-hint-down",
              )}
            />
          </div>
        )}
      </div>
    </div>
  );

  const form = (
    <UnitConverterForm
      category={category}
      from={from}
      to={to}
      onUnitsChange={(from, to) => setSelection({ category, from, to })}
      variant={variant}
      categories={categories}
    />
  );

  if (compact) {
    return <div className="min-w-0 font-mono text-term-fg">{form}</div>;
  }

  return (
    <div className="container max-w-5xl space-y-6 px-4 pt-24 pb-10 sm:space-y-8 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Unit Converter
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
          Convert measurements across length, temperature, time and more.
        </p>
      </header>
      <div className="grid items-start gap-3 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
        {categories}
        <Card className="min-w-0 space-y-5 border-border bg-card p-4 sm:space-y-6 sm:p-6 md:p-8">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Convert {category.name}
          </h2>
          {form}
        </Card>
      </div>
    </div>
  );
}
