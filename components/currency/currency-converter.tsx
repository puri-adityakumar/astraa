"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, Copy } from "lucide-react";

import { getCryptoPrice, getExchangeRate } from "@/lib/api";
import { convertAmount, isUsableRate, parseConversionAmount } from "@/lib/currency/conversion";
import { cryptocurrencies } from "@/lib/crypto-data";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { CryptoSelect } from "./crypto-select";
import { CurrencySelect } from "./currency-select";

import type { ConversionMode } from "@/lib/currency/conversion";
import type { CryptoId } from "@/lib/crypto-data";
import type { CurrencyCode } from "@/lib/currency-data";

type ConversionRequest = {
  amount: string;
  to: CurrencyCode;
} & ({ mode: "fiat"; from: CurrencyCode } | { mode: "crypto"; from: CryptoId });

type Completion = {
  request: ConversionRequest;
} & (
  | { status: "ready"; value: string; rate: number }
  | { status: "unavailable" | "overflow" }
);

const MODES = [
  { id: "fiat", label: "Fiat Currency" },
  { id: "crypto", label: "Cryptocurrency" },
] as const;

function initialRequest(mode: ConversionMode, amount: string): ConversionRequest {
  return mode === "fiat"
    ? { mode, amount, from: "USD", to: "EUR" }
    : { mode, amount, from: "bitcoin", to: "USD" };
}

