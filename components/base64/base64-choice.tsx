"use client";

import { cn } from "@/lib/utils";

interface Base64ChoiceProps<T extends string> {
  label: string;
  name: string;
  choices: ReadonlyArray<readonly [T, string]>;
  value: T;
  onChange: (value: T) => void;
  compact: boolean;
}

export function Base64Choice<T extends string>({
  label,
  name,
  choices,
  value,
  onChange,
  compact,
}: Base64ChoiceProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend
        className={cn(
          "mb-1.5 text-xs font-[500]",
          compact ? "text-term-muted" : "text-muted-foreground",
        )}
      >
        {label}
      </legend>
      <div
        className={cn(
          "grid grid-cols-2 rounded-md border",
          compact ? "border-term-surface2 bg-term-bg p-0.5" : "gap-1 border-border bg-muted p-1",
        )}
      >
        {choices.map(([key, text]) => (
          <label key={key} className="relative block min-w-0 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex min-h-touch items-center justify-center rounded px-2 text-center",
                "font-[500] peer-focus-visible:ring-2",
                compact
                  ? "text-xs text-term-muted peer-checked:bg-term-surface2"
                    + " peer-checked:text-term-fg"
                    + " peer-checked:shadow-[inset_0_-2px_var(--term-accent)]"
                    + " peer-focus-visible:ring-term-accent"
                  : "text-sm text-muted-foreground peer-checked:bg-primary"
                    + " peer-checked:text-primary-foreground peer-focus-visible:ring-ring",
              )}
            >
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
