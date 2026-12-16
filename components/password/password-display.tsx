"use client";

import { cn } from "@/lib/utils";

interface PasswordDisplayProps {
  password: string;
  revealed: boolean;
  panel: boolean;
}

export function PasswordDisplay({ password, revealed, panel }: PasswordDisplayProps) {
  return (
    <div
      data-sentry-mask
      className={cn(
        "sentry-mask flex min-w-0 items-center rounded-md border px-3 py-2",
        "font-mono [overflow-wrap:anywhere]",
        panel
          ? "min-h-12 border-term-surface2 bg-term-bg text-sm text-term-fg"
          : "min-h-16 border-border bg-background text-base sm:text-lg",
      )}
    >
      {password && revealed ? password : (
        <span aria-hidden="true" className={password ? "tracking-widest" : "opacity-60"}>
          {password ? "•".repeat(password.length) : "—"}
        </span>
      )}
    </div>
  );
}
