"use client";

import type { ReactNode } from "react";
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
        "min-w-0 overflow-hidden rounded-lg bg-zinc-900 text-zinc-100",
        dropShadow && "shadow-2xl",
      )}
    >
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
