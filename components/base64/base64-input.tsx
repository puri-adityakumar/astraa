"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
  fileTooLarge: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
  invalid: boolean;
  compact: boolean;
}

export function Base64Input({
  mode,
  inputType,
  textValue,
  onTextChange,
  file,
  fileTooLarge,
  onFile,
  onClear,
  invalid,
  compact,
}: Base64InputProps) {
  const labelClass = cn("font-semibold", compact ? "text-xs" : "text-sm");
  const muted = compact ? "text-term-muted" : "text-muted-foreground";
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex min-h-touch items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          {inputType === "text" ? (
            <Label htmlFor="base64-input-text" className={labelClass}>
              Input
            </Label>
          ) : (
            <span className={labelClass}>Input</span>
          )}
          <span id="base64-input-format" className={cn("text-xs", muted)}>
            {inputType === "text"
              ? mode === "encode" ? "UTF-8" : "Base64"
              : mode === "encode" ? "File" : "Base64 file"}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          aria-label="Clear input and output"
          className={cn(
            "min-h-touch min-w-touch px-2 text-xs",
            muted,
            compact && "hover:bg-term-surface2 hover:text-term-fg focus-visible:ring-term-accent",
          )}
        >
          Clear
        </Button>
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
          placeholder={mode === "encode" ? "Enter text to encode…" : "Enter Base64 to decode…"}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          className={cn(
            "resize-y font-mono text-base leading-relaxed sm:text-sm",
            compact
              ? "min-h-20 border-[var(--term-control)] bg-[var(--term-field)] text-term-fg"
                + " placeholder:text-term-muted focus-visible:ring-term-accent"
              : "min-h-32 md:min-h-56 xl:min-h-64",
          )}
        />
      ) : (
        <Base64FileDrop
          file={file}
          fileTooLarge={fileTooLarge}
          onFile={onFile}
          invalid={invalid}
          compact={compact}
        />
      )}
    </div>
  );
}
