"use client";

import {
  useCallback,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { FileText, Upload } from "lucide-react";
import { MAX_FILE_BYTES } from "@/lib/base64";
import { cn } from "@/lib/utils";

export interface Base64FileDropProps {
  file: { name: string; bytes: Uint8Array } | null;
  onFile: (file: File) => void;
  invalid: boolean;
  compact: boolean;
}

const MAX_MB = MAX_FILE_BYTES / 1024 / 1024;

export function Base64FileDrop({ file, onFile, invalid, compact }: Base64FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(false);
  const dragDepthRef = useRef(0);

  const handleSelect = useCallback(() => inputRef.current?.click(), []);

  const handleDragEnter = useCallback((e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.dataTransfer.types.includes("Files")) return;
    dragDepthRef.current += 1;
    setActive(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setActive(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      dragDepthRef.current = 0;
      setActive(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) onFile(dropped);
    },
    [onFile],
  );

  return (
    <div className="space-y-2">
      <button
        type="button"
        data-base64-source
        onClick={handleSelect}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        aria-label={file ? "Choose another file" : "Choose a file"}
        aria-describedby={cn(
          "base64-input-format base64-file-help",
          invalid && "base64-result-status",
        )}
        className={cn(
          "flex w-full items-center justify-center gap-2 px-3 text-sm",
          "rounded-md border border-dashed transition-colors duration-100 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          compact
            ? "min-h-20 flex-wrap py-2 text-left"
            : "min-h-32 flex-col py-4 text-center md:min-h-56 xl:min-h-64",
          active
            ? "border-primary bg-primary/5 text-primary"
            : compact
              ? "border-[var(--term-control)] bg-term-bg text-term-muted hover:bg-term-surface"
              : "border-input bg-muted/30 text-muted-foreground hover:bg-muted",
        )}
      >
        <Upload className="size-5 shrink-0" aria-hidden="true" />
        <span className={cn("font-[500]", compact ? "text-term-fg" : "text-foreground")}>
          {active ? "Drop to load" : file ? "Choose another file" : "Choose or drop a file"}
        </span>
        <span id="base64-file-help" className="text-xs">
          Max {MAX_MB.toFixed(0)} MB · processed locally
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        hidden
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected) onFile(selected);
          e.target.value = "";
        }}
      />

      {file && (
        <div className={cn(
          "flex min-w-0 items-center gap-2 rounded-md px-3 py-2 text-sm",
          compact ? "bg-term-surface2" : "border border-border bg-muted/30",
        )}>
          <FileText className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate font-mono text-xs" title={file.name}>{file.name}</span>
          <span className={cn(
            "ml-auto shrink-0 text-xs",
            compact ? "text-term-muted" : "text-muted-foreground",
          )}>
            {file.bytes.length < 1024
              ? `${file.bytes.length} B`
              : `${(file.bytes.length / 1024).toFixed(1)} KB`}
          </span>
        </div>
      )}
    </div>
  );
}
