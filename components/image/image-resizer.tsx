"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ScanLine, Upload } from "lucide-react";
import { logError } from "@/lib/error-handler";
import {
  CLIPBOARD_IMAGE_FORMAT,
  copyImageToClipboard,
  downloadImage,
  editDimensions,
  encodeImage,
  isImageClipboardSupported,
  MAX_IMAGE_EDGE,
  MAX_IMAGE_PIXELS,
  validateDimensions,
} from "@/lib/image/image-utils";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { ImageControls, type ExportStatus } from "./image-controls";
import { ImagePreview } from "./image-preview";
import type { ImageDimensions, ImageOptions } from "@/lib/image/types";

export type ImageResizerVariant = "page" | "panel";

interface ImageResizerClientProps {
  variant?: ImageResizerVariant;
}

type UploadState =
  | { status: "empty" | "loading" }
  | { status: "error"; message: string }
  | {
    status: "ready";
    image: HTMLImageElement;
    name: string;
    bytes: number;
    size: ImageDimensions;
  };

const EMPTY_DIMENSIONS = { width: "", height: "" };
const COPIED_RESET_MS = 2000;
const EDGE_LIMIT = MAX_IMAGE_EDGE.toLocaleString("en-US");
const PIXEL_LIMIT = MAX_IMAGE_PIXELS.toLocaleString("en-US");

