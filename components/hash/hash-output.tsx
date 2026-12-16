"use client";

import { useId } from "react";
import { Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { HashResult } from "@/lib/hash";

export type CopyStatus = { message: string; error?: true } | null;

interface HashOutputProps {
  result: HashResult | null;
  copying: boolean;
  copyStatus: CopyStatus;
  onCopy: () => void;
  panel: boolean;
}

export function HashOutput({ result, copying, copyStatus, onCopy, panel }: HashOutputProps) {
  const outputId = useId();
  const algorithm = result?.algorithm.name;

  return (
    <section
      aria-label="Digest"
      className={cn(
        "min-w-0 space-y-3",
        panel ? "border-t border-[var(--term-rim,var(--term-surface2))] pt-3" : "border-t pt-5",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        {result ? (
          <>
            <Label htmlFor={outputId} className={panel ? "text-term-accent" : "font-semibold"}>
              {algorithm} digest
            </Label>
            <p className={cn("text-xs", panel ? "text-term-muted" : "text-muted-foreground")}>
              {result.source === "text" ? "Text" : "File"} · {result.byteLength}{" "}
              {result.byteLength === 1 ? "byte" : "bytes"}
            </p>
          </>
        ) : (
          <p className={cn("text-sm font-medium", panel && "text-term-accent")}>Digest</p>
        )}
      </div>
      {result ? (
        <div className="flex flex-wrap items-start gap-2">
          <Textarea
            id={outputId}
            value={result.digest}
            readOnly
            rows={3}
            onFocus={(event) => event.currentTarget.select()}
            className={cn(
              "min-h-11 min-w-0 flex-1 basis-full resize-none break-all sm:basis-0",
              "font-mono text-sm [field-sizing:content]",
              panel && [
                "border-term-surface2 bg-term-bg text-term-fg focus-visible:ring-term-accent",
              ],
            )}
          />
          <Button
            type="button"
            variant="outline"
            aria-label={`Copy ${algorithm} digest`}
            aria-disabled={copying}
            onClick={onCopy}
            className={cn(
              "min-h-touch",
              panel && "border-term-surface2 bg-term-bg text-term-fg hover:bg-term-surface2",
            )}
          >
            <Copy aria-hidden="true" />
            {copying ? "Copy busy…" : "Copy digest"}
          </Button>
        </div>
      ) : (
        <p className={cn("text-sm", panel ? "text-term-muted" : "text-muted-foreground")}>
          {panel ? "No digest for the current input." : "Your digest will appear here."}
        </p>
      )}
      <div
        role="status"
        className={cn(
          "text-xs empty:hidden",
          copyStatus?.error
            ? panel ? "text-term-red" : "text-destructive"
            : panel ? "text-term-muted" : "text-muted-foreground",
        )}
      >
        {copyStatus?.message ?? (result && (
          <span className="sr-only">{algorithm} digest ready to copy.</span>
        ))}
      </div>
    </section>
  );
}
