"use client";

import { useRef } from "react";
import { CloudUpload } from "lucide-react";
import { cn } from "@/lib/utils";

type DropzoneProps = {
  onPick: (file: File) => void;
  variant?: "empty" | "overlay";
  visible?: boolean;
  panel?: boolean;
};

export function Dropzone({ onPick, variant = "empty", visible = true, panel }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trigger = () => inputRef.current?.click();

  if (variant === "overlay") {
    return (
      <div
        className={cn(
          "pointer-events-none fixed inset-0 z-50 hidden items-center justify-center bg-background/80 backdrop-blur-sm",
          visible && "flex",
        )}
        aria-hidden={!visible}
      >
        <div className="rounded-lg border-2 border-dashed border-primary px-8 py-6 text-sm">
          Drop to load markdown file
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={trigger}
        className={cn(
          "flex w-full items-center gap-4 border border-dashed p-5",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 sm:p-7",
          panel && "rounded-md border-term-surface2 bg-term-surface text-left font-mono",
          panel ? "hover:bg-term-surface2" : "flex-col justify-center rounded-xl bg-card",
          !panel && "border-border text-center hover:border-primary",
        )}
        aria-label="Upload markdown file"
      >
        <span className={cn(
          "flex size-11 shrink-0 items-center justify-center text-muted-foreground",
          panel ? "rounded border border-term-surface2 text-term-accent" : "rounded-full bg-muted",
        )}>
          <CloudUpload className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 space-y-1">
          <span className="block font-medium">
            {panel ? "Open file" : "Drop a Markdown file here"}
          </span>
          <span className="block text-sm text-muted-foreground">
            {panel ? "Enter to browse, or drop a file." : "or click to browse"}
          </span>
          <span className="block text-xs text-muted-foreground">
            .md, .markdown, .txt — up to 5 MB
          </span>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </>
  );
}
