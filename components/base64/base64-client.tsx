"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Binary } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { getUserFriendlyError, logError } from "@/lib/error-handler";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { cn } from "@/lib/utils";
import {
  downloadAsFile,
  FileTooLargeError,
  readFileAsBytes,
  sniffImageMime,
  type Base64InputType,
  type Base64Mode,
  type Base64Options,
  type Base64Status,
} from "@/lib/base64";
import { convertBase64, type Base64Conversion } from "@/lib/base64/convert";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/animations/variants";
import { useReducedMotion } from "@/lib/animations/hooks";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { Base64Choice } from "./base64-choice";
import { Base64Input } from "./base64-input";
import { Base64OptionsRow } from "./base64-options";
import { Base64Output } from "./base64-output";
import { Base64StatusFooter } from "./base64-status-footer";
import { Base64ImagePreview } from "./base64-image-preview";
import { Base64HexPanel } from "./base64-hex-panel";

const DEBOUNCE_MS = 150;
const MODES = [["encode", "Encode"], ["decode", "Decode"]] as const;
const SOURCES = [["text", "Text"], ["file", "File"]] as const;

type FileState = { name: string; bytes: Uint8Array } | null;

function byteLength(value: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
}

type Base64ClientVariant = "page" | "panel";

interface Base64ClientProps {
  variant?: Base64ClientVariant;
}

