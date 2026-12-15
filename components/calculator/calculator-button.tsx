"use client";

import { memo } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const KEY_ACCENT =
  "text-[color:color-mix(in_srgb,hsl(var(--primary))_65%,hsl(var(--foreground)))]";

interface CalculatorButtonProps {
  value: string;
  onPress: (value: string) => void;
  compact: boolean;
}

export const CalculatorButton = memo(function CalculatorButton({
  value,
  onPress,
  compact,
}: CalculatorButtonProps) {
  const operator = ["C", "×", "÷", "⌫", "-", "+"].includes(value);
  return (
    <Button
      type="button"
      variant={value === "=" ? "default" : "outline"}
      onClick={() => onPress(value)}
      aria-label={value === "⌫" ? "Backspace" : undefined}
      className={cn(
        "h-full rounded-[8px] px-1 font-mono text-base font-medium sm:text-lg",
        "focus-visible:ring-inset focus-visible:ring-foreground focus-visible:ring-offset-0",
        compact ? "min-h-touch py-1 sm:text-base" : "min-h-14",
        value === "="
          ? "row-span-2 text-xl font-bold hover:bg-primary hover:underline"
          : [
              "border-foreground/40 text-foreground hover:border-primary",
              "hover:bg-muted hover:text-foreground",
              operator && ["bg-muted/60 font-bold", KEY_ACCENT],
              value === "0" && "col-span-2",
            ],
      )}
    >
      {value}
    </Button>
  );
});
