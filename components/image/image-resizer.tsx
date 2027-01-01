"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactElement } from "react";
import { Upload } from "lucide-react";
import { logError } from "@/lib/error-handler";
import {
  CLIPBOARD_IMAGE_FORMAT,
  copyImageToClipboard,
  downloadImage,
  editDimensions,
  encodeImage,
  encodeToLimit,
  isImageClipboardSupported,
  MAX_IMAGE_EDGE,
  MAX_IMAGE_PIXELS,
  UnsupportedImageFormat,
  validateDimensions,
} from "@/lib/image/image-utils";
import { formatFileSize, parseLimitBytes, type FileSizeLimit } from "@/lib/image/size-limit";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { ImageControls, type ExportStatus } from "./image-controls";
import { ImagePreview } from "./image-preview";
import { SizeLimitControl, type LimitResult } from "./size-limit-control";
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

export function ImageResizerClient({ variant = "page" }: ImageResizerClientProps): ReactElement {
  const panel = variant === "panel";
  const [upload, setUpload] = useState<UploadState>({ status: "empty" });
  const [draft, setDraft] = useState(EMPTY_DIMENSIONS);
  const [estimatedSize, setEstimatedSize] = useState<number | "unavailable" | null>(null);
  const [isLocked, setIsLocked] = useState(true);
  const [options, setOptions] = useState<ImageOptions>({ format: "image/jpeg", quality: 80 });
  const [exportStatus, setExportStatus] = useState<ExportStatus>("idle");
  const [limitEnabled, setLimitEnabled] = useState(false);
  const [limit, setLimit] = useState<FileSizeLimit>({ value: "200", unit: "KB" });
  const [result, setResult] = useState<LimitResult | null>(null);

  const uploadUrl = useRef<string | null>(null);
  const outputRevision = useRef(0);
  const copiedTimer = useRef<number | null>(null);
  const source = upload.status === "ready" ? upload : null;
  const activeLimit = !panel && limitEnabled && options.format !== "image/png" ? limit : null;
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
    const limitBytes = activeLimit && parseLimitBytes(activeLimit);
    if (activeLimit && !limitBytes) return;

    const revision = outputRevision.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        if (limitBytes) {
          const output = await encodeToLimit(
            source.image, dimensions, options, limitBytes, controller.signal,
          );
          if (revision === outputRevision.current) setResult(output);
        } else {
          const blob = await encodeImage(source.image, dimensions, options);
          if (revision === outputRevision.current) setEstimatedSize(blob.size);
        }
      } catch (error) {
        if (revision !== outputRevision.current || controller.signal.aborted) return;
        if (activeLimit) {
          setResult({ status: error instanceof UnsupportedImageFormat ? "unsupported" : "error" });
        } else {
          setEstimatedSize("unavailable");
        }
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [source, dimensions, options, activeLimit]);

  function invalidateOutput(): void {
    outputRevision.current += 1;
    clearCopiedTimer();
    setEstimatedSize(null);
    setResult(null);
    setExportStatus("idle");
  }

  function resetDimensions({ width, height }: ImageDimensions): void {
    setDraft({ width: String(width), height: String(height) });
  }

  async function loadFile(file: File): Promise<void> {
    invalidateOutput();
    setOptions((current) => ({ ...current, centerCrop: false }));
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
    try {
      if (activeLimit) {
        const limitBytes = parseLimitBytes(activeLimit);
        if (result?.status !== "fits" || !limitBytes || result.blob.size > limitBytes) return;
        downloadImage(result.blob, options);
      } else {
        setExportStatus("encoding");
        const blob = await encodeImage(source.image, dimensions, options);
        if (revision !== outputRevision.current) return;
        downloadImage(blob, options);
      }
      setExportStatus("requested");
    } catch {
      if (revision !== outputRevision.current) return;
      setExportStatus("error");
      logError(new Error("Image export failed"), { context: "Image Resizer export" });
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
        encodeImage(source.image, dimensions, {
          ...options, format: CLIPBOARD_IMAGE_FORMAT, quality: 100,
        }),
      );
      if (revision !== outputRevision.current) return;

      setExportStatus("copied");
      copiedTimer.current = window.setTimeout(() => {
        copiedTimer.current = null;
        if (revision === outputRevision.current) {
          setExportStatus((current) => (current === "copied" ? "idle" : current));
        }
      }, COPIED_RESET_MS);
    } catch {
      if (revision !== outputRevision.current) return;
      setExportStatus("copy-error");
      logError(new Error("Clipboard write failed"), { context: "Image Resizer clipboard copy" });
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
        : cn("border-input bg-background px-3 hover:bg-muted", !source && "border-dashed"),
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
      {(!source || panel) && (
        <Upload aria-hidden="true" className={cn(
          "size-4 shrink-0",
          panel ? "text-[var(--term-strong)]" : "text-primary",
        )} />
      )}
      <span className={cn("min-w-0 text-sm", !panel && "!text-sm font-medium sm:!text-base")}>
        {source ? "Replace image" : "Choose image"}
        {" "}
        <span className={cn(
          "text-xs", panel ? "text-term-muted" : "text-muted-foreground",
          source && !panel && "sr-only",
        )}>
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
        panel ? "text-term-muted" : "font-mono text-muted-foreground",
        upload.status === "error" && (panel ? "text-term-red" : "text-destructive"),
      )}
    >
      {upload.status === "ready" ? (
        <>
          <span className={cn("font-medium", panel ? "text-term-fg" : "text-foreground")}>
            {upload.name}
          </span>
          <span> · {upload.size.width} × {upload.size.height} px</span>
          {!panel && <span> · {formatFileSize(upload.bytes)}</span>}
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
      dimensions={dimensions}
      centerCrop={!!options.centerCrop}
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
      canDownload={!!source && !!dimensions && (!activeLimit || result?.status === "fits")}
      exportStatus={exportStatus}
      onLimitToggle={(enabled) => {
        invalidateOutput();
        setLimitEnabled(enabled);
      }}
      limitControl={activeLimit && (
        <SizeLimitControl
          limit={activeLimit}
          result={result}
          dimensions={dimensions}
          format={options.format}
          onChange={(next) => {
            invalidateOutput();
            setLimit(next);
          }}
          onResize={(size) => {
            invalidateOutput();
            resetDimensions(size);
          }}
        />
      )}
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
        setOptions((current) => ({ ...current, centerCrop: false }));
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

  const outputBytes = result?.status === "fits" ? result.blob.size : estimatedSize;
  return (
    <div className="mx-auto max-w-5xl space-y-3 pb-4 pt-[4.75rem] sm:space-y-4 lg:pt-20
      [@media(orientation:landscape)_and_(max-height:480px)]:pt-12"
    >
      <ToolWorkspaceHeading title="Image Resizer">
        Resize images and limit file size.
      </ToolWorkspaceHeading>
      <Card className="min-w-0">
        <form
          noValidate
          onSubmit={handleDownload}
          className="grid min-w-0 gap-2 p-3 xs:p-4 sm:gap-5 sm:p-5 md:grid-cols-2 lg:gap-6"
        >
          <section className="min-w-0 space-y-2 sm:space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="!text-base !font-semibold !leading-6">Preview</h2>
              {uploadControl}
            </div>
            {preview}
            {sourceInfo}
          </section>
          {controls}
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t
          bg-muted px-3 py-3 font-mono text-xs text-muted-foreground sm:px-5"
        >
          <span className={cn(
            result?.status === "fits" && "text-emerald-700 dark:text-emerald-300",
          )}>
            {typeof outputBytes === "number" ? (
              <>● {outputBytes.toLocaleString("en-US")} bytes</>
            ) : "No output yet"}
          </span>
          <span>100% local</span>
        </div>
      </Card>
    </div>
  );
}
