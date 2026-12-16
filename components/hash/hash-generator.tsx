"use client";

import { useEffect, useId, useRef, useState } from "react";
import { File as FileIcon, Hash, LockKeyhole, Type } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { getUserFriendlyError, logError } from "@/lib/error-handler";
import { createHashResult, hashAlgorithms, MAX_HASH_FILE_BYTES } from "@/lib/hash";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HashInput } from "./hash-input";
import { HashOutput, type CopyStatus } from "./hash-output";
import { HashSelector } from "./hash-selector";
import type { HashAlgorithm, HashResult } from "@/lib/hash";

interface HashGeneratorClientProps {
  variant?: "page" | "panel";
}

export function HashGeneratorClient({ variant = "page" }: HashGeneratorClientProps) {
  const panel = variant === "panel";
  const id = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const revision = useRef(0);
  const [source, setSource] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>(hashAlgorithms[0]);
  const [result, setResult] = useState<HashResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copying, setCopying] = useState(false);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);

  useEffect(() => () => {
    revision.current += 1;
  }, []);

  function invalidate() {
    revision.current += 1;
    setResult(null);
    setBusy(false);
    setError("");
    setCopyStatus(null);
  }

  async function generate() {
    if (busy) return;
    invalidate();
    const currentRevision = revision.current;
    if (source === "text" && text.length === 0) {
      setError("Enter text to hash.");
      textRef.current?.focus();
      return;
    }
    if (source === "file" && (!file || file.size > MAX_HASH_FILE_BYTES)) {
      setError(file ? "Choose a file of 32 MiB or less." : "Choose a file to hash.");
      fileRef.current?.focus();
      return;
    }

    try {
      if (source === "file" && file) {
        setBusy(true);
        const buffer = await file.arrayBuffer();
        if (revision.current !== currentRevision) return;
        setResult(createHashResult(new Uint8Array(buffer), algorithm));
      } else {
        setResult(createHashResult(text, algorithm));
      }
    } catch {
      if (revision.current !== currentRevision) return;
      const failure = new Error(
        source === "file" ? "Could not read file" : "Hash generation failed",
      );
      setError(source === "file"
        ? "Could not read this file. Choose it again or try another file."
        : getUserFriendlyError(failure).message);
      logError(failure, { context: "hash generation" });
    } finally {
      if (revision.current === currentRevision) setBusy(false);
    }
  }

  async function copy() {
    if (!result || copying) return;
    const currentRevision = revision.current;
    setCopying(true);
    setCopyStatus(null);
    const clipboard = await copyToClipboard(result.digest);
    setCopying(false);
    if (revision.current !== currentRevision) return;
    setCopyStatus(clipboard.success
      ? { message: `Copied ${result.algorithm.name} digest to the clipboard.` }
      : {
          message: "Copy failed. Select the digest to copy it manually or try again.",
          error: true,
        });
  }

  const generator = (
    <form
      className={cn("min-w-0", panel ? "space-y-4 font-mono text-sm" : "space-y-5")}
      onSubmit={(event) => {
        event.preventDefault();
        void generate();
      }}
      onKeyDown={(event) => {
        if (panel && event.key === "Enter" && (event.ctrlKey || event.metaKey)
          && !event.nativeEvent.isComposing && !event.defaultPrevented) {
          event.preventDefault();
          void generate();
        }
      }}
    >
      <div className="grid items-end gap-4 sm:grid-cols-2">
        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium">Source</legend>
          <div className="grid grid-cols-2 gap-1">
            {(["text", "file"] as const).map((choice) => {
              const Icon = choice === "text" ? Type : FileIcon;
              return (
                <label key={choice} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name={`${id}-source`}
                    value={choice}
                    checked={source === choice}
                    className="peer sr-only"
                    onChange={() => {
                      invalidate();
                      setSource(choice);
                    }}
                  />
                  <span className={cn(
                    "flex min-h-touch items-center justify-center gap-2 rounded-md border px-2",
                    "text-sm font-medium peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                    panel
                      ? "border-term-surface2 text-term-muted peer-checked:border-term-accent "
                        + "peer-checked:bg-term-bg peer-checked:text-term-accent "
                        + "peer-focus-visible:ring-term-accent"
                      : "text-muted-foreground peer-checked:bg-accent peer-checked:text-foreground",
                  )}>
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {choice === "text" ? "Text" : "File"}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <HashSelector
          panel={panel}
          selected={algorithm}
          onChange={(value) => {
            if (value.id === algorithm.id) return;
            invalidate();
            setAlgorithm(value);
          }}
        />
      </div>
      <HashInput
        source={source}
        text={text}
        textRef={textRef}
        fileRef={fileRef}
        onTextChange={(value) => {
          invalidate();
          setText(value);
        }}
        onFileChange={(selected) => {
          invalidate();
          setFile(selected);
        }}
        errorId={error ? `${id}-error` : undefined}
        panel={panel}
      />
      <p
        id={`${id}-error`}
        role="alert"
        className={cn("text-sm empty:hidden", panel ? "text-term-red" : "text-destructive")}
      >
        {error}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button
          type="submit"
          aria-disabled={busy}
          aria-keyshortcuts={panel ? "Control+Enter Meta+Enter" : undefined}
          className={cn(
            "min-h-touch",
            panel && [
              "bg-term-accent text-term-bg hover:bg-term-accent hover:brightness-90",
              "focus-visible:ring-term-accent",
            ],
          )}
        >
          {busy ? "Reading file…" : panel ? "Digest" : "Generate digest"}
        </Button>
        {panel ? (
          <span className="text-xs text-term-muted">
            <kbd>Ctrl/⌘</kbd> + <kbd>Enter</kbd> to digest
          </span>
        ) : source === "text" && text.length === 0 ? (
          <Button
            type="button"
            variant="ghost"
            className="min-h-touch"
            onClick={() => {
              invalidate();
              setText("hello");
              textRef.current?.focus();
            }}
          >
            Try “hello”
          </Button>
        ) : null}
        {busy && <span role="status" className="sr-only">Reading file…</span>}
      </div>
      <HashOutput
        result={result}
        copying={copying}
        copyStatus={copyStatus}
        onCopy={() => void copy()}
        panel={panel}
      />
    </form>
  );

  if (panel) {
    return (
      <div className="space-y-4">
        <div className="space-y-1 font-mono text-xs leading-relaxed text-term-muted">
          <p className="flex items-center gap-2 font-medium text-term-fg">
            <LockKeyhole aria-hidden="true" className="h-4 w-4 text-term-accent" />
            Private workspace
          </p>
          <p>Use this editor for sensitive text, files, and repeated edits. No command history.</p>
          <p>
            Public quick check: <code className="text-term-accent">/hash sha512 hello</code>
          </p>
        </div>
        <Card className="min-w-0 border-term-surface2 bg-term-surface p-3 sm:p-4">
          {generator}
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl space-y-6 px-4 pb-12 pt-24 sm:px-6">
      <header className="space-y-2 text-center sm:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Hash Generator
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Make a fingerprint of text or a file, then copy it to compare.
        </p>
        <p className="text-xs text-muted-foreground">
          All processing happens locally in your browser.
        </p>
      </header>
      <Card className="space-y-4 p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Hash aria-hidden="true" className="h-5 w-5 text-primary" />
          Create a digest
        </h2>
        {generator}
      </Card>
    </div>
  );
}
