"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowDownUp, Copy, RotateCcw } from "lucide-react";

import { getUserFriendlyError, logError } from "@/lib/error-handler";
import { evaluateUnitConversion, UNIT_RANGE_ERROR } from "@/lib/unit-conversions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import type { UnitConverterVariant } from "@/components/units/unit-converter";
import type { Unit, UnitCategory } from "@/lib/unit-conversions";

interface UnitConverterFormProps {
  category: UnitCategory;
  from: Unit;
  to: Unit;
  onUnitsChange: (from: Unit, to: Unit) => void;
  variant: UnitConverterVariant;
  categories: ReactNode;
}

function formatResult(value: number): string {
  const absolute = Math.abs(value);
  return absolute >= 1e12 || (absolute > 0 && absolute < 1e-6)
    ? value.toExponential()
    : value.toLocaleString(undefined, { maximumFractionDigits: 6 });
}

export function UnitConverterForm({
  category,
  from,
  to,
  onUnitsChange,
  variant,
  categories,
}: UnitConverterFormProps) {
  const id = useId();
  const amount = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState({ text: "1", bad: false });
  const { toast } = useToast();
  const compact = variant === "panel";
  const result = evaluateUnitConversion(input.text, from, to, category.name);
  const value = !input.bad && result.type === "result" ? result.value : null;
  const error = input.bad || result.type === "invalid"
    ? "Enter a finite number."
    : result.type === "range" ? UNIT_RANGE_ERROR : null;
  const invalid = input.bad || result.type === "invalid" || !Number.isFinite(Number(input.text));
  const control = compact
    ? "border-term-surface2 bg-term-surface text-term-fg [@media(max-height:440px)]:scroll-mt-16"
    : "";
  const action = cn(
    "h-11",
    compact && "px-2.5 text-xs text-term-muted hover:bg-term-surface hover:text-term-fg",
  );

  function swapUnits() {
    onUnitsChange(to, from);
    if (value !== null) setInput({ text: String(value), bad: false });
  }

  function reset() {
    const [first, second] = category.units;
    if (first && second) onUnitsChange(first, second);
    setInput({ text: "1", bad: false });
    amount.current?.focus();
  }

  async function copyResult() {
    if (value === null) return;
    try {
      await navigator.clipboard.writeText(String(value));
      toast({ title: "Result copied" });
    } catch (error) {
      const details = getUserFriendlyError(error);
      toast({
        title: "Could not copy the result",
        description: details.message,
        variant: "destructive",
      });
      logError(error, { context: "units/copy-result" });
    }
  }

  function unitSelect(direction: "From" | "To") {
    const isSource = direction === "From";
    return (
      <Select
        value={(isSource ? from : to).symbol}
        onValueChange={(symbol) => {
          const unit = category.units.find((option) => option.symbol === symbol);
          if (unit) onUnitsChange(isSource ? unit : from, isSource ? to : unit);
        }}
      >
        <SelectTrigger
          id={`${id}-${direction}`}
          aria-label={`${direction} unit`}
          className={cn("h-11 min-w-0 gap-2 text-left [&>svg]:shrink-0", control)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          className="max-h-[min(24rem,var(--radix-select-content-available-height))]"
        >
          {category.units.map((unit) => (
            <SelectItem key={unit.symbol} value={unit.symbol} className="min-h-touch">
              {unit.name} ({unit.symbol})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  const amountInput = (
    <Input
      ref={amount}
      id={`${id}-amount`}
      type="number"
      step="any"
      value={input.text}
      onInput={(event) => {
        setInput({ text: event.currentTarget.value, bad: event.currentTarget.validity.badInput });
      }}
      aria-invalid={invalid}
      aria-describedby={error ? `${id}-result` : undefined}
      placeholder="Enter value"
      className={cn("h-11 min-w-0 font-mono text-base tabular-nums", control)}
    />
  );
  const readout = (
    <output
      id={`${id}-result`}
      aria-label="Converted amount"
      aria-live="polite"
      aria-atomic="true"
      htmlFor={`${id}-amount ${id}-From ${id}-To`}
      className={cn(
        "block min-w-0 break-words",
        compact && "text-right",
        value !== null
          ? cn("font-mono tabular-nums", compact ? "text-lg text-term-accent" : "text-lg sm:text-xl")
          : cn(
            "text-sm",
            compact ? error ? "text-term-red" : "text-term-muted"
              : error ? "text-destructive-foreground" : "text-muted-foreground",
          ),
      )}
    >
      {value === null ? error ?? "Enter an amount" : (
        <>{formatResult(value)}{" "}<span className="whitespace-nowrap text-sm">{to.symbol}</span></>
      )}
    </output>
  );
  const swap = (
    <Button
      type="button"
      variant={compact ? "ghost" : "outline"}
      onClick={swapUnits}
      disabled={from.symbol === to.symbol}
      aria-label="Swap units"
      className={cn(action, !compact && "border-border text-primary")}
    >
      <ArrowDownUp aria-hidden="true" className="size-4" />
      {compact ? "Swap" : "Swap units"}
    </Button>
  );
  const copyAndReset = (
    <>
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        onClick={copyResult}
        disabled={value === null}
        aria-label="Copy result"
        className={action}
      >
        <Copy aria-hidden="true" className="size-4" />
        Copy
      </Button>
      <Button type="button" variant="ghost" onClick={reset} className={action}>
        <RotateCcw aria-hidden="true" className="size-4" />
        Reset
      </Button>
    </>
  );

  if (compact) {
    const field = "grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 xs:block";
    const label = "text-xs text-term-muted xs:mb-1.5 xs:block";
    return (
      <div className="group/units space-y-2">
        <div className={cn(
          "flex min-h-14 items-center justify-between gap-3 rounded-md bg-term-surface px-3 py-2",
          "[@media(max-height:440px)]:sticky [@media(max-height:440px)]:top-0"
            + " [@media(max-height:440px)]:z-10",
          "group-has-[[data-units-categories=open]]/units:static"
            + " group-has-[[data-units-categories]:focus-within]/units:static",
        )}>
          <span className="text-xs text-term-muted">Result</span>
          {readout}
        </div>
        {categories}
        <div className="grid gap-2 pt-1 xs:grid-cols-[minmax(0,1fr)_repeat(2,minmax(0,1.4fr))]">
          <div className={field}>
            <Label htmlFor={`${id}-amount`} className={label}>Amount</Label>
            {amountInput}
          </div>
          <div className={field}>
            <Label htmlFor={`${id}-From`} className={label}>From</Label>
            {unitSelect("From")}
          </div>
          <div className={field}>
            <Label htmlFor={`${id}-To`} className={label}>To</Label>
            {unitSelect("To")}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 border-t
          border-term-surface2">
          <div className="flex flex-wrap gap-1">
            {swap}
            {copyAndReset}
          </div>
          <p className="py-1 text-xs text-term-muted">
            Try <code className="text-term-accent">/units 10 km to mi</code>
            {" · "}<code>/help units</code>
          </p>
        </div>
      </div>
    );
  }

  const row = "grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,40%)] sm:gap-3";
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-amount`}>From</Label>
        <div className={row}>
          {amountInput}
          {unitSelect("From")}
        </div>
      </div>
      <div className="flex items-center gap-3 before:h-px before:flex-1 before:bg-border
        after:h-px after:flex-1 after:bg-border">
        {swap}
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-To`}>To</Label>
        <div className={row}>
          <div className={cn(
            "flex min-h-11 min-w-0 items-center rounded-md border px-3 py-2",
            error ? "border-destructive bg-destructive" : "border-primary/20 bg-primary/5",
          )}>
            {readout}
          </div>
          {unitSelect("To")}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        {copyAndReset}
      </div>
    </div>
  );
}
