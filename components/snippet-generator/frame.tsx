"use client";

import type { ReactNode } from "react";
import { Minus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WindowChrome } from "@/lib/snippet-generator/types";

type Props = {
  chrome: WindowChrome;
  filename: string;
  dropShadow: boolean;
  naturalWidth?: boolean;
  children: ReactNode;
};

export function Frame({ chrome, filename, dropShadow, naturalWidth, children }: Props) {
  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-lg",
        chrome === "minimal" ? "border border-zinc-300 bg-zinc-50" : "bg-zinc-900 text-zinc-100",
        dropShadow && "shadow-2xl",
      )}
    >
      {chrome === "windows" && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10">
          <span className={cn("min-w-0 truncate px-3 text-xs text-zinc-200", naturalWidth && "w-0 flex-1")}>
            {filename}
          </span>
          <span aria-hidden className="flex shrink-0 items-center text-zinc-300">
            <Minus className="m-2 size-3" />
            <Square className="m-2 size-3" />
            <X className="m-2 size-3" />
          </span>
        </div>
      )}
      {chrome === "minimal" && (
        <div className={cn(
          "min-w-0 truncate border-b border-zinc-200 px-3 py-1.5 text-xs text-zinc-600",
          naturalWidth && "w-0 min-w-full",
        )}>
          {filename}
        </div>
      )}
      {chrome === "macos" && (
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
          <span className="size-3 shrink-0 rounded-full bg-red-500" aria-hidden />
          <span className="size-3 shrink-0 rounded-full bg-yellow-500" aria-hidden />
          <span className="size-3 shrink-0 rounded-full bg-green-500" aria-hidden />
          <span className={cn(
            "min-w-0 flex-1 truncate text-center text-xs text-zinc-400",
            naturalWidth && "w-0 min-w-16",
          )}>
            {filename}
          </span>
          <span className="w-12 shrink-0" aria-hidden />
        </div>
      )}
      {children}
    </div>
  );
}
