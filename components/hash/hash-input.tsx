"use client";

import { useId, useState, type Ref } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface HashInputProps {
  source: "text" | "file";
  text: string;
  onTextChange: (value: string) => void;
  onFileChange: (file: File | null) => void;
  textRef: Ref<HTMLTextAreaElement>;
  fileRef: Ref<HTMLInputElement>;
  errorId: string | undefined;
  panel: boolean;
}

export function HashInput({
  source, text, onTextChange, onFileChange, textRef, fileRef, errorId, panel,
}: HashInputProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const inputStyle = panel
    ? "border-term-surface2 bg-term-bg text-term-fg focus-visible:ring-term-accent"
    : undefined;
  const hintStyle = cn("text-xs", panel ? "text-term-muted" : "text-muted-foreground");

  return (
    <>
      <div hidden={source !== "text"} className="space-y-2">
        <Label htmlFor={`${id}-text`}>{panel ? "Private text" : "Text to hash"}</Label>
        <Textarea
          id={`${id}-text`}
          ref={textRef}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Type or paste text here"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          data-sentry-mask
          aria-invalid={source === "text" && !!errorId}
          aria-describedby={cn(`${id}-text-hint`, source === "text" && errorId)}
          className={cn(
            "min-h-24 font-mono text-sm",
            panel ? "placeholder:text-term-muted" : "min-h-28",
            inputStyle,
            panel && !revealed && [
              "text-transparent [caret-color:var(--term-accent)] selection:text-transparent",
              "supports-[-webkit-text-security:disc]:text-term-fg [-webkit-text-security:disc]",
            ],
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p id={`${id}-text-hint`} className={hintStyle}>
            {panel ? "Spaces and line breaks count." : "Spaces and line breaks are included."}
          </p>
          {panel && (
            <Button
              type="button"
              variant="ghost"
              aria-pressed={revealed}
              onClick={() => setRevealed((value) => !value)}
              className="min-h-touch px-2 text-xs text-term-muted hover:bg-term-surface2"
            >
              Show text
            </Button>
          )}
        </div>
      </div>
      <div hidden={source !== "file"} className="space-y-2">
        <Label htmlFor={`${id}-file`}>File to hash</Label>
        <Input
          id={`${id}-file`}
          ref={fileRef}
          type="file"
          onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
          aria-invalid={source === "file" && !!errorId}
          aria-describedby={cn(`${id}-file-hint`, source === "file" && errorId)}
          className={cn("min-h-touch py-2.5", inputStyle, panel && "file:text-term-accent")}
        />
        <p id={`${id}-file-hint`} className={hintStyle}>
          Up to 32 MiB. Only the file contents are hashed; nothing is uploaded.
        </p>
      </div>
    </>
  );
}
