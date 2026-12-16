"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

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

function initialSelection(category?: UnitCategory) {
  const [from, to] = category?.units ?? [];
  return category && from && to ? { category, from, to } : null;
}

export function UnitConverterClient({ variant = "page" }: UnitConverterClientProps) {
  const [selection, setSelection] = useState(() => initialSelection(unitCategories[0]));
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const id = useId();
  const compact = variant === "panel";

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

  const categories = (
    <div
      className="min-w-0"
      data-units-categories={compact ? (expanded ? "open" : "closed") : undefined}
    >
      {!compact && (
        <h2 className="mb-3 hidden text-xs font-semibold uppercase tracking-wider
          text-muted-foreground md:block">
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
      <nav
        id={`${id}-categories`}
        aria-label="Conversion categories"
        className={cn(
          "gap-1 overscroll-contain",
          expanded ? "mt-1 grid max-h-[min(38dvh,12rem)] overflow-y-auto" : "hidden",
          compact
            ? "grid-cols-2 border-b border-term-surface2 pb-1 sm:grid-cols-3"
            : "grid-cols-2 md:mt-0 md:grid md:max-h-[min(56dvh,35rem)] md:grid-cols-1"
              + " md:overflow-y-auto md:pr-1",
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
        <p className="text-xs text-muted-foreground">All processing happens locally in your browser</p>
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