export function CurrencyConverterClient({ variant = "page" }: { variant?: "page" | "panel" }) {
  const [request, setRequest] = useState(() => initialRequest("fiat", "1"));
  const [completion, setCompletion] = useState<Completion | null>(null);
  const { toast } = useToast();
  const id = useId();
  const amountInput = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLOutputElement>(null);
  const compact = variant === "panel";
  const { mode, amount, from, to } = request;
  const sourceCode = mode === "fiat"
    ? from
    : cryptocurrencies.find((coin) => coin.id === from)?.symbol;
  const quantity = parseConversionAmount(amount);
  const current = completion?.request === request ? completion : null;
  const result = current?.status === "ready" ? current : null;
  const rateError = current?.status === "unavailable";
  const message =
    amount === "" ? "Enter an amount to convert."
      : quantity === null ? "Enter a finite amount."
      : rateError ? "Rate unavailable for this pair."
      : current?.status === "overflow" ? "This amount is too large to convert."
      : "Fetching rate…";

  useEffect(() => {
    if (quantity === null) return undefined;

    let retired = false;
    const { mode, from, to } = request;
    const timer = window.setTimeout(async () => {
      try {
        const rate = await (mode === "fiat" ? getExchangeRate(from, to) : getCryptoPrice(from, to));
        if (retired) return;
        if (!isUsableRate(rate)) {
          setCompletion({ request, status: "unavailable" });
          return;
        }
        const value = convertAmount(quantity, rate, mode);
        setCompletion(value === null
          ? { request, status: "overflow" }
          : { request, status: "ready", value, rate });
      } catch {
        if (!retired) setCompletion({ request, status: "unavailable" });
      }
    }, 500);

    return () => {
      retired = true;
      window.clearTimeout(timer);
    };
  }, [quantity, request]);

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.value);
      toast({ title: "Result copied" });
    } catch {
      toast({ title: "Could not copy the result", variant: "destructive" });
    }
  }

  const labelClass = compact ? "text-xs text-term-muted" : "text-sm";

  return (
    <div className={cn(compact ? "w-full font-mono" : "container max-w-2xl space-y-6 pt-28 pb-8")}>
      {!compact && (
        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Currency Converter</h1>
          <p className="text-muted-foreground">
            Compare currencies or price cryptocurrency in the currency you know.
          </p>
        </header>
      )}
      <Card className={cn(
        compact
          ? "space-y-3 border-0 bg-transparent text-term-fg shadow-none"
          : "space-y-5 border-border/70 bg-card p-4 sm:p-6",
      )}>
        {compact && (
          <p className="text-xs text-term-muted">
            Quick fiat answer: <code className="text-term-accent">/fx 100 usd to eur</code>
            {" · "}<code className="text-term-fg">/help fx</code>
          </p>
        )}
        <div
          role="group"
          aria-label="Conversion mode"
          className={cn(
            "grid grid-cols-2 gap-1 rounded-lg p-1",
            compact ? "w-full border border-term-surface2 sm:w-fit" : "bg-muted",
          )}
        >
          {MODES.map(({ id: nextMode, label }) => (
            <Button
              key={nextMode}
              type="button"
              variant="ghost"
              aria-pressed={mode === nextMode}
              onClick={() => setRequest((prev) =>
                prev.mode === nextMode ? prev : initialRequest(nextMode, prev.amount))}
              className={cn(
                "h-11 min-w-0 px-2 text-xs sm:px-4 sm:text-sm",
                compact
                  ? "text-term-muted hover:bg-term-surface2 hover:text-term-fg"
                    + " aria-pressed:bg-term-surface2 aria-pressed:text-term-accent"
                  : "text-muted-foreground aria-pressed:bg-background aria-pressed:text-primary"
                    + " aria-pressed:shadow-sm",
              )}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className={cn("space-y-1.5", compact && "sm:max-w-xs")}>
          <Label htmlFor={`${id}-amount`} className={labelClass}>Amount</Label>
          <div className="flex gap-2">
            <Input
              ref={amountInput}
              id={`${id}-amount`}
              type="number"
              step="any"
              value={amount}
              onChange={(event) => {
                const value = event.target.value;
                setRequest((prev) => prev.amount === value ? prev : { ...prev, amount: value });
              }}
              aria-invalid={amount !== "" && quantity === null}
              placeholder="0"
              className={cn(
                "h-11 min-w-0 font-mono text-base tabular-nums",
                compact
                  ? "border-term-surface2 bg-term-surface text-term-fg"
                  : "sm:h-12 sm:text-xl",
              )}
            />
            <Button
              type="button"
              variant="outline"
              disabled={amount === ""}
              onClick={() => {
                amountInput.current?.focus();
                setRequest((prev) => ({ ...prev, amount: "" }));
              }}
              className={cn(
                "h-auto min-h-touch",
                compact && "border-term-surface2 bg-term-surface text-term-fg",
              )}
            >
              Clear
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={`${id}-from`} className={labelClass}>From</Label>
            {mode === "fiat" ? (
              <CurrencySelect
                id={`${id}-from`}
                value={from}
                compact={compact}
                onValueChange={(value) => setRequest((prev) =>
                  prev.mode !== "fiat" || prev.from === value ? prev : { ...prev, from: value })}
              />
            ) : (
              <CryptoSelect
                id={`${id}-from`}
                value={from}
                compact={compact}
                onValueChange={(value) => setRequest((prev) =>
                  prev.mode !== "crypto" || prev.from === value ? prev : { ...prev, from: value })}
              />
            )}
          </div>
          {mode === "fiat" ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Swap currencies"
              onClick={() => setRequest((prev) =>
                prev.mode !== "fiat" || prev.from === prev.to
                  ? prev : { ...prev, from: prev.to, to: prev.from })}
              className={cn(
                "h-11 w-11",
                compact
                  ? "border-term-surface2 bg-term-surface text-term-accent"
                  : "border-primary/25 text-primary",
              )}
            >
              <ArrowLeftRight aria-hidden="true" className="size-4" />
            </Button>
          ) : (
            <div aria-hidden="true" className="grid size-11 place-items-center opacity-60">
              <ArrowRight className="size-4" />
            </div>
          )}
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={`${id}-to`} className={labelClass}>To</Label>
            <CurrencySelect
              id={`${id}-to`}
              value={to}
              compact={compact}
              onValueChange={(value) => setRequest((prev) =>
                prev.to === value ? prev : { ...prev, to: value })}
            />
          </div>
        </div>
        <div className={cn(
          "space-y-1.5",
          compact
            ? "border-t border-term-surface2 pt-2"
            : "rounded-lg border border-primary/20 border-l-2 border-l-primary"
              + " bg-primary/5 p-3 sm:p-4",
        )}>
          <div className="flex min-h-11 items-center justify-between gap-2">
            <div className="min-w-0">
              <p className={cn(labelClass, !compact && "text-muted-foreground")}>
                {compact ? "Result" : "Converted amount"}
              </p>
              <output
                ref={output}
                htmlFor={`${id}-amount ${id}-from ${id}-to`}
                aria-live="polite"
                aria-atomic="true"
                tabIndex={-1}
                className={cn(
                  "block break-words tabular-nums",
                  result
                    ? compact ? "text-lg text-term-accent" : "font-mono text-2xl sm:text-3xl"
                    : compact && !rateError ? "text-sm text-term-muted" : "text-sm",
                )}
              >
                {result ? (
                  <>{result.value} <span className={compact ? undefined : "text-base"}>{to}</span></>
                ) : message}
              </output>
            </div>
            {result && (
              <Button
                type="button"
                variant="outline"
                onClick={copyResult}
                aria-label="Copy result"
                className={cn(
                  "h-11 shrink-0 gap-2 px-3",
                  compact && "border-term-surface2 bg-term-surface text-term-fg",
                )}
              >
                <Copy aria-hidden="true" className="size-4" /> Copy
              </Button>
            )}
            {rateError && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  output.current?.focus();
                  setRequest((prev) => ({ ...prev }));
                }}
                className="h-11 shrink-0"
              >
                Retry
              </Button>
            )}
          </div>
          {result && (
            <p className={cn(
              "break-words text-xs",
              compact ? "text-term-muted" : "text-muted-foreground",
            )}>
              Rate used: 1 {sourceCode} = {result.rate} {to}
            </p>
          )}
        </div>
        <p className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}>
          {mode === "fiat"
            ? "Rates from the fawazahmed0 Currency API, with ExchangeRate-API as backup."
            : "Crypto-to-fiat prices from CoinGecko via Astraa."}
          {" Rates may be cached. Your amount is calculated in this browser."}
        </p>
      </Card>
    </div>
  );
}
