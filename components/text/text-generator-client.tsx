"use client";

import { useId, useState, type FormEvent } from "react";
import { ChevronDown, Copy, RefreshCw } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { LOREM_LIMITS, generateLorem, resolveLoremCount, type LoremUnit } from "@/lib/text/lorem";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

const UNIT_OPTIONS: { value: LoremUnit; label: string }[] = [
  { value: "words", label: "Words" },
  { value: "sentences", label: "Sentences" },
  { value: "paragraphs", label: "Paragraphs" },
];

interface TextGeneratorClientProps {
  variant?: "page" | "panel";
}

export function TextGeneratorClient({ variant = "page" }: TextGeneratorClientProps) {
  const { toast } = useToast();
  const id = useId();
  const [unit, setUnit] = useState<LoremUnit>("words");
  const [countDraft, setCountDraft] = useState("50");
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [result, setResult] = useState<{
    text: string;
    total: string;
    announcement: string;
  } | null>(null);
  const [adjustment, setAdjustment] = useState("");
  const panel = variant === "panel";
  const { min, max } = LOREM_LIMITS[unit];

  function handleUnitChange(next: LoremUnit) {
    setUnit(next);
    setAdjustment("");
  }

  function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { count, adjusted } = resolveLoremCount(countDraft, unit);
    const total = `${count} ${count === 1 ? unit.slice(0, -1) : unit}`;
    const notice = adjusted ? `Count adjusted to ${count}.` : "";
    setResult({
      text: generateLorem({ count, unit, startWithLorem }),
      total,
      announcement: notice ? `${notice} Generated ${total}.` : `Generated ${total}.`,
    });
    setCountDraft(String(count));
    setAdjustment(notice);
  }

  async function handleCopyToClipboard() {
    if (!result) return;
    const copied = await copyToClipboard(result.text);
    if (copied.success) {
      toast({ title: "Copied!", description: "Lorem ipsum copied to clipboard" });
    } else {
      toast({ title: "Copy failed", description: copied.error, variant: "destructive" });
    }
  }

  const fieldLabel = cn("text-sm", panel ? "font-normal text-term-muted" : "font-semibold");
  const countField = (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={`${id}-count`} className={fieldLabel}>Count</Label>
      <Input
        id={`${id}-count`}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        aria-describedby={`${id}-count-hint`}
        value={countDraft}
        onChange={(event) => {
          setCountDraft(event.target.value);
          setAdjustment("");
        }}
        className={cn(
          "h-11 min-w-0 text-base tabular-nums sm:text-sm",
          panel && "px-2 text-term-fg border-[var(--term-rim)]",
        )}
      />
    </div>
  );

  const range = (
    <p
      id={`${id}-count-hint`}
      className={cn("text-xs", panel ? "text-term-muted" : "text-muted-foreground")}
    >
      {min}–{max} {unit}
      {adjustment && (
        <span className={cn("ml-2 font-medium", panel ? "text-term-fg" : "text-foreground")}>
          {adjustment}
        </span>
      )}
    </p>
  );

  const opening = (
    <div className="flex items-center gap-2.5">
      <Switch
        id={`${id}-start`}
        checked={startWithLorem}
        onCheckedChange={setStartWithLorem}
        className="relative before:absolute before:-inset-y-3 before:inset-x-0"
      />
      <Label
        htmlFor={`${id}-start`}
        className={cn(
          "flex min-h-touch cursor-pointer items-center font-normal",
          panel ? "text-xs text-term-muted" : "text-sm text-foreground",
        )}
      >
        Start with &ldquo;Lorem ipsum dolor sit amet&rdquo;
      </Label>
    </div>
  );

  return (
    <div className={panel
      ? "w-full min-w-0 font-mono text-term-fg"
      : "container max-w-2xl space-y-6 px-4 pb-8 pt-24 sm:px-6"}
    >
      {!panel && (
        <header className="space-y-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Lorem Ipsum Generator
          </h1>
          <p className="text-pretty text-base text-muted-foreground sm:text-lg">
            Generate classic lorem ipsum placeholder text in words, sentences, or paragraphs.
          </p>
          <p className="text-xs text-muted-foreground">
            All processing happens locally in your browser
          </p>
        </header>
      )}

      <div className={cn(!panel && "overflow-hidden rounded-xl border border-border bg-card")}>
        <form
          aria-label="Generate placeholder text"
          noValidate
          onSubmit={handleGenerate}
          className={panel ? "space-y-2" : "space-y-4 p-4 sm:p-6"}
        >
          {panel ? (
            <>
              <div
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_minmax(7rem,1.65fr)_auto] items-end gap-2",
                  "sm:grid-cols-[7rem_10rem_auto] sm:gap-3",
                )}
              >
                {countField}
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor={`${id}-unit`} className={fieldLabel}>Unit</Label>
                  <div className="relative">
                    <select
                      id={`${id}-unit`}
                      value={unit}
                      onChange={(event) => handleUnitChange(event.target.value as LoremUnit)}
                      className={cn(
                        "h-11 w-full appearance-none rounded-md border border-[var(--term-rim)]",
                        "bg-term-surface pl-2 pr-6 text-xs text-term-fg sm:px-3",
                      )}
                    >
                      {UNIT_OPTIONS.map(({ value, label }) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className={
                        "pointer-events-none absolute right-2 top-3.5 size-4 text-term-muted"
                      }
                    />
                  </div>
                </div>
                <Button type="submit" className="h-11 px-2.5 text-xs sm:justify-self-start sm:px-4">
                  Generate
                </Button>
              </div>
              {range}
              {opening}
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-foreground">Generate placeholder text</h2>
              <fieldset className="min-w-0">
                <legend className={cn("mb-2", fieldLabel)}>Unit</legend>
                <div
                  className="flex flex-wrap gap-1 rounded-lg bg-muted p-1 xs:grid xs:grid-cols-3"
                >
                  {UNIT_OPTIONS.map(({ value, label }) => (
                    <label key={value} className="flex-1 cursor-pointer">
                      <input
                        className="peer sr-only"
                        type="radio"
                        name={`${id}-unit`}
                        value={value}
                        checked={unit === value}
                        onChange={() => handleUnitChange(value)}
                      />
                      <span
                        className={cn(
                          "flex min-h-touch items-center justify-center rounded-md border",
                          "border-transparent px-1 text-xs font-medium text-muted-foreground",
                          "hover:text-foreground peer-checked:border-border",
                          "peer-checked:bg-background peer-checked:text-foreground",
                          "peer-focus-visible:outline peer-focus-visible:outline-2",
                          "peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                          "sm:text-sm",
                        )}
                      >
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid items-start gap-x-6 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <div className="space-y-1.5">
                  {countField}
                  {range}
                </div>
                <div className="sm:pt-7">{opening}</div>
              </div>
              <Button type="submit" size="lg" className="w-full sm:w-auto">
                <RefreshCw aria-hidden="true" />
                Generate
              </Button>
            </>
          )}
        </form>

        <section
          aria-labelledby={`${id}-result`}
          className={cn(
            "border-t",
            panel
              ? "mt-1 border-term-surface2 pt-1"
              : "border-border px-4 pb-4 pt-2 sm:px-6 sm:pb-6",
          )}
        >
          <div className="mb-2 flex min-h-touch items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
              <h2
                id={`${id}-result`}
                className={panel
                  ? "text-sm font-medium"
                  : "text-base font-semibold text-foreground"}
              >
                Generated text
              </h2>
              <span className={cn("text-xs", panel ? "text-term-muted" : "text-muted-foreground")}>
                {result?.total}
              </span>
            </div>
            <Button
              type="button"
              variant={panel ? "ghost" : "outline"}
              className={cn("h-11 px-3", panel && "text-xs text-term-muted hover:text-term-fg")}
              onClick={handleCopyToClipboard}
              disabled={!result}
            >
              <Copy aria-hidden="true" />
              Copy
            </Button>
          </div>
          <Textarea
            aria-label="Generated lorem ipsum text"
            placeholder={panel
              ? "Text appears here after Generate."
              : "Press Generate to create lorem ipsum placeholder text."}
            className={cn(
              "w-full resize-y text-base leading-relaxed",
              panel
                ? "min-h-28 border-[var(--term-rim)] bg-term-surface p-3 sm:text-sm"
                : "min-h-44 bg-background p-3 sm:min-h-48 sm:p-4",
            )}
            value={result?.text ?? ""}
            readOnly
          />
        </section>
      </div>

      <p role="status" className="sr-only">
        {result?.announcement}
      </p>

      {panel && (
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-term-muted">
          <span><kbd>Enter</kbd> from Count to generate</span>
          <span>Try <code>/text 5 words</code> or <code>/lorem 2 paragraphs</code></span>
        </p>
      )}
    </div>
  );
}