export function Base64Client({ variant = "page" }: Base64ClientProps) {
  const compact = variant === "panel";
  const [mode, setMode] = useState<Base64Mode>("encode");
  const [inputType, setInputType] = useState<Base64InputType>("text");
  const [textInput, setTextInput] = useState("");
  const [fileInput, setFileInput] = useState<FileState>(null);
  const [options, setOptions] = useState<Base64Options>({
    urlSafe: false,
    wrap76: false,
  });
  const [readingFile, setReadingFile] = useState(false);
  const fileReadId = useRef(0);
  const request = useMemo(() => ({
    mode,
    source: inputType === "text" ? textInput : fileInput?.bytes ?? null,
    options,
  }), [mode, inputType, textInput, fileInput, options]);
  const [settled, setSettled] = useState<{
    request: typeof request;
    result: Base64Conversion | Extract<Base64Status, { kind: "error" }>;
  } | null>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const focusAfterSwap = useRef(false);

  const { toast } = useToast();
  const focusSource = useCallback(() => {
    sourceRef.current?.querySelector<HTMLElement>("[data-base64-source]")?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!focusAfterSwap.current) return;
    focusAfterSwap.current = false;
    focusSource();
  }, [mode, focusSource]);

  useEffect(() => {
    useToolSettings.getState().updateToolUsage("base64");
  }, []);

  const clearFile = useCallback(() => {
    fileReadId.current += 1;
    setReadingFile(false);
    setFileInput(null);
    setSettled(null);
  }, []);

  const handleTextChange = useCallback((next: string) => {
    setTextInput(next);
    if (next === "") setSettled(null);
  }, []);

  const handleFile = useCallback(async (raw: File) => {
    const id = ++fileReadId.current;
    setReadingFile(true);
    try {
      const bytes = await readFileAsBytes(raw);
      if (fileReadId.current === id) setFileInput({ name: raw.name, bytes });
    } catch (error) {
      if (fileReadId.current !== id) return;
      if (error instanceof FileTooLargeError) {
        toast({ title: "File too large", description: error.message, variant: "destructive" });
      } else {
        const details = getUserFriendlyError(error);
        toast({ title: details.title, description: details.message, variant: "destructive" });
        logError(error, { context: "base64/file-drop" });
      }
    } finally {
      if (fileReadId.current === id) setReadingFile(false);
    }
  }, [toast]);

  useLayoutEffect(() => {
    return () => { fileReadId.current += 1; };
  }, []);

  useEffect(() => {
    if (request.source === "" || request.source === null) return;
    const timer = window.setTimeout(() => {
      try {
        const result = convertBase64(request.mode, request.source, request.options);
        setSettled({ request, result });
      } catch (error) {
        const details = getUserFriendlyError(error);
        setSettled({ request, result: { kind: "error", message: details.message } });
        logError(error, { context: "base64/convert" });
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [request]);

  const current = !readingFile && settled?.request === request ? settled.result : null;
  const status: Base64Status = current ?? (
    readingFile
      ? { kind: "pending", message: "Reading file…" }
      : request.source === "" || request.source === null
        ? { kind: "idle" }
        : { kind: "pending", message: "Converting…" }
  );
  const output = current?.kind === "valid" ? current.text : "";
  const decodedBytes = current?.kind === "valid" ? current.decodedBytes : null;
  const downloadContent = decodedBytes ?? output;

  const handleCopy = useCallback(async () => {
    if (output.length === 0) return;
    const result = await copyToClipboard(output);
    toast(
      result.success
        ? { title: "Copied" }
        : {
            title: "Copy failed",
            description: result.error,
            variant: "destructive",
          },
    );
  }, [output, toast]);

  const handleDownload = useCallback(() => {
    if (downloadContent.length === 0) return;
    const filename =
      mode === "encode"
        ? inputType === "file" && fileInput
          ? `${fileInput.name}.base64.txt`
          : "encoded.txt"
        : "decoded.bin";
    const mime = mode === "encode" ? "text/plain" : "application/octet-stream";
    try {
      downloadAsFile(downloadContent, filename, mime);
    } catch (error) {
      const details = getUserFriendlyError(error);
      toast({
        title: details.title,
        description: details.message,
        variant: "destructive",
      });
      logError(error, { context: "base64/download" });
    }
  }, [downloadContent, mode, inputType, fileInput, toast]);

  const handleSwap = useCallback(() => {
    if (output.length === 0) return;
    focusAfterSwap.current = true;
    setMode((m) => (m === "encode" ? "decode" : "encode"));
    setInputType("text");
    setTextInput(output);
    clearFile();
  }, [output, clearFile]);

  const handleClear = useCallback(() => {
    setTextInput("");
    clearFile();
    focusSource();
  }, [clearFile, focusSource]);

  const handleInputTypeChange = useCallback(
    (next: Base64InputType) => {
      setInputType(next);
      if (next === "text") clearFile();
      else setTextInput("");
    },
    [clearFile],
  );

  const inputBytes =
    status.kind === "valid"
      ? status.inputBytes
      : inputType === "text"
        ? byteLength(textInput)
        : fileInput?.bytes.length ?? 0;
  const outputBytes =
    status.kind === "valid" ? status.outputBytes : output.length;

  const imageMime = useMemo(() => {
    if (mode !== "decode" || !decodedBytes) return null;
    return sniffImageMime(decodedBytes);
  }, [mode, decodedBytes]);

  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void handleCopy();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleCopy]);

  const reduceMotion = useReducedMotion();
  const containerVariants = reduceMotion ? {} : staggerContainer;
  const itemVariants = reduceMotion ? {} : staggerItem;
  const headerVariants = reduceMotion ? {} : fadeInUp;

  const workspace = (
    <Card className={cn(
      "min-w-0",
      compact && "rounded-none border-x-0 border-term-surface2 bg-term-bg"
        + " font-mono text-term-fg shadow-none",
    )}>
      <div className={cn(
        "grid grid-cols-2 items-end gap-x-3 border-b px-3 pt-3",
        compact
          ? "border-term-surface2 bg-term-surface sm:grid-cols-[9rem_8rem_1fr] sm:pb-2"
          : "border-border px-4 sm:px-6 md:grid-cols-[11rem_10rem_1fr] md:py-4",
      )}>
        <Base64Choice
          label="Direction"
          name="base64-direction"
          choices={MODES}
          value={mode}
          onChange={setMode}
          compact={compact}
        />
        <Base64Choice
          label="Source"
          name="base64-source"
          choices={SOURCES}
          value={inputType}
          onChange={handleInputTypeChange}
          compact={compact}
        />
        <div className={cn(
          "col-span-2",
          compact ? "sm:col-span-1 sm:pb-0.5" : "md:col-span-1 md:pb-1",
        )}>
          <Base64OptionsRow mode={mode} options={options} onChange={setOptions} compact={compact} />
        </div>
      </div>
      <div className={cn(
        "grid min-w-0 items-start gap-4 px-3 py-3",
        compact ? "gap-3" : "px-4 py-4 sm:px-6 sm:py-5 md:grid-cols-2",
      )}>
        <div ref={sourceRef} className="min-w-0">
          <Base64Input
            mode={mode}
            inputType={inputType}
            textValue={textInput}
            onTextChange={handleTextChange}
            file={fileInput}
            onFile={handleFile}
            onClearFile={clearFile}
            invalid={status.kind === "invalid"}
            compact={compact}
          />
        </div>
        <Base64Output
          mode={mode}
          output={output}
          canDownload={downloadContent.length > 0}
          status={status}
          onCopy={handleCopy}
          onDownload={handleDownload}
          onSwap={handleSwap}
          onClear={handleClear}
          compact={compact}
        />
      </div>
      {mode === "decode" && decodedBytes && (
        <div className={cn("min-w-0 space-y-2 px-3 pb-3", !compact && "px-4 sm:px-6")}>
          {imageMime && <Base64ImagePreview bytes={decodedBytes} mime={imageMime} />}
          <Base64HexPanel bytes={decodedBytes} />
          <p className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}>
            Download saves the original bytes, not the text preview.
          </p>
        </div>
      )}
      <div className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-3 py-2 text-xs",
        compact
          ? "border-term-surface2 bg-term-surface text-term-muted"
          : "border-border bg-muted/30 px-4 text-muted-foreground sm:px-6",
      )}>
        <Base64StatusFooter inputBytes={inputBytes} outputBytes={outputBytes} />
        <p><kbd className="font-mono">Ctrl/⌘ + Enter</kbd> to copy</p>
      </div>
    </Card>
  );

  if (compact) {
    return (
      <div className="min-w-0 space-y-3">
        <div className="space-y-1 font-mono text-xs leading-relaxed text-term-muted">
          <p>Use this workspace for files, long input or text you want out of scrollback.</p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <span>Quick encode <code className="text-term-fg">/base64 hello</code></span>
            <span>Decode <code className="text-term-fg">/base64 -d aGk=</code></span>
          </p>
        </div>
        {workspace}
      </div>
    );
  }

  return (
    <motion.div
      className="container max-w-4xl space-y-6 px-4 pb-12 pt-24 sm:px-6 sm:pt-28"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      <motion.div
        className="space-y-2"
        variants={headerVariants}
      >
        <p
          className="flex items-center gap-2
            text-xs font-[500] uppercase tracking-wider text-primary"
        >
          <Binary className="size-4" aria-hidden="true" />
          Developer tools
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Base64 Encoder &amp; Decoder
        </h1>
        <p className="text-base text-muted-foreground">
          Convert text or files, choose a Base64 format, and preview decoded images.
        </p>
        <p className="text-xs text-muted-foreground">
          All processing happens locally in your browser
        </p>
      </motion.div>
      <motion.div variants={itemVariants}>{workspace}</motion.div>
    </motion.div>
  );
}