export function ImageResizerClient({ variant = "page" }: ImageResizerClientProps) {
  const panel = variant === "panel";
  const [upload, setUpload] = useState<UploadState>({ status: "empty" });
  const [draft, setDraft] = useState(EMPTY_DIMENSIONS);
  const [estimatedSize, setEstimatedSize] = useState<number | "unavailable" | null>(null);
  const [isLocked, setIsLocked] = useState(true);
  const [options, setOptions] = useState<ImageOptions>({ format: "image/jpeg", quality: 80 });
  const [exportStatus, setExportStatus] = useState<ExportStatus>("idle");

  const uploadUrl = useRef<string | null>(null);
  const outputRevision = useRef(0);
  const copiedTimer = useRef<number | null>(null);
  const source = upload.status === "ready" ? upload : null;
  const { dimensions, invalidWidth, invalidHeight, tooManyPixels } = useMemo(
    () => validateDimensions(draft),
    [draft],
  );

  function clearCopiedTimer(): void {
    if (copiedTimer.current !== null) {
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = null;
    }
  }

  useEffect(() => () => {
    outputRevision.current += 1;
    clearCopiedTimer();
    if (uploadUrl.current) URL.revokeObjectURL(uploadUrl.current);
    uploadUrl.current = null;
  }, []);

  useEffect(() => {
    if (!source || !dimensions) return;

    const revision = outputRevision.current;
    const timer = window.setTimeout(async () => {
      try {
        const blob = await encodeImage(source.image, dimensions, options);
        if (revision === outputRevision.current) setEstimatedSize(blob.size);
      } catch {
        if (revision === outputRevision.current) setEstimatedSize("unavailable");
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [source, dimensions, options]);

  function invalidateOutput(): void {
    outputRevision.current += 1;
    clearCopiedTimer();
    setEstimatedSize(null);
    setExportStatus("idle");
  }

  function resetDimensions({ width, height }: ImageDimensions): void {
    setDraft({ width: String(width), height: String(height) });
  }

  async function loadFile(file: File): Promise<void> {
    invalidateOutput();
    if (uploadUrl.current) URL.revokeObjectURL(uploadUrl.current);
    uploadUrl.current = null;
    setDraft(EMPTY_DIMENSIONS);
    setUpload({ status: "loading" });

    if (file.type && !file.type.startsWith("image/")) {
      setUpload({
        status: "error",
        message: "Invalid file type. Choose a JPEG, PNG or WebP image.",
      });
      return;
    }

    let url: string | null = null;
    try {
      url = URL.createObjectURL(file);
      uploadUrl.current = url;
      const image = new Image();
      image.src = url;
      await image.decode();
      if (uploadUrl.current !== url) return;

      const size = { width: image.naturalWidth, height: image.naturalHeight };
      if (!size.width || !size.height) throw new Error("Decoded image has no dimensions");

      resetDimensions(size);
      setUpload({ status: "ready", image, name: file.name, bytes: file.size, size });
    } catch {
      if (uploadUrl.current !== url) return;
      if (url) URL.revokeObjectURL(url);
      uploadUrl.current = null;
      setUpload({ status: "error", message: "Could not decode this image. Choose another file." });
    }
  }

  async function handleDownload(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!source || !dimensions || exportStatus === "encoding" || exportStatus === "copying") {
      return;
    }

    clearCopiedTimer();
    const revision = outputRevision.current;
    setExportStatus("encoding");
    try {
      const blob = await encodeImage(source.image, dimensions, options);
      if (revision !== outputRevision.current) return;

      downloadImage(blob, options);
      setExportStatus("requested");
    } catch (error) {
      if (revision !== outputRevision.current) return;
      setExportStatus("error");
      logError(error, { context: "Image Resizer export" });
    }
  }

  async function handleCopy(): Promise<void> {
    if (!source || !dimensions || exportStatus === "encoding" || exportStatus === "copying") {
      return;
    }

    clearCopiedTimer();
    if (!isImageClipboardSupported()) {
      setExportStatus("copy-unsupported");
      return;
    }

    const revision = outputRevision.current;
    setExportStatus("copying");
    try {
      await copyImageToClipboard(() =>
        encodeImage(source.image, dimensions, { format: CLIPBOARD_IMAGE_FORMAT, quality: 100 }),
      );
      if (revision !== outputRevision.current) return;

      setExportStatus("copied");
      copiedTimer.current = window.setTimeout(() => {
        copiedTimer.current = null;
        if (revision === outputRevision.current) {
          setExportStatus((current) => (current === "copied" ? "idle" : current));
        }
      }, COPIED_RESET_MS);
    } catch (error) {
      if (revision !== outputRevision.current) return;
      setExportStatus("copy-error");
      logError(error, { context: "Image Resizer clipboard copy" });
    }
  }

  let dimensionError = "";
  if (source && (invalidWidth || invalidHeight)) {
    dimensionError = `Enter whole pixel values from 1 to ${EDGE_LIMIT}.`;
  } else if (source && tooManyPixels) {
    dimensionError = `Reduce width or height to stay within ${PIXEL_LIMIT} pixels.`;
  }

  const uploadControl = (
    <label className={cn(
      "relative flex min-h-touch min-w-0 cursor-pointer items-center gap-3 rounded-md border",
      "focus-within:ring-2 focus-within:ring-offset-2",
      panel
        ? "px-3 border-term-surface2 bg-term-surface hover:bg-term-surface2"
        : "px-4 py-3 border-dashed border-input bg-background hover:bg-muted",
      panel
        ? "focus-within:ring-[var(--term-strong)] focus-within:ring-offset-term-bg"
        : "focus-within:ring-ring focus-within:ring-offset-background",
    )}>
      <input
        type="file"
        accept="image/*"
        aria-label={source ? "Replace image" : "Choose image"}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void loadFile(file);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <Upload aria-hidden="true" className={cn(
        "size-4 shrink-0",
        panel ? "text-[var(--term-strong)]" : "text-primary",
      )} />
      <span className={cn("min-w-0 text-sm", !panel && "font-medium")}>
        {source ? "Replace image" : "Choose image"}
        {" "}
        <span className={cn("text-xs", panel ? "text-term-muted" : "text-muted-foreground")}>
          or drag and drop
        </span>
      </span>
    </label>
  );

  const sourceInfo = (
    <div
      role="status"
      aria-atomic="true"
      className={cn(
        "min-w-0 break-words text-xs",
        panel ? "text-term-muted" : "text-muted-foreground",
        upload.status === "error" && (panel ? "text-term-red" : "text-destructive"),
      )}
    >
      {upload.status === "ready" ? (
        <>
          <span className={cn("font-medium", panel ? "text-term-fg" : "text-foreground")}>
            {upload.name}
          </span>
          <span> · {upload.size.width} × {upload.size.height} px</span>
        </>
      ) : upload.status === "error" ? upload.message
        : upload.status === "loading" ? "Reading selected file…"
        : "Supports JPEG, PNG, WebP"}
    </div>
  );

  const preview = (
    <ImagePreview
      image={source?.image.src ?? null}
      loading={upload.status === "loading"}
      panel={panel}
    />
  );

  const controls = (
    <ImageControls
      panel={panel}
      dimensions={draft}
      options={options}
      isLocked={isLocked}
      originalByteSize={source?.bytes ?? null}
      estimatedByteSize={estimatedSize}
      dimensionError={dimensionError}
      invalidWidth={!!source && (invalidWidth || tooManyPixels)}
      invalidHeight={!!source && (invalidHeight || tooManyPixels)}
      hasImage={!!source}
      canDownload={!!source && !!dimensions}
      exportStatus={exportStatus}
      onDimensionChange={(axis, value) => {
        if (!source) return;
        invalidateOutput();
        setDraft((current) => editDimensions(current, axis, value, source.size, isLocked));
      }}
      onLockChange={setIsLocked}
      onOptionsChange={(changes) => {
        invalidateOutput();
        setOptions((current) => ({ ...current, ...changes }));
      }}
      onCopy={() => void handleCopy()}
      onReset={() => {
        if (!source) return;
        invalidateOutput();
        resetDimensions(source.size);
      }}
    />
  );

  if (panel) {
    return (
      <form
        noValidate
        onSubmit={handleDownload}
        className="grid min-w-0 grid-cols-[minmax(0,1fr)_5.5rem] gap-x-3 gap-y-2 font-mono
          sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] sm:gap-x-5"
      >
        <div className="col-span-2 min-w-0 sm:col-span-1">{uploadControl}</div>
        <div className="col-start-1 row-start-2 min-w-0 self-center sm:col-start-2 sm:row-start-1">
          {sourceInfo}
        </div>
        <div className="col-start-2 row-start-2 min-w-0 space-y-1
          sm:border-t sm:border-term-surface2 sm:pt-2"
        >
          <p className="sr-only text-xs text-term-muted sm:not-sr-only">Preview</p>
          {preview}
        </div>
        <div className="col-span-2 min-w-0 border-t border-term-surface2 pt-2
          sm:col-span-1 sm:col-start-1 sm:row-start-2"
        >
          {controls}
        </div>
        <p className="col-span-2 border-t border-term-surface2 py-2 text-xs text-term-muted">
          Enter in a size field to download. Files stay in this browser.
        </p>
      </form>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-4 pt-[4.75rem] sm:space-y-8 lg:pt-20">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase
          tracking-widest text-primary"
        >
          <ScanLine aria-hidden="true" className="size-4" />
          Image tools
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          Image Resizer
        </h1>
        <p className="text-base text-muted-foreground">
          Upload and resize your images with format options.
        </p>
      </header>
      <Card className="min-w-0 border-border bg-card p-4 sm:p-6">
        <form
          noValidate
          onSubmit={handleDownload}
          className="grid min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(16rem,1fr)]
            lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)] lg:gap-8"
        >
          <section className="min-w-0 space-y-3">
            <h2 className="!text-base !font-semibold !leading-6">Preview</h2>
            {uploadControl}
            {sourceInfo}
            {preview}
          </section>
          <section className="min-w-0 border-t border-border pt-4
            md:border-l md:border-t-0 md:pl-6 md:pt-0"
          >
            {controls}
          </section>
        </form>
      </Card>
    </div>
  );
}
