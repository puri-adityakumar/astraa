"use client";

import { cn } from "@/lib/utils";
import type { Base64Mode, Base64Options } from "@/lib/base64";

export interface Base64OptionsProps {
  mode: Base64Mode;
  options: Base64Options;
  onChange: (next: Base64Options) => void;
  compact: boolean;
}

export function Base64OptionsRow({
  mode,
  options,
  onChange,
  compact,
}: Base64OptionsProps) {
  const labelClass = cn(
    "inline-flex min-h-touch cursor-pointer items-center gap-2",
    compact ? "text-xs text-term-muted" : "text-sm text-muted-foreground",
  );
  const checkboxClass = cn(
    "size-4 min-h-0 min-w-0 shrink-0",
    compact ? "accent-term-accent" : "accent-primary",
  );
  return (
    <div
      role="group"
      aria-label="Format options"
      className="flex flex-wrap items-center gap-x-4"
    >
      <label className={labelClass}>
        <input
          type="checkbox"
          className={checkboxClass}
          checked={options.urlSafe}
          onChange={(e) => onChange({ ...options, urlSafe: e.target.checked })}
        />
        <span>URL-safe</span>
      </label>
      {mode === "encode" && (
        <label className={labelClass}>
          <input
            type="checkbox"
            className={checkboxClass}
            aria-label="Wrap at 76 characters (MIME)"
            checked={options.wrap76}
            onChange={(e) => onChange({ ...options, wrap76: e.target.checked })}
          />
          <span>Wrap at 76 chars</span>
        </label>
      )}
    </div>
  );
}
