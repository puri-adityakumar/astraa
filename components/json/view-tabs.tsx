"use client";

import { FileCode, Network, ArrowLeftRight, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useJsonEditor } from "@/lib/stores/json-editor";
import type { View } from "@/lib/json/types";

const VIEWS: {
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

/** Terminal restyle of the view tabs (border chips, mono); logic unchanged. */
export function ViewTabs() {
  const view = useJsonEditor((s) => s.view);
  const setView = useJsonEditor((s) => s.setView);
  return (
    <div
      role="tablist"
      aria-label="JSON Editor view"
      className="flex flex-wrap items-center gap-1.5 font-mono"
    >
      {VIEWS.map(({ id, label, short, Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            aria-label={label}
            onClick={() => setView(id)}
            className={cn(
              "inline-flex min-h-touch items-center gap-1.5 rounded-sm border px-2 py-1 text-xs",
              "transition-colors duration-100 ease-out",
              active
                ? "border-border bg-muted text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
            )}
          >
            <Icon className="hidden h-3.5 w-3.5 xs:inline" aria-hidden />
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{short}</span>
          </button>
        );
      })}
    </div>
  );
}
