"use client";

import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  Download,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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
  compact: boolean;
}

function StatusMessage({ status, compact }: { status: Base64Status; compact: boolean }) {
  if (status.kind === "pending") {
    return (
      <p className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}>
        {status.message}
      </p>
    );
  }
  if (status.kind === "valid") {
    return (
      <p className={cn(
        "flex items-center gap-1.5 text-xs",
        compact ? "text-term-fg" : "text-success",
      )}>
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
        Valid Base64
      </p>
    );
  }
  if (status.kind === "invalid" || status.kind === "error") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-destructive">
        <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
        {status.kind === "error"
          ? status.message
          : status.reason === "bad padding"
            ? "Invalid Base64 padding."
            : status.reason === "non-base64 chars"
              ? "Invalid Base64 characters."
              : "No Base64 to decode."}
      </p>
    );
  }
  return null;
}

interface OutputActionProps {
  icon: LucideIcon;
  label: string;
  hint: string;
  disabled: boolean;
  onClick: () => void;
  compact: boolean;
  primary?: boolean;
  shortcut?: string;
}

function OutputAction({
  icon: Icon, label, hint, disabled, onClick, compact, primary, shortcut,
}: OutputActionProps) {
  const button = (
    <Button
      type="button"
      variant={primary && !compact ? "default" : "outline"}
      size="icon"
      aria-label={label}
      aria-keyshortcuts={shortcut}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "min-h-touch min-w-touch",
        compact && "border-[var(--term-control)] bg-term-bg text-term-fg"
          + " hover:bg-term-surface2 hover:text-term-fg focus-visible:ring-term-accent",
      )}
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}

export function Base64Output({
  mode,
  output,
  canDownload,
  status,
  onCopy,
  onDownload,
  onSwap,
  compact,
}: Base64OutputProps) {
  const isEmpty = output.length === 0;
  const placeholder = status.kind === "invalid" || status.kind === "error" || status.kind === "pending"
    ? ""
    : isEmpty && canDownload
      ? "No text to preview."
      : "Result appears here…";

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-h-touch items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Label
            htmlFor="base64-output"
            className={cn("font-semibold", compact ? "text-xs" : "text-sm")}
          >
            Result
          </Label>
          <span
            id="base64-output-format"
            className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}
          >
            {mode === "encode" ? "Base64" : "UTF-8 preview"}
          </span>
        </div>
        <div role="group" aria-label="Result actions" className="flex shrink-0 items-center gap-1">
          <OutputAction
            icon={Copy}
            label="Copy output"
            hint="Copy result"
            shortcut="Control+Enter Meta+Enter"
            disabled={isEmpty}
            onClick={onCopy}
            compact={compact}
            primary
          />
          <OutputAction
            icon={Download}
            label="Download output as file"
            hint="Download result"
            disabled={!canDownload}
            onClick={onDownload}
            compact={compact}
          />
          <OutputAction
            icon={ArrowLeftRight}
            label="Use output as input and flip mode"
            hint="Swap and reverse"
            disabled={isEmpty}
            onClick={onSwap}
            compact={compact}
          />
        </div>
      </div>

      <Textarea
        id="base64-output"
        readOnly
        value={output}
        placeholder={placeholder}
        aria-describedby="base64-output-format"
        className={cn(
          "resize-y font-mono text-base leading-relaxed sm:text-sm",
          compact
            ? "min-h-20 border-[var(--term-control)] bg-[var(--term-field)] text-term-fg"
              + " placeholder:text-term-muted focus-visible:ring-term-accent"
            : "min-h-32 bg-muted/30 md:min-h-56 xl:min-h-64",
        )}
      />

      <div id="base64-result-status" role="status" aria-atomic="true" className="mt-1.5 empty:mt-0">
        {(mode === "decode" || status.kind === "pending" || status.kind === "error") && (
          <StatusMessage status={status} compact={compact} />
        )}
      </div>
    </div>
  );
}
