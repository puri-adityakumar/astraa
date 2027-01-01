"use client";

import { useId, type ReactElement } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import type { ImageFormat } from "@/lib/image/types";

export const FORMAT_NAMES = {
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  "image/webp": "WebP",
} as const;

export function ExportChoices<T extends string>({
  label, choices, value, onChange,
}: {
  label: string;
  choices: Record<T, string>;
  value: T;
  onChange: (choice: T) => void;
}): ReactElement {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label}
      className="inline-flex rounded-lg border bg-muted p-0.5 !text-sm font-medium sm:!text-base"
    >
      {(Object.keys(choices) as T[]).map((choice) => (
        <label key={choice} className="relative cursor-pointer">
          <input
            type="radio"
            name={name}
            value={choice}
            checked={value === choice}
            onChange={() => onChange(choice)}
            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <span className={cn(
            "flex min-h-touch min-w-touch items-center justify-center rounded-md px-3",
            "text-muted-foreground peer-hover:text-foreground peer-checked:bg-card",
            "dark:peer-checked:bg-background",
            "peer-checked:text-primary peer-checked:shadow-sm peer-focus-visible:ring-2",
            "peer-focus-visible:ring-ring",
          )}>
            {choices[choice]}
          </span>
        </label>
      ))}
    </div>
  );
}

interface FormatSelectorProps {
  format: ImageFormat;
  onFormatChange: (format: ImageFormat) => void;
  panel: boolean;
}

export function FormatSelector({
  format, onFormatChange, panel,
}: FormatSelectorProps): ReactElement {
  const id = useId();

  if (panel) {
    return (
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id} className="!text-xs !font-normal text-term-muted">Format</Label>
        <div className="relative">
          <select
            id={id}
            value={format}
            onChange={(event) => onFormatChange(event.currentTarget.value as ImageFormat)}
            className={cn(
              "min-h-touch w-full appearance-none rounded-md border border-term-surface2",
              "bg-term-surface pl-2 pr-7 text-base text-term-fg sm:text-sm",
              "focus-visible:outline focus-visible:outline-2",
              "focus-visible:outline-[var(--term-strong)]",
            )}
          >
            {Object.entries(FORMAT_NAMES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 size-4
              -translate-y-1/2 text-term-muted"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-1">
      <span className="text-base font-semibold">Format</span>
      <ExportChoices
        label="Format" choices={FORMAT_NAMES} value={format} onChange={onFormatChange}
      />
    </div>
  );
}
