"use client";

import { Code, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";

const MODES = [
  { id: "code" as const, label: "Code", Icon: Code },
  { id: "screenshot" as const, label: "Screenshot", Icon: ImageIcon },
];

export function ModeToggle({ compact = false }: { compact?: boolean }) {
  const mode = useSnippetGenerator((s) => s.mode);
  const setMode = useSnippetGenerator((s) => s.setMode);

  return (
    <div
      role="group"
      aria-label="Snippet mode"
      className={cn(
        "inline-flex rounded-md border p-0.5",
        compact ? "border-term-surface2 font-mono" : "bg-muted",
      )}
    >
      {MODES.map(({ id, label, Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => setMode(id)}
            className={cn(
              "inline-flex min-h-touch items-center gap-1.5 rounded-sm px-2 py-1.5",
              "text-xs font-medium sm:px-2.5",
              "transition-colors duration-100 ease-out",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              compact
                ? active
                  ? "bg-term-surface2 text-term-fg"
                  : "text-term-muted hover:text-term-fg"
                : active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn(
              "h-3.5 w-3.5",
              !compact && "max-[360px]:hidden "
                + "[@media(min-width:720px)_and_(max-height:480px)]:hidden",
            )} aria-hidden />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
