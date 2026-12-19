"use client";

import { memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const KEY_ACCENT =
  "text-[color:color-mix(in_srgb,hsl(var(--primary))_65%,hsl(var(--foreground)))]";

interface CalculatorButtonProps {
  value: string;
  label?: string | undefined;
  onPress: (value: string) => void;
  compact: boolean;
  ariaLabel?: string | undefined;
  title?: string | undefined;
  active?: boolean | undefined;
  shifted?: boolean | undefined;
  isMode?: boolean | undefined;
  isScientific?: boolean | undefined;
  disabled?: boolean | undefined;
}

const OPERATOR_KEYS = new Set(["C", "AC", "%", "×", "÷", "⌫", "-", "+"]);

function formatKeyLabel(text: string): ReactNode {
  switch (text) {
    case "sin⁻¹":
      return <>sin<sup>-1</sup></>;
    case "cos⁻¹":
      return <>cos<sup>-1</sup></>;
    case "tan⁻¹":
      return <>tan<sup>-1</sup></>;
    case "sinh⁻¹":
      return <>sinh<sup>-1</sup></>;
    case "cosh⁻¹":
      return <>cosh<sup>-1</sup></>;
    case "tanh⁻¹":
      return <>tanh<sup>-1</sup></>;
    case "x²":
      return <>x<sup>2</sup></>;
    case "x³":
      return <>x<sup>3</sup></>;
    case "xʸ":
      return <>x<sup>y</sup></>;
    case "ʸ√x":
      return <><sup>y</sup>√x</>;
    case "∛x":
      return <><sup>3</sup>√x</>;
    case "eˣ":
      return <>e<sup>x</sup></>;
    case "10ˣ":
      return <>10<sup>x</sup></>;
    case "2ˣ":
      return <>2<sup>x</sup></>;
    case "log₂":
      return <>log<sub>2</sub></>;
    case "logᵧx":
      return <>log<sub>y</sub>x</>;
    default:
      return text;
  }
}

export const CalculatorButton = memo(function CalculatorButton({
  value,
  label,
  onPress,
  compact,
  ariaLabel,
  title,
  active = false,
  shifted = false,
  isMode = false,
  isScientific = false,
  disabled = false,
}: CalculatorButtonProps) {
  const displayLabel = label ?? value;
  const isEquals = value === "=";
  const isOperator = OPERATOR_KEYS.has(value);
  const resolvedAriaLabel =
    ariaLabel ??
    (value === "⌫"
      ? "Backspace"
      : value === "±"
        ? "Toggle sign"
        : value === "%"
          ? "Percent"
          : undefined);

  return (
    <Button
      type="button"
      variant={isEquals || active ? "default" : "outline"}
      disabled={disabled}
      onClick={() => onPress(value)}
      aria-label={resolvedAriaLabel}
      aria-pressed={isMode ? active : undefined}
      title={title}
      className={cn(
        "h-full gap-0 whitespace-nowrap px-1 font-mono font-normal",
        "[&_sub]:text-[0.7em] [&_sup]:text-[0.7em]",
        isScientific
          ? compact
            ? "text-xs sm:text-sm"
            : "text-xs xs:text-sm sm:text-[0.9375rem]"
          : "text-base sm:text-lg",
        compact
          ? "min-h-touch rounded-md py-1 focus-visible:ring-0"
          : [
              "min-h-12 rounded-[8px]",
              "focus-visible:ring-inset focus-visible:ring-foreground focus-visible:ring-offset-0",
            ],
        isEquals
          ? "text-xl font-bold hover:bg-primary hover:underline"
          : active
            ? "border-primary bg-primary font-bold text-primary-foreground hover:bg-primary/90"
            : [
                "text-foreground hover:border-primary hover:text-foreground",
                compact
                  ? "border-border hover:bg-[var(--term-low,hsl(var(--muted)))]"
                  : "border-foreground/35 hover:bg-muted",
                isOperator && [
                  compact ? "bg-[var(--term-low,hsl(var(--muted)))]" : "bg-muted/60",
                  "font-bold",
                  KEY_ACCENT,
                ],
                isMode && [
                  compact ? "bg-[var(--term-low,hsl(var(--muted)))]" : "bg-muted/50",
                  "font-semibold",
                ],
                shifted && [
                  "border-primary/45 bg-primary/10 font-semibold",
                  KEY_ACCENT,
                ],
              ],
      )}
    >
      <span>{formatKeyLabel(displayLabel)}</span>
    </Button>
  );
});
