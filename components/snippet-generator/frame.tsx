"use client";

import type { ReactNode, Ref } from "react";
import { Minus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FrameFinish, WindowChrome } from "@/lib/snippet-generator/types";

type Props = {
  chrome: WindowChrome;
  filename: string;
  dropShadow: boolean;
  finish: FrameFinish;
  naturalWidth?: boolean;
  frameRef?: Ref<HTMLDivElement>;
  children: ReactNode;
};

const FINISH_CLASSES: Record<Exclude<FrameFinish, "classic">, string> = {
  hairline: "rounded-md border border-[#aab5c6] bg-[#eef0f5] text-[#45506a]",
  inset: "rounded-sm border-4 border-[#658ab9] bg-[#22314d] text-[#e2ebfc]",
  paper: "rounded-none border border-[#9d775c] border-l-4 bg-[#e7d4b4] text-[#5c433a]",
  signal: "rounded-xl border border-[#7c5150] border-t-2 border-t-[#ee9d7c] bg-[#362a32] text-[#f6ece7]",
};

export function Frame({ chrome, filename, dropShadow, finish, naturalWidth, frameRef, children }: Props) {
  const classic = finish === "classic";
  return (
    <div
      ref={frameRef}
      className={cn(
        "min-w-0 overflow-hidden",
        classic
          ? cn("rounded-lg", chrome === "minimal" ? "border border-zinc-300 bg-zinc-50"
            : "bg-zinc-900 text-zinc-100")
          : FINISH_CLASSES[finish],
        dropShadow && "shadow-2xl",
      )}
    >
      {chrome === "windows" && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10">
          <span className={cn("min-w-0 truncate px-3 text-xs", classic && "text-zinc-200",
            naturalWidth && "w-0 flex-1")}>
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
          "min-w-0 truncate border-b px-3 py-1.5 text-xs",
          classic ? "border-zinc-200 text-zinc-600" : "border-current/20 font-mono",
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
            "min-w-0 flex-1 truncate text-center text-xs", classic && "text-zinc-400",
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
