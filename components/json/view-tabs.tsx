"use client";

import { FileCode, Network, ArrowLeftRight, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useJsonEditor } from "@/lib/stores/json-editor";
import type { View } from "@/lib/json/types";

export const VIEWS: {
  id: View;
  label: string;
  short: string;
  Icon: typeof FileCode;
}[] = [
  { id: "text", label: "Text", short: "Txt", Icon: FileCode },
  { id: "tree", label: "Tree", short: "Tree", Icon: Network },
  { id: "convert", label: "Convert", short: "Conv", Icon: ArrowLeftRight },
  { id: "generate", label: "Generate", short: "Gen", Icon: Wand2 },
];

export function ViewTabs({ panel }: { panel: boolean }) {
  const view = useJsonEditor((s) => s.view);
  const setView = useJsonEditor((s) => s.setView);
  return (
    <div
      role="tablist"
      aria-label="JSON Editor view"
      className={cn(
        "flex max-w-full flex-wrap items-center",
        panel ? "gap-1 font-mono" : "rounded-lg border bg-muted p-0.5",
      )}
    >
      {VIEWS.map(({ id, label, short, Icon }, index) => {
        const active = view === id;
        return (
          <button
            key={id}
            id={`json-tab-${id}`}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            aria-controls={`json-panel-${id}`}
            aria-label={label}
            onClick={() => setView(id)}
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
              const count = VIEWS.length;
              const positions: Record<string, number> = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0,
                End: count - 1,
              };
              const target = VIEWS[positions[event.key] ?? -1];
              if (!target) return;
              event.preventDefault();
              setView(target.id);
              document.getElementById(`json-tab-${target.id}`)?.focus();
            }}
            className={cn(
              "inline-flex min-h-touch min-w-touch items-center justify-center gap-1.5",
              "rounded-md px-2 py-1 focus-visible:outline focus-visible:outline-2",
              "focus-visible:outline-ring",
              panel ? "font-mono text-xs" : "text-sm sm:px-3",
              active
                ? panel
                  ? "bg-primary/10 text-term-accent"
                  : "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {panel && <Icon className="hidden h-3.5 w-3.5 xs:inline" aria-hidden />}
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{short}</span>
          </button>
        );
      })}
    </div>
  );
}
