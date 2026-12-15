"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { KeypadState } from "@/lib/calculator/keypad";

interface CalculatorDisplayProps {
  state: KeypadState;
  value: string | null;
  compact: boolean;
  onEdit: (text: string) => void;
  onPress: (key: string) => void;
}

export function CalculatorDisplay({
  state,
  value,
  compact,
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

  return (
    <div
      className={cn(
        "bg-muted/50 font-mono text-foreground",
        compact ? "flex flex-wrap items-center gap-x-4 px-3 py-2" : "px-4 pb-3 pt-2",
      )}
    >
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
        onChange={(event) => {
          const text = event.currentTarget.value;
          const appended = text.slice(state.expression.length);
          if (
            state.phase === "result" &&
            text.startsWith(state.expression) &&
            /^[0-9.+\-*/^()%]$/.test(appended)
          ) {
            onPress(appended);
          } else {
            onEdit(text);
          }
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
            return;
          }
          if (event.key === "Enter" || event.key === "=") {
            event.preventDefault();
            onPress("=");
          } else if (!compact && event.key === "Escape") {
            event.preventDefault();
            onPress("C");
          }
        }}
        className={cn(
          "block max-h-32 resize-none break-all rounded-md bg-transparent px-1 py-3",
          "text-base leading-5 placeholder:text-muted-foreground [field-sizing:content]",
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
