"use client";

import { useId, useRef, useState } from "react";
import { Copy, Download, type LucideIcon } from "lucide-react";

import { downloadAsFile } from "@/lib/base64/download";
import { copyToClipboard } from "@/lib/clipboard";
import { getUserFriendlyError, logError } from "@/lib/error-handler";
import {
  checkSql, formatSql, SQL_CHECKED, SQL_EXAMPLE, SQL_SCOPE,
} from "@/lib/sql/format-sql";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/use-toast";

const EDITOR_LIMIT = 100_000;
let terminalDraft = "";

type Feedback = ReturnType<typeof checkSql> | ReturnType<typeof formatSql>;

function ResultAction({
  icon: Icon, label, disabled, onClick,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const button = (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="min-h-touch min-w-touch"
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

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
      if (!isPanel) toast({ title: "Download started" });
    } catch (error) {
      const details = getUserFriendlyError(error);
      logError(error, { context: "sql/export" });
      toast({ title: details.title, description: details.message, variant: "destructive" });
    }
  }

  const isError = feedback?.kind === "error";
  const status = !feedback ? (isPanel ? "Editing input. Format to create copyable output." : "")
    : feedback.kind === "formatted"
      ? `${feedback.changed ? "Formatted." : "Already formatted; text unchanged."} ${SQL_CHECKED}`
    : feedback.kind === "checked" ? SQL_CHECKED
    : feedback.kind === "unchecked"
      ? (isPanel || !feedback.message.startsWith("Statement form not checked.")
        ? `Not checked. ${feedback.message}`
        : feedback.message.replace(` ${SQL_SCOPE}`, ""))
    : feedback.message;
  const muted = isPanel ? "text-term-muted" : "text-muted-foreground";
  const line = isPanel ? "border-term-surface2" : "border-border";
  const editorSkin = isPanel
    ? "border-term-surface2 bg-term-bg text-term-fg placeholder:text-term-muted"
    : "border-input bg-background text-foreground";
  const actionSkin = isPanel
    ? "border-term-surface2 bg-term-bg text-term-fg hover:bg-term-surface hover:text-term-fg"
    : "";
  const editorHeight = isPanel
    ? "min-h-36 sm:min-h-48 md:min-h-64 [@media(max-height:480px)]:min-h-32"
    : "min-h-32 md:min-h-56 lg:min-h-[clamp(16rem,35vh,26rem)] "
      + "[@media(max-height:480px)]:min-h-32";
  const feedbackAfterOutput = !isPanel && output !== null;
  const editorHeaderGap = !isPanel && ("mb-1.5 "
    + "[@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:mb-0.5");
  const feedbackRow = (
    <p
      {...(isPanel ? { id: `${id}-feedback`, role: "status", "aria-atomic": true }
        : { "aria-hidden": true })}
      className={cn(
        "mt-2 leading-relaxed",
        isPanel || isError ? "text-sm" : "text-xs empty:sr-only",
        isError ? (isPanel ? "text-term-red" : "text-destructive") : muted,
      )}
    >
      {status}
    </p>
  );

  const editor = (
    <div className={cn(
      "grid min-w-0 md:grid-cols-2",
      isPanel ? "mt-3 gap-4 border-t border-term-surface2 pt-3 md:gap-5"
        : "items-start gap-2 px-3 py-2 sm:gap-4 sm:px-5 "
          + "[@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:grid-cols-2 "
          + "[@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:py-1",
    )}>
      <section className="min-w-0">
        {!isPanel && (
          <p id={`${id}-feedback`} role="status" aria-atomic="true" className="sr-only">
            {status}
          </p>
        )}
        <div className={cn(
          "flex min-h-touch items-center justify-between gap-2",
          editorHeaderGap,
        )}>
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
            editorSkin, isPanel
              ? "ring-offset-term-bg focus-visible:ring-term-accent"
              : "aria-[invalid=true]:border-destructive")}
        />
        <div className={cn(
          "mt-2 flex flex-wrap items-center gap-2",
          !isPanel && "[@media(min-width:620px)_and_(orientation:landscape)_and_(max-height:480px)]:mt-1",
        )}>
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
          {isPanel && (
            <kbd className={cn("hidden text-xs lg:inline", muted)}>Ctrl/⌘+Enter</kbd>
          )}
        </div>
        {!feedbackAfterOutput && feedbackRow}
      </section>

      <section className={cn(
        "min-w-0",
        isPanel && "border-t border-term-surface2 pt-2 md:border-t-0 md:pt-0",
      )}>
        <div className={cn(
          "flex min-h-touch items-center justify-between gap-2",
          editorHeaderGap,
        )}>
          <h2 id={`${id}-output`} className="text-sm font-semibold">Formatted SQL</h2>
          {!isPanel && (
            <div role="group" aria-label="Result actions" className="flex items-center gap-1">
              <ResultAction
                icon={Copy}
                label="Copy formatted SQL"
                disabled={output === null}
                onClick={copyOutput}
              />
              <ResultAction
                icon={Download}
                label="Download .sql"
                disabled={output === null}
                onClick={downloadOutput}
              />
            </div>
          )}
        </div>
        {output !== null ? (
          <pre
            aria-labelledby={`${id}-output`}
            tabIndex={0}
            className={cn(
              "overflow-auto whitespace-pre-wrap rounded-md border px-3 py-2",
              "font-mono leading-6 [overflow-wrap:anywhere]",
              line, editorHeight, isPanel ? "max-h-80 bg-term-surface text-sm"
                : "max-h-[max(24rem,70dvh)] bg-muted/30 text-base md:text-sm",
            )}
          >
            <code>{output}</code>
          </pre>
        ) : (
          <p className={cn("rounded-md border px-3 py-2 text-sm leading-6",
            line, muted, isPanel ? "md:min-h-64" : "bg-muted/30 md:min-h-56")}>
            {isPanel ? "Formatted SQL will appear here." : "Result appears here…"}
          </p>
        )}
        {feedbackAfterOutput && feedbackRow}
        {isPanel && (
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
        )}
      </section>
    </div>
  );

  if (isPanel) {
    return (
      <div className="mx-auto max-w-5xl font-mono">
        <p className={cn("text-sm leading-relaxed", muted)}>
          Format one statement at a time. Nothing is sent or run.
        </p>
        {editor}
        <p
          id={`${id}-scope`}
          className={cn("mt-3 border-t pt-3 text-xs leading-relaxed", line, muted)}
        >
          {SQL_SCOPE}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-4 pt-[4.75rem] sm:space-y-5 lg:pt-20
      [@media(orientation:landscape)_and_(max-height:480px)]:space-y-2
      [@media(orientation:landscape)_and_(max-height:480px)]:pt-12">
      <ToolWorkspaceHeading title="SQL Formatter">Format SQL without running it.</ToolWorkspaceHeading>
      <Card className="min-w-0">
        {editor}
        <footer className={cn(
          "flex items-baseline gap-4 border-t px-3 py-2",
          "rounded-b-lg bg-muted/30 text-xs leading-relaxed text-muted-foreground sm:px-5",
        )}>
          <p id={`${id}-scope`} className="flex-1">{SQL_SCOPE}</p>
          <p className="hidden shrink-0 sm:block"><kbd>Ctrl/⌘ + Enter</kbd> to format</p>
        </footer>
      </Card>
    </div>
  );
}
