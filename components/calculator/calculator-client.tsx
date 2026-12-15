"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, RotateCcw } from "lucide-react";
import { formatFiniteResult } from "@/lib/calculator/calculator-utils";
import {
  editExpression,
  initialKeypad,
  keypadShortcut,
  NUMERIC_KEYS,
  pressKey,
  preview,
  SCIENTIFIC_KEYS,
} from "@/lib/calculator/keypad";
import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { CalculatorButton, KEY_ACCENT } from "./calculator-button";
import { CalculatorDisplay } from "./calculator-display";

export type CalculatorVariant = "page" | "panel";

interface CalculatorClientProps {
  variant?: CalculatorVariant;
}

const EXAMPLE = "(2+3)*4";

export function CalculatorClient({ variant = "page" }: CalculatorClientProps) {
  const compact = variant === "panel";
  const calculator = useRef<HTMLDivElement>(null);
  const [state, setState] = useState(initialKeypad);
  const value = preview(state);
  const { toast } = useToast();

  const press = useCallback((key: string) => {
    setState((current) => pressKey(current, key));
  }, []);

  function edit(expression: string) {
    setState((current) => editExpression(current, expression));
  }

  async function copy() {
    if (value === null) return;
    const result = await copyToClipboard(value);
    toast(
      result.success
        ? { title: "Result copied" }
        : { title: "Copy failed", description: result.error, variant: "destructive" },
    );
  }

  useEffect(() => {
    const root = calculator.current;
    if (!root) return;
    const frame = root.closest(compact ? "[data-term-panel]" : "main");

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { target, key } = event;
      if (!(target instanceof HTMLElement)) return;
      const pageTarget = !compact && target === document.body;
      if (!pageTarget && target !== frame && !root.contains(target)) return;
      if (target.isContentEditable || target.closest("input, textarea, select")) return;
      if (key === "Enter" && target.closest("button, a, summary, [role=button]")) return;
      const shortcut = keypadShortcut(key);
      if (shortcut) {
        press(shortcut);
      } else if (key === "Enter" || key === "=") {
        press("=");
      } else if (key === "Backspace") {
        press("⌫");
      } else if (key === "C" || (!compact && key === "Escape")) {
        press("C");
      } else {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [compact, press]);

  const keyButton = (key: string) => (
    <CalculatorButton key={key} value={key} onPress={press} compact={compact} />
  );

  const keypad = (
    <div ref={calculator} className="w-full max-w-3xl">
      <Card className="overflow-hidden rounded-xl">
        <CalculatorDisplay
          state={state}
          value={value}
          compact={compact}
          onEdit={edit}
          onPress={press}
        />
        <div className={cn("flex items-center gap-2 border-b", compact ? "px-2 py-1" : "p-2")}>
          <div
            role="group"
            aria-label="Angle unit"
            className={cn("flex shrink-0 rounded-lg bg-muted", !compact && "p-1")}
          >
            {(["RAD", "DEG"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={state.angle === mode}
                onClick={() => press(mode)}
                className={cn(
                  "rounded-md px-3 font-medium hover:underline",
                  compact ? "font-mono !text-sm" : "text-base sm:text-lg",
                  state.angle === mode && ["bg-background shadow-sm", KEY_ACCENT],
                )}
              >
                {mode}
              </button>
            ))}
          </div>
          <span
            className={cn(
              "ml-auto min-w-0 break-all text-right",
              compact ? "font-mono text-sm" : "text-base font-semibold sm:text-xl",
            )}
          >
            Ans = {formatFiniteResult(state.answer)}
          </span>
        </div>
        <div className="grid md:grid-cols-[1.2fr_1fr]">
          <div
            className={cn(
              "grid content-start gap-1 border-b p-2 md:border-b-0 md:border-r",
              compact ? "grid-cols-5 md:grid-cols-3" : "grid-cols-3",
            )}
          >
            {SCIENTIFIC_KEYS.map(keyButton)}
          </div>
          <div className="grid grid-cols-4 gap-1 p-2">{NUMERIC_KEYS.map(keyButton)}</div>
        </div>
      </Card>
      <div
        className={cn(
          "flex flex-wrap items-center gap-2 [&_button]:!text-sm",
          compact ? "mt-2" : "mt-6",
        )}
      >
        <Button
          variant={compact ? "ghost" : "outline"}
          className={cn("px-3", compact && "font-mono")}
          onClick={() => edit(EXAMPLE)}
        >
          {compact ? `Try /calc ${EXAMPLE}` : "Example"}
        </Button>
        <Button
          variant="outline"
          aria-label="Copy result"
          className={cn("px-3", compact && "ml-auto")}
          onClick={copy}
          disabled={value === null}
        >
          <Copy aria-hidden="true" />
          {!compact && "Copy"}
        </Button>
        <Button
          variant="outline"
          aria-label="Reset calculator"
          className="px-3"
          onClick={() => setState(initialKeypad)}
        >
          <RotateCcw aria-hidden="true" />
          {!compact && "Reset"}
        </Button>
      </div>
    </div>
  );

  if (compact) return keypad;

  return (
    <div className="container max-w-5xl space-y-8 pb-12 pt-24">
      <div className="space-y-4 text-center sm:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Scientific Calculator
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Type an expression or use the keypad. Press Enter or = to save the answer.
        </p>
        <p className="text-xs text-muted-foreground">
          All processing happens locally in your browser
        </p>
      </div>
      {keypad}
    </div>
  );
}
