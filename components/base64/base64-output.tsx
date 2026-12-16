"use client";

import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  Download,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Base64Mode, Base64Status } from "@/lib/base64";

export interface Base64OutputProps {
  mode: Base64Mode;
  output: string;
  canDownload: boolean;
  status: Base64Status;
  onCopy: () => void;
  onDownload: () => void;
  onSwap: () => void;
  onClear: () => void;
  compact: boolean;
}

function StatusPill({ status }: { status: Base64Status }) {
  if (status.kind === "pending") {
    return <span className="text-xs text-muted-foreground">{status.message}</span>;
  }
  if (status.kind === "valid") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md",
          "border border-success/40 bg-success/10 text-success",
          "px-2 py-0.5 text-xs",
        )}
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Valid base64
      </span>
    );
  }
  if (status.kind === "invalid") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md",
          "border border-destructive/40 bg-destructive/10 text-destructive",
          "px-2 py-0.5 text-xs",
        )}
      >
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Invalid: {status.reason}
      </span>
    );
  }
  if (status.kind === "error") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md",
          "border border-destructive/40 bg-destructive/10 text-destructive",
          "px-2 py-0.5 text-xs",
        )}
      >
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        {status.message}
      </span>
    );
  }
  return null;
}

export function Base64Output({
  mode,
  output,
  canDownload,
  status,
  onCopy,
  onDownload,
  onSwap,
  onClear,
  compact,
}: Base64OutputProps) {
  const isEmpty = output.length === 0;
  const placeholder = status.kind === "invalid" || status.kind === "error" || status.kind === "pending"
    ? ""
    : mode === "encode"
      ? "Encoded base64 will appear here."
      : isEmpty && canDownload
        ? "No decoded text to preview."
        : "Decoded text will appear here.";
  const actionClass = cn(
    "min-h-touch gap-2 px-2.5 font-[500]",
    compact && "border-term-surface2 bg-term-bg font-mono text-sm text-term-fg"
      + " px-3 hover:bg-term-surface2 hover:text-term-fg focus-visible:ring-term-accent",
  );

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-2">
          <Label
            htmlFor="base64-output"
            className={cn("font-[500]", compact ? "text-xs" : "text-sm")}
          >
            Output
          </Label>
          <span
            id="base64-output-format"
            className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}
          >
            {mode === "encode" ? "Base64 text" : "UTF-8 preview"}
          </span>
        </div>
        <div id="base64-result-status" role="status" aria-atomic="true">
          {(mode === "decode" || status.kind === "pending" || status.kind === "error") && (
            <StatusPill status={status} />
          )}
        </div>
      </div>

      <Textarea
        id="base64-output"
        readOnly
        value={output}
        placeholder={placeholder}
        aria-label="Output"
        aria-describedby="base64-output-format"
        className={cn(
          "resize-y font-mono text-base leading-relaxed sm:text-sm",
          compact
            ? "min-h-20 border-[var(--term-control)] bg-[var(--term-field)] text-term-fg"
              + " placeholder:text-term-muted focus-visible:ring-term-accent"
            : "min-h-36 bg-muted/30 sm:min-h-48",
        )}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={compact ? "outline" : "default"}
          size="sm"
          onClick={onCopy}
          disabled={isEmpty}
          aria-label="Copy output"
          className={actionClass}
        >
          <Copy className="size-4" aria-hidden="true" />
          Copy
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDownload}
          disabled={!canDownload}
          aria-label="Download output as file"
          className={actionClass}
        >
          <Download className="size-4" aria-hidden="true" />
          Download
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSwap}
          disabled={isEmpty}
          aria-label="Use output as input and flip mode"
          className={actionClass}
        >
          <ArrowLeftRight className="size-4" aria-hidden="true" />
          Swap
        </Button>
        <Button
          type="button"
          variant={compact ? "outline" : "ghost"}
          size="sm"
          onClick={onClear}
          aria-label="Clear input and output"
          className={actionClass}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Clear
        </Button>
      </div>
    </div>
  );
}
