"use client";

import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Base64FileDrop } from "./base64-file-drop";
import type { Base64InputType, Base64Mode } from "@/lib/base64";

export interface Base64InputProps {
  mode: Base64Mode;
  inputType: Base64InputType;
  textValue: string;
  onTextChange: (next: string) => void;
  file: { name: string; bytes: Uint8Array } | null;
  onFile: (file: File) => void;
  onClearFile: () => void;
  invalid: boolean;
  compact: boolean;
}

export function Base64Input({
  mode,
  inputType,
  textValue,
  onTextChange,
  file,
  onFile,
  onClearFile,
  invalid,
  compact,
}: Base64InputProps) {
  const labelClass = cn("font-[500]", compact ? "text-xs" : "text-sm");
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex min-h-6 flex-wrap items-center gap-x-2">
        {inputType === "text" ? (
          <Label htmlFor="base64-input-text" className={labelClass}>
            Input
          </Label>
        ) : (
          <span className={labelClass}>Input</span>
        )}
        <span
          id="base64-input-format"
          className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}
        >
          {inputType === "text"
            ? mode === "encode" ? "UTF-8 text" : "Base64 text"
            : mode === "encode" ? "Binary file" : "Base64 text file"}
        </span>
      </div>
      {inputType === "text" ? (
        <Textarea
          id="base64-input-text"
          data-base64-source
          aria-invalid={invalid || undefined}
          aria-describedby={
            invalid ? "base64-input-format base64-result-status" : "base64-input-format"
          }
          value={textValue}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder={mode === "encode" ? "Paste text to encode…" : "Paste base64 to decode…"}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          className={cn(
            "resize-y font-mono text-base leading-relaxed sm:text-sm",
            compact
              ? "min-h-20 border-[var(--term-control)] bg-[var(--term-field)] text-term-fg"
                + " placeholder:text-term-muted focus-visible:ring-term-accent"
              : "min-h-36 sm:min-h-48",
          )}
        />
      ) : (
        <Base64FileDrop file={file} onFile={onFile} onClear={onClearFile} compact={compact} />
      )}
    </div>
  );
}
