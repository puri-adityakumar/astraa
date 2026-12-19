"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatFiniteResult, type AngleMode } from "@/lib/calculator/calculator-utils";
import {
  editExpression,
  getScientificKeys,
  initialKeypad,
  keypadShortcut,
  MEMORY_KEYS,
  NUMERIC_KEYS,
  pressKey,
  preview,
} from "@/lib/calculator/keypad";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { CalculatorButton, KEY_ACCENT } from "./calculator-button";
import { CalculatorDisplay } from "./calculator-display";
import styles from "./calculator-client.module.css";

export type CalculatorVariant = "page" | "panel";
type CalculatorMode = "normal" | "scientific";

interface CalculatorClientProps {
  variant?: CalculatorVariant;
}

const ANGLE_MODES: readonly AngleMode[] = ["RAD", "DEG", "GRAD"];
const CALCULATOR_MODES: readonly { value: CalculatorMode; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "scientific", label: "Scientific" },
];

export function CalculatorClient({ variant = "page" }: CalculatorClientProps) {
  const compact = variant === "panel";
  const calculator = useRef<HTMLDivElement>(null);
  const [state, setState] = useState(initialKeypad);
  const [calcMode, setCalcMode] = useState<CalculatorMode>("normal");
  const scientific = calcMode === "scientific";
  const value = preview(state);
  const clearKey = state.expression || state.phase === "error" ? "C" : "AC";

  const scientificKeys = useMemo(
    () => getScientificKeys({ second: state.second, hyp: state.hyp }),
    [state.second, state.hyp],
  );

  const press = useCallback((key: string) => {
    setState((current) => pressKey(current, key));
  }, []);

  function edit(expression: string) {
    setState((current) => editExpression(current, expression));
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
      } else if (key === "c" || key === "C" || (!compact && key === "Escape")) {
        setState((current) =>
          pressKey(current, current.expression || current.phase === "error" ? "C" : "AC"),
        );
      } else {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [compact, press]);

  const memoryValue = state.memory !== null ? formatFiniteResult(state.memory) : null;
  const answerValue = formatFiniteResult(state.answer);

  const display = (
    <>
      <CalculatorDisplay
        state={state}
        value={value}
        compact={compact}
        scientific={scientific}
        onEdit={edit}
        onPress={press}
      />
      <div
        className={cn(
          "flex flex-wrap items-center gap-2 border-b",
          compact ? "py-1.5" : "px-2 py-1.5",
        )}
      >
        <div
          role="group"
          aria-label="Calculator mode"
          className={cn("flex shrink-0", compact ? "gap-1" : "rounded-lg bg-muted p-1")}
        >
          {CALCULATOR_MODES.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={calcMode === item.value}
              onClick={() => setCalcMode(item.value)}
              className={cn(
                "rounded-md px-3 py-1 font-semibold transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                compact ? "font-mono !text-sm" : "text-sm",
                calcMode === item.value
                  ? [compact ? "bg-muted" : "bg-background shadow-sm", KEY_ACCENT]
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {scientific && (
          <div className="order-3 flex w-full shrink-0 items-center gap-1.5 md:order-2 md:w-auto">
            <div
              role="group"
              aria-label="Angle unit"
              className={cn("flex shrink-0", compact ? "gap-1" : "rounded-lg bg-muted p-1")}
            >
              {ANGLE_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={state.angle === mode}
                  onClick={() => press(mode)}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-semibold hover:underline md:px-3",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                    compact ? "font-mono !text-sm" : "text-sm",
                    state.angle === mode
                      ? [compact ? "bg-muted" : "bg-background shadow-sm", KEY_ACCENT]
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={state.notation === "SCI"}
              title="Toggle scientific notation"
              onClick={() => press("F-E")}
              className={cn(
                "rounded-lg px-3 py-1 font-mono text-sm font-semibold transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                state.notation === "SCI"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-foreground hover:bg-muted/80 hover:underline",
              )}
            >
              F-E
            </button>
          </div>
        )}

        <div className="order-2 ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5 md:order-3">
          {memoryValue !== null && (
            <button
              type="button"
              onClick={() => press("MR")}
              aria-label={`Recall memory ${memoryValue}`}
              title="Recall stored memory"
              className={cn(
                "min-w-0 break-all rounded-lg bg-primary/10 px-3 py-1 font-mono text-primary",
                "transition-colors hover:bg-primary/20",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                compact ? "text-xs" : "text-xs font-semibold sm:text-sm",
              )}
            >
              M = {memoryValue}
            </button>
          )}
          <button
            type="button"
            onClick={() => press("Ans")}
            aria-label={`Insert last answer ${answerValue ?? 0}`}
            title="Insert last answer"
            className={cn(
              "min-w-0 break-all rounded-lg px-3 py-1 text-right font-mono transition-colors",
              "hover:bg-muted focus-visible:outline focus-visible:outline-2",
              "focus-visible:outline-primary",
              compact
                ? "text-sm text-muted-foreground"
                : "text-sm font-semibold text-foreground",
            )}
          >
            Ans = {answerValue}
          </button>
        </div>
      </div>

      {scientific && (
        <div
          role="group"
          aria-label="Memory controls"
          className={cn(
            "grid grid-cols-5 gap-1 border-b",
            compact ? "py-1" : "px-2 py-1",
          )}
        >
          {MEMORY_KEYS.map((item) => {
            const disabled = (item.key === "MC" || item.key === "MR") && state.memory === null;
            return (
              <button
                key={item.key}
                type="button"
                disabled={disabled}
                aria-label={item.ariaLabel}
                title={item.title}
                onClick={() => press(item.key)}
                className={cn(
                  "min-h-touch rounded-md px-2 font-mono text-xs font-semibold transition-colors",
                  "sm:text-sm",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                  disabled
                    ? "cursor-not-allowed text-muted-foreground/40"
                    : "text-foreground hover:bg-muted hover:text-primary",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </>
  );

  const keypad = (
    <div
      ref={calculator}
      className={cn("w-full", !compact && ["mt-5", styles.calculator])}
    >
      <Card
        className={
          compact
            ? "rounded-none border-0 bg-transparent shadow-none"
            : cn("overflow-hidden rounded-xl", scientific && styles.cardScientific)
        }
      >
        {compact ? display : <div>{display}</div>}
        <div
          className={cn(
            "grid",
            scientific
              ? compact
                ? "gap-3 pt-2 md:grid-cols-[5fr_4fr]"
                : styles.keypadsScientific
              : "grid-cols-1",
          )}
        >
          {scientific && (
            <div
              className={cn(
                "grid grid-cols-5 content-start gap-1",
                !compact && ["p-2", styles.scientific],
              )}
            >
              {scientificKeys.map((spec) => (
                <CalculatorButton
                  key={spec.id}
                  value={spec.key}
                  label={spec.label}
                  ariaLabel={spec.ariaLabel}
                  title={spec.title}
                  active={spec.active}
                  shifted={spec.shifted}
                  isMode={spec.isMode}
                  isScientific
                  onPress={press}
                  compact={compact}
                />
              ))}
            </div>
          )}
          <div className={cn("grid grid-cols-4 gap-1", !compact && ["p-2", styles.numeric])}>
            {NUMERIC_KEYS.map((key) => {
              if (key === "C") {
                return (
                  <CalculatorButton
                    key="clear"
                    value={clearKey}
                    label={clearKey}
                    ariaLabel={clearKey === "C" ? "Clear entry" : "All clear and reset"}
                    title={clearKey === "C" ? "Clear entry" : "Reset calculator"}
                    onPress={press}
                    compact={compact}
                  />
                );
              }
              return (
                <CalculatorButton
                  key={key}
                  value={key}
                  onPress={press}
                  compact={compact}
                />
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );

  if (compact) return keypad;

  return (
    <div
      className={cn(
        "mx-auto w-full pb-8 pt-20 sm:pt-20 lg:pt-16",
        scientific ? "max-w-4xl" : "max-w-lg",
        styles.page,
      )}
    >
      <div className={cn("grid gap-1.5 text-center sm:text-left", styles.intro)}>
        <h1
          className={cn(
            "text-3xl font-bold tracking-tight text-foreground sm:text-4xl",
            "max-[359px]:text-[1.625rem]",
          )}
        >
          Calculator
        </h1>
        <p className="text-base text-muted-foreground">
          Switch between Normal and Scientific mode, or type an expression directly.
        </p>
      </div>
      {keypad}
    </div>
  );
}
