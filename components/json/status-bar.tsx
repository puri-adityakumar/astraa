"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { documentState, useJsonEditor } from "@/lib/stores/json-editor";
import { MAX_PERSIST_BYTES } from "@/lib/json/defaults";
import { useJsonTerminal } from "./terminal/json-terminal-context";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

const encoder = new TextEncoder();

function documentSize(text: string) {
  let lines = 1;
  for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) lines++;
  return { lines, bytes: encoder.encode(text).length };
}

/**
 * Terminal status strip at the frame's bottom edge: parse verdict, command
 * feedback mirror, bytes/lines and the local-processing note. The only
 * aria-live region in the tool.
 */
export function StatusBar() {
  const comparing = useJsonEditor((s) => s.view === "compare");
  const draftReady = useJsonEditor((s) => s.draftReady);
  const text = useJsonEditor((s) => s.draftReady ? s.text : "");
  const diagnostics = useJsonEditor((s) => s.diagnostics);
  const state = useJsonEditor(documentState);
  const { lastMessage } = useJsonTerminal();
  const { lines, bytes } = useMemo(() => documentSize(text), [text]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 rounded-b-md bg-muted px-3 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] font-mono text-xs text-muted-foreground"
    >
      {!draftReady ? (
        <span>Loading draft…</span>
      ) : comparing || state === "valid" ? (
        <span
          className="shrink-0 text-success"
          style={{ color: "color-mix(in srgb, hsl(var(--success)) 70%, hsl(var(--foreground)))" }}
        >
          ● {comparing ? "Draft unchanged" : "Valid"}
        </span>
      ) : state === "empty" ? (
        <span>Empty</span>
      ) : state === "invalid" ? (
        <span
          className="min-w-0 truncate text-destructive"
          style={{ color: "color-mix(in srgb, hsl(var(--destructive)), hsl(var(--foreground)))" }}
          title={diagnostics[0]?.message ?? ""}
        >
          ✗ Invalid
        </span>
      ) : (
        <span className="shrink-0">Parsing…</span>
      )}
      {lastMessage ? (
        <span
          data-testid="json-status-message"
          title={lastMessage}
          className="min-w-[min(100%,9rem)] flex-1 break-words line-clamp-2"
        >
          {lastMessage}
        </span>
      ) : null}
      <span
        className={cn(
          "flex shrink-0 items-center gap-3 tabular-nums",
          !lastMessage && "ml-auto",
        )}
      >
        {!comparing && (
          <>
            <span>{formatBytes(bytes)}</span>
            <span aria-hidden className="text-muted-foreground/40">·</span>
            <span>{lines} ln</span>
            <span aria-hidden className="text-muted-foreground/40">·</span>
          </>
        )}
        <span>100% local</span>
      </span>
      {text.length > MAX_PERSIST_BYTES && (
        <span className="basis-full text-foreground">
          Draft too large to save in full. Download before reloading.
        </span>
      )}
    </div>
  );
}
