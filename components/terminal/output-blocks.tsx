"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/regex-tester/copy-button";
import type { OutputBlock } from "@/lib/terminal/types";

/** How long the Copy button shows "Copied" after a successful copy. */
const COPIED_RESET_MS = 2000;

/**
 * The secret block — the only way a password renders in the terminal. The
 * value is length-matched bullets until Reveal; the element holding the
 * text (dots or plaintext) carries the Sentry-mask hooks. Sentry is retired
 * (issue #105), so the hooks are inert today but stay in place so session
 * replay keeps masking this text if Sentry is ever restored.
 */
function SecretBlock({ secret }: { secret: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [copying, setCopying] = useState(false);
  const copyRef = useRef<HTMLButtonElement>(null);
  const copiedResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedResetRef.current) clearTimeout(copiedResetRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (copying) return;
    setCopying(true);
    setCopyFailed(false);
    setCopied(false);
    const result = await copyToClipboard(secret);
    if (!copyRef.current) return;
    setCopying(false);
    if (!result.success) {
      setCopyFailed(true);
      return;
    }
    setCopied(true);
    if (copiedResetRef.current) clearTimeout(copiedResetRef.current);
    copiedResetRef.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
  };

  return (
    <div className="space-y-2">
      <span
        data-sentry-mask
        data-sentry-block
        className="sentry-mask block whitespace-pre-wrap break-all font-mono text-sm tracking-widest text-term-fg"
      >
        {revealed ? secret : "•".repeat(secret.length)}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={revealed}
          onClick={() => setRevealed((previous) => !previous)}
          className="flex min-h-touch min-w-[7.5ch] items-center justify-center rounded-md border border-term-surface2 px-3 font-mono text-sm text-term-muted hover:bg-term-surface2 hover:text-term-fg"
        >
          {revealed ? "Hide" : "Reveal"}
        </button>
        <button
          ref={copyRef}
          type="button"
          aria-disabled={copying}
          onClick={handleCopy}
          className={cn(
            "flex min-h-touch min-w-[7.5ch] items-center justify-center rounded-md border border-term-surface2 px-3 font-mono text-sm hover:bg-term-surface2",
            copied ? "text-term-green" : "text-term-muted hover:text-term-fg",
          )}
        >
          {copying ? "Copying…" : copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p role="status" className={cn("font-mono text-sm text-term-red", !copyFailed && "sr-only")}>
        {copyFailed ? "Copy failed. Allow clipboard access and retry." : copied ? "Copied." : ""}
      </p>
    </div>
  );
}

/**
 * Splits a kv value's trailing status (" · live" / " · coming soon") into a
 * no-wrap span so the status never wraps alone, orphaned from the summary it
 * qualifies. Values without the suffix render unchanged.
 */
function renderValue(value: string): ReactNode {
  if (!value.endsWith(" · live") && !value.endsWith(" · coming soon")) {
    return value;
  }
  const separator = value.lastIndexOf(" · ");
  const summary = value.slice(0, separator);
  const status = value.slice(separator + " · ".length);
  return (
    <>
      {summary}
      <span className="whitespace-nowrap">{" · " + status}</span>
    </>
  );
}

type RunExample = (input: string) => void;

function SingleBlock({ block, onRun }: { block: OutputBlock; onRun: RunExample }) {
  switch (block.type) {
    case "text":
      return (
        <p className={cn(
          "whitespace-pre-wrap break-words font-mono text-sm leading-6 text-term-fg",
          "only-of-type:text-[var(--term-result)]",
        )}>
          {block.text}
        </p>
      );
    case "error":
      return (
        <p className="whitespace-pre-wrap break-words font-mono text-sm leading-6 text-term-red">
          {block.text}
        </p>
      );
    case "kv":
      // Shared key column at sm+ so /help categories and the theme list all
      // align their values to one grid line without squeezing mobile values.
      return (
        <div
          className={cn(
            "grid grid-cols-[minmax(0,40%)_minmax(0,1fr)] gap-x-4 gap-y-2",
            "font-mono text-sm leading-6 sm:grid-cols-[13rem_minmax(0,1fr)]",
          )}
        >
          {block.entries.map((entry, index) => entry.copyText !== undefined ? (
            <div
              key={index}
              className="col-span-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2
                sm:grid-cols-[13rem_minmax(0,1fr)_auto] sm:gap-x-4"
            >
              <span className="text-term-accent [overflow-wrap:anywhere]">{entry.key}</span>
              <span className="select-all text-term-fg [overflow-wrap:anywhere]">
                {entry.value}
              </span>
              <CopyButton
                label={entry.key}
                text={entry.copyText}
                className="col-start-2 row-span-2 row-start-1 border-none bg-transparent
                  text-term-muted hover:bg-term-surface2 hover:text-term-fg
                  focus-visible:ring-term-accent sm:col-start-3 sm:row-span-1"
              />
            </div>
          ) : (
            <div key={index} className="contents">
              <span className={cn(
                "text-term-accent [overflow-wrap:anywhere]",
                entry.href && "self-center",
              )}>
                {entry.key}
              </span>
              {entry.href ? (
                <a
                  href={entry.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex min-h-touch items-center gap-1.5 justify-self-start",
                    "text-term-fg hover:text-term-accent",
                  )}
                >
                  <span className="underline underline-offset-4">{entry.value}</span>
                  <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <span className="min-w-0 break-words text-term-muted">
                  {renderValue(entry.value)}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    case "code":
      return (
        <pre className="overflow-x-auto rounded-md border border-term-surface2 bg-term-surface p-3 font-mono text-sm text-term-fg">
          <code className="whitespace-pre">{block.code}</code>
        </pre>
      );
    case "list":
      if (block.runnable) {
        return (
          <ul className="space-y-0.5 font-mono text-sm">
            {block.items.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onRun(item)}
                  className={cn(
                    "min-h-touch w-full rounded-md px-2 text-left [overflow-wrap:anywhere]",
                    "text-[var(--term-strong)] hover:bg-[var(--term-low)]",
                  )}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        );
      }
      return (
        <ul
          className={cn(
            "list-disc space-y-1 break-words pl-5 font-mono text-sm leading-6",
            "text-term-fg marker:text-term-muted",
          )}
        >
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case "secret":
      return <SecretBlock secret={block.secret} />;
  }
}

/** Renders a command result's output blocks in the scrollback. */
export function OutputBlocks({ blocks, onRun }: {
  blocks: readonly OutputBlock[];
  onRun: RunExample;
}) {
  return (
    <div className="space-y-2">
      {blocks.map((block, index) => (
        <SingleBlock key={index} block={block} onRun={onRun} />
      ))}
    </div>
  );
}
