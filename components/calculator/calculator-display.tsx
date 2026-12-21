"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { KeypadState } from "@/lib/calculator/keypad";

interface CalculatorDisplayProps {
  state: KeypadState;
  value: string | null;
  compact: boolean;
  scientific: boolean;
  onEdit: (text: string) => void;
  onPress: (key: string) => void;
}

export function CalculatorDisplay({
  state,
  value,
  compact,
  scientific,
  onEdit,
  onPress,
}: CalculatorDisplayProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const complete = state.phase !== "entry";
  const error = state.phase === "error";

  useEffect(() => {
    const field = input.current;
    if (field && field !== document.activeElement) field.scrollTop = field.scrollHeight;
  }, [state.expression]);

  useEffect(() => {
    const result = readout.current;
    if (!complete || !result) return;
    const { top, bottom, left, width } = result.getBoundingClientRect();
    const visible = (y: number) => result.contains(document.elementFromPoint(left + width / 2, y));
    if (!visible(top + 1) || !visible(bottom - 1)) {
      result.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }, [complete, state]);

  const indicators = [
    scientific ? state.angle : null,
    scientific && state.second ? "2ND" : null,
    scientific && state.hyp ? "HYP" : null,
    state.notation === "SCI" ? "SCI" : null,
    state.memory !== null ? "M" : null,
  ].filter((badge): badge is string => badge !== null);

  return (
    <div
      className={cn(
        "font-mono text-foreground",
        compact
          ? "flex flex-wrap items-center gap-x-4 rounded-md bg-muted px-3 py-2"
          : "bg-muted/50 px-4 pb-2.5 pt-2",
      )}
    >
      {!compact && indicators.length > 0 && (
        <div
          aria-hidden="true"
          className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground"
        >
          {indicators.map((badge) => (
            <span
              key={badge}
              className={cn(
                "rounded px-1.5 py-0.5",
                badge === state.angle ? "bg-muted text-foreground/80" : "bg-primary/15 text-primary",
              )}
            >
              {badge}
            </span>
          ))}
        </div>
      )}
      <textarea
        ref={input}
        aria-label="Expression"
        aria-invalid={error}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        rows={1}
        placeholder={compact ? "Type an expression" : "Enter expression"}
        value={state.expression}
        onChange={(event) => onEdit(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
            return;
          }
          if (event.key === "Enter" || event.key === "=") {
            event.preventDefault();
            onPress("=");
          } else if (!compact && event.key === "Escape") {
            event.preventDefault();
            onPress(state.expression || state.phase === "error" ? "C" : "AC");
          }
        }}
        className={cn(
          "block max-h-28 resize-none break-all rounded-md bg-transparent px-1 py-1.5",
          "text-base leading-5 placeholder:text-muted-foreground [field-sizing:content]",
          "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
          compact ? "min-w-0 flex-[1_1_10rem]" : "w-full text-right sm:text-sm",
        )}
      />
      <div
        ref={readout}
        className={cn(
          "min-w-0 break-all text-right leading-9",
          compact ? "ml-auto scroll-mt-4" : "scroll-mt-40",
          error || (value && value.length > 16) ? "text-xl" : compact ? "text-2xl" : "text-3xl",
        )}
      >
        {compact && <span className="text-primary">= </span>}
        {value ?? (error ? "Error" : "—")}
      </div>
      <div role="status" aria-atomic="true" className="sr-only">
        {complete && (error ? "Calculation error" : `Result: ${value}`)}
      </div>
    </div>
  );
}
