"use client";

import { FileCode, Network, ArrowLeftRight, Wand2, ChevronDown, GitCompare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useJsonEditor } from "@/lib/stores/json-editor";
import type { View } from "@/lib/json/types";

export const VIEWS: {
  id: View;
  label: string;
  Icon: typeof FileCode;
}[] = [
  { id: "text", label: "Text", Icon: FileCode },
  { id: "tree", label: "Tree", Icon: Network },
  { id: "convert", label: "Convert", Icon: ArrowLeftRight },
  { id: "generate", label: "Generate", Icon: Wand2 },
  { id: "compare", label: "Compare", Icon: GitCompare },
];

export function ViewPicker({ panel }: { panel: boolean }) {
  const view = useJsonEditor((s) => s.view);
  const setView = useJsonEditor((s) => s.setView);
  return (
    <label
      className={cn(
        "relative inline-flex min-h-touch shrink-0 items-center gap-1.5 px-2",
        "rounded-md border bg-background text-sm font-medium text-foreground",
        "has-[:focus-visible]:outline has-[:focus-visible]:outline-2",
        "has-[:focus-visible]:outline-ring",
        panel ? "font-mono lg:hidden" : "md:hidden",
      )}
    >
      <span aria-hidden>{VIEWS.find(({ id }) => id === view)?.label}</span>
      <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
      <select
        aria-label="JSON Editor view"
        value={view}
        onChange={(event) => {
          const next = VIEWS.find(({ id }) => id === event.target.value);
          if (next) setView(next.id);
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      >
        {VIEWS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

export function ViewTabs({ panel }: { panel: boolean }) {
  const view = useJsonEditor((s) => s.view);
  const setView = useJsonEditor((s) => s.setView);
  return (
    <div
      role="tablist"
      aria-label="JSON Editor view"
      className={cn(
        "hidden max-w-full flex-wrap items-center",
        panel ? "gap-1 font-mono lg:flex" : "rounded-lg border bg-muted p-0.5 md:flex",
      )}
    >
      {VIEWS.map(({ id, label, Icon }, index) => {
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
                  ? "bg-background text-foreground ring-1 ring-inset ring-primary"
                  : "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {panel && <Icon className="size-3.5" aria-hidden />}
            {label}
          </button>
        );
      })}
    </div>
  );
}
