"use client";

import { useState, useSyncExternalStore, type ReactElement } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { convertEpoch, epochEntries, localTimeZone, type EpochUnit } from "@/lib/epoch/convert";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/regex-tester/copy-button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const FORMATS = [["unix", "Unix time"], ["iso", "ISO 8601"]] as const;
const UNITS = [["auto", "Auto"], ["s", "Seconds"], ["ms", "Milliseconds"]] as const;
const COPY_STYLE = "border-none bg-transparent text-muted-foreground hover:text-primary";
const VALID_STYLE = "text-emerald-700 dark:text-emerald-300";
const subscribe = () => () => {};

function Choice<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: ReadonlyArray<readonly [T, string]>;
  value: T;
  onChange: (option: T) => void;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="inline-flex max-w-full rounded-lg border bg-muted p-0.5 sm:p-1">
        {options.map(([key, text]) => (
          <label key={key} className="relative cursor-pointer">
            <input
              type="radio"
              name={label}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="peer sr-only"
            />
            <span className={cn(
              "flex min-h-touch min-w-touch items-center justify-center rounded-md px-2",
              "!text-sm font-[500] text-muted-foreground hover:text-foreground",
              "sm:px-4 sm:!text-base",
              "peer-checked:bg-card peer-checked:text-primary peer-checked:shadow-sm",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
              "dark:peer-checked:bg-background",
              !reducedMotion && "transition-colors",
            )}>
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function EpochConverter(): ReactElement {
  const [format, setFormat] = useState<"unix" | "iso">("unix");
  const [unit, setUnit] = useState<EpochUnit>("auto");
  const [value, setValue] = useState("1700000000123");
  const zone = useSyncExternalStore(subscribe, localTimeZone, () => null);
  const result = convertEpoch(value, format === "unix" ? unit : "iso");
  const instant = "error" in result ? null : result;
  const invalid = !instant && value.trim().length > 0;

  function changeFormat(next: "unix" | "iso") {
    if (instant && next === "iso") {
      setValue(instant.iso);
    } else if (instant) {
      const unix = unit === "s" ? instant.seconds : String(instant.milliseconds);
      setValue(unix);
      if (unit === "auto") {
        const inferred = convertEpoch(unix, "auto");
        if ("error" in inferred || inferred.milliseconds !== instant.milliseconds) setUnit("ms");
      }
    }
    setFormat(next);
  }

  const flag = instant && instant.source !== "iso" ? ` --${instant.source}` : "";
  const example = instant ? `${value.trim()}${flag}` : "--help";

  return (
    <Card data-sentry-block className="overflow-hidden rounded-xl">
      <div className="grid gap-4 p-3 sm:gap-6 sm:p-5 md:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-3 sm:gap-4 [@media(max-height:480px)]:gap-2">
          <h2 className="text-base font-semibold">Input</h2>
          <Choice label="Input format" options={FORMATS} value={format} onChange={changeFormat} />
          <Input
            aria-label={format === "unix" ? "Unix timestamp" : "ISO 8601 date and time"}
            aria-invalid={invalid}
            aria-describedby="epoch-hint"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={format === "unix" ? "1700000000123" : "2023-11-14T22:13:20.123Z"}
            value={value}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setValue(event.target.value)}
            className={cn(
              "h-12 bg-muted/50 font-mono text-base text-primary sm:h-14 sm:px-4",
              "dark:bg-background",
              invalid && "border-destructive",
            )}
          />
          {format === "unix" && (
            <Choice label="Unix unit" options={UNITS} value={unit} onChange={setUnit} />
          )}
          <p
            id="epoch-hint"
            role="status"
            className={cn(
              "font-mono text-xs leading-5 sm:text-sm",
              invalid ? "text-destructive dark:text-red-400" : "text-muted-foreground",
            )}
          >
            {"error" in result ? result.error : result.hint}
          </p>
          <div className="mt-auto hidden space-y-3 md:block">
            <h2 className="text-base font-semibold">In Terminal</h2>
            <div className="flex items-center justify-between rounded-md border bg-muted/50
              py-1 pl-4 pr-1 dark:bg-background">
              <code className="text-sm [overflow-wrap:anywhere] lg:text-base">
                <span className={VALID_STYLE}>/epoch</span> {example}
              </code>
              <CopyButton
                key={example}
                label="Terminal command"
                text={`/epoch ${example}`}
                className={COPY_STYLE}
              />
            </div>
          </div>
        </section>
        <section className="min-w-0 space-y-3 sm:space-y-4">
          <h2 className="text-base font-semibold">Same instant</h2>
          <dl className="space-y-2 sm:space-y-3">
            {epochEntries(instant, zone).map(({ key, value: output, copyText }) => (
              <div
                key={key}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-1 rounded-md
                  border bg-muted/50 py-2 pl-3 pr-1 font-mono dark:bg-background
                  sm:py-3.5 sm:pl-4 sm:pr-2"
              >
                <dt className="text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]
                  sm:text-sm">
                  {key}
                </dt>
                <dd className="col-start-1 row-start-2 select-all text-sm leading-6
                  [overflow-wrap:anywhere] max-[350px]:text-xs sm:text-base lg:text-lg">
                  {output || "—"}
                </dd>
                {copyText && (
                  <dd className="col-start-2 row-span-2 row-start-1">
                    <CopyButton key={copyText} label={key} text={copyText} className={COPY_STYLE} />
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </section>
      </div>
      <div className="flex items-center justify-between gap-2 border-t bg-muted px-3 py-3
        font-mono text-xs text-muted-foreground sm:px-5 sm:text-sm">
        <span className={cn(
          "flex items-center gap-2",
          instant && VALID_STYLE,
          invalid && "text-destructive dark:text-red-400",
        )}>
          <span className="size-2 rounded-full bg-current" aria-hidden="true" />
          {instant ? "Valid timestamp" : invalid ? "Check input" : "Awaiting input"}
        </span>
        <span>100% local</span>
      </div>
    </Card>
  );
}
