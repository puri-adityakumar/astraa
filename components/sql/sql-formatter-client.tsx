"use client";

import { useId, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";

import { downloadAsFile } from "@/lib/base64/download";
import { copyToClipboard } from "@/lib/clipboard";
import { getUserFriendlyError, logError } from "@/lib/error-handler";
import {
  checkSql, formatSql, SQL_CHECKED, SQL_EXAMPLE, SQL_SCOPE,
} from "@/lib/sql/format-sql";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

const EDITOR_LIMIT = 100_000;
let terminalDraft = "";

type Feedback = ReturnType<typeof checkSql> | ReturnType<typeof formatSql>;

export function SqlFormatterClient({ variant = "page" }: { variant?: "page" | "panel" }) {
  const isPanel = variant === "panel";
  const { toast } = useToast();
  const id = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [source, setSource] = useState(() => isPanel ? terminalDraft : "");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const output = feedback?.kind === "formatted" ? feedback.text : null;

  function editSource(next: string) {
    if (isPanel) terminalDraft = next;
    setSource(next);
    setFeedback(null);
  }

  function run(action: "format" | "check") {
    const result: Feedback = source.length > EDITOR_LIMIT
      ? { kind: "unchecked", message: "Use at most 100,000 characters. Your input was kept." }
      : (action === "format" ? formatSql(source) : checkSql(source));
    setFeedback(result);
    if (result.kind === "error" || result.kind === "unchecked" || result.kind === "empty") {
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  function rejectBareCarriageReturn(text: string): boolean {
    if (!/\r(?!\n)/.test(text)) return false;
    setFeedback({
      kind: "unchecked",
      message: "Text not inserted: it contains a bare carriage return. Use LF or CRLF.",
    });
    return true;
  }

  async function copyOutput() {
    if (output === null) return;
    const result = await copyToClipboard(output);
    if (result.success) {
      toast({ title: "Copied formatted SQL" });
    } else {
      toast({
        title: "Copy failed",
        description: result.error || "Select and copy the result manually.",
        variant: "destructive",
      });
    }
  }

  function downloadOutput() {
    if (output === null) return;
    try {
      downloadAsFile(output, "formatted.sql", "application/sql;charset=utf-8");
    } catch (error) {
      const details = getUserFriendlyError(error);
      logError(error, { context: "sql/export" });
      toast({ title: details.title, description: details.message, variant: "destructive" });
    }
  }

  const isError = feedback?.kind === "error";
  const status = !feedback ? "Editing input. Format to create copyable output."
    : feedback.kind === "formatted"
      ? `${feedback.changed ? "Formatted." : "Already formatted; text unchanged."} ${SQL_CHECKED}`
    : feedback.kind === "checked" ? SQL_CHECKED
    : feedback.kind === "unchecked" ? `Not checked. ${feedback.message}`
    : feedback.message;
  const muted = isPanel ? "text-term-muted" : "text-muted-foreground";
  const line = isPanel ? "border-term-surface2" : "border-border";
  const editorSkin = isPanel
    ? "border-term-surface2 bg-term-bg text-term-fg placeholder:text-term-muted"
    : "border-input bg-background text-foreground";
  const actionSkin = isPanel
    ? "border-term-surface2 bg-term-bg text-term-fg hover:bg-term-surface hover:text-term-fg"
    : "";
  const editorHeight =
    "min-h-36 sm:min-h-48 md:min-h-64 [@media(max-height:480px)]:min-h-32";

  return (
    <div className={cn("mx-auto max-w-5xl", isPanel ? "font-mono" : "pt-16")}>
      {!isPanel && (
        <h1 className="mb-1 text-2xl font-bold tracking-tight sm:text-3xl">SQL Formatter</h1>
      )}
      <p className={cn("text-sm leading-relaxed", muted)}>
        Format one statement at a time. Nothing is sent or run.
      </p>
      <div className={cn("mt-3 grid min-w-0 gap-4 border-t pt-3 md:grid-cols-2 md:gap-5", line)}>
        <section className="min-w-0">
          <div className="flex min-h-touch items-center justify-between gap-2">
            <Label htmlFor={`${id}-input`} className="text-sm font-semibold">
              Input SQL
            </Label>
            {source === "" && (
              <Button
                type="button"
                variant="ghost"
                className={cn("min-h-touch min-w-touch px-2 text-xs", muted, actionSkin)}
                onClick={() => {
                  editSource(SQL_EXAMPLE);
                  inputRef.current?.focus();
                }}
              >
                Use example
              </Button>
            )}
          </div>
          <Textarea
            ref={inputRef}
            id={`${id}-input`}
            aria-describedby={`${id}-scope ${id}-feedback`}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            aria-invalid={isError}
            value={source}
            onChange={(event) => editSource(event.target.value)}
            onPaste={(event) => {
              if (rejectBareCarriageReturn(event.clipboardData.getData("text/plain"))) {
                event.preventDefault();
              }
            }}
            onDrop={(event) => {
              if (rejectBareCarriageReturn(event.dataTransfer.getData("text/plain"))) {
                event.preventDefault();
              }
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                run("format");
              }
            }}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Paste or type a SQL statement"
            className={cn("resize-y font-mono text-base leading-6 md:text-sm", editorHeight,
              editorSkin, isPanel && "ring-offset-term-bg focus-visible:ring-term-accent")}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={isPanel ? "outline" : "default"}
              className={cn("min-h-touch min-w-touch px-3", actionSkin,
                isPanel && "border-term-accent text-term-accent")}
              onClick={() => run("format")}
            >
              Format SQL
            </Button>
            <Button
              type="button"
              variant="outline"
              className={cn("min-h-touch min-w-touch px-3", actionSkin)}
              onClick={() => run("check")}
            >
              Check SQL
            </Button>
            <kbd className={cn("hidden text-xs lg:inline", muted)}>Ctrl/⌘+Enter</kbd>
          </div>
          <p
            id={`${id}-feedback`}
            role="status"
            aria-atomic="true"
            className={cn("mt-2 text-sm leading-relaxed", isError
              ? (isPanel ? "text-term-red" : "text-destructive") : muted)}
          >
            {status}
          </p>
        </section>

        <section className={cn("min-w-0 border-t pt-2 md:border-t-0 md:pt-0", line)}>
          <h2 id={`${id}-output`} className="flex min-h-touch items-center text-sm font-semibold">
            Formatted SQL
          </h2>
          {output !== null ? (
            <pre
              aria-labelledby={`${id}-output`}
              tabIndex={0}
              className={cn(
                "max-h-80 overflow-auto whitespace-pre-wrap rounded-md border px-3 py-2",
                "font-mono text-sm leading-6 [overflow-wrap:anywhere]",
                line, editorHeight, isPanel ? "bg-term-surface" : "bg-muted/40",
              )}
            >
              <code>{output}</code>
            </pre>
          ) : (
            <p className={cn("rounded-md border px-3 py-2 text-sm leading-6 md:min-h-64",
              line, muted)}>
              Formatted SQL will appear here.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className={cn("min-h-touch min-w-touch px-3", actionSkin)}
              onClick={copyOutput}
              disabled={output === null}
            >
              <Copy aria-hidden="true" className="size-4" /> Copy
            </Button>
            <Button
              type="button"
              variant="outline"
              className={cn("min-h-touch min-w-touch px-3", actionSkin)}
              onClick={downloadOutput}
              disabled={output === null}
            >
              <Download aria-hidden="true" className="size-4" /> Download .sql
            </Button>
          </div>
        </section>
      </div>
      <p
        id={`${id}-scope`}
        className={cn("mt-3 border-t pt-3 text-xs leading-relaxed", line, muted)}
      >
        {SQL_SCOPE}
      </p>
    </div>
  );
}
