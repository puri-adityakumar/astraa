"use client";

import { useId, type ReactElement } from "react";
import { Check, Copy, Download, Lock, RotateCcw, Unlock } from "lucide-react";
import { MAX_IMAGE_EDGE } from "@/lib/image/image-utils";
import { formatFileSize } from "@/lib/image/size-limit";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ExportChoices, FORMAT_NAMES, FormatSelector } from "./format-selector";
import type { ImageOptions } from "@/lib/image/types";

export type ExportStatus =
  | "idle"
  | "encoding"
  | "requested"
  | "copying"
  | "copied"
  | "error"
  | "copy-error"
  | "copy-unsupported";

interface ImageControlsProps {
  panel: boolean;
  dimensions: { width: string; height: string };
  options: ImageOptions;
  isLocked: boolean;
  originalByteSize: number | null;
  estimatedByteSize: number | "unavailable" | null;
  dimensionError: string;
  invalidWidth: boolean;
  invalidHeight: boolean;
  hasImage: boolean;
  canDownload: boolean;
  exportStatus: ExportStatus;
  limitControl: ReactElement | null;
  onLimitToggle: (enabled: boolean) => void;
  onDimensionChange: (axis: "width" | "height", value: string) => void;
  onLockChange: (locked: boolean) => void;
  onOptionsChange: (options: Partial<ImageOptions>) => void;
  onCopy: () => void;
  onReset: () => void;
}

const TERM_FOCUS = "focus-visible:ring-[var(--term-strong)] focus-visible:ring-offset-term-bg";

const TERM_CONTROL = cn(
  "border-term-surface2 bg-term-surface text-term-fg hover:bg-term-surface2 hover:text-term-fg",
  TERM_FOCUS,
);

export function ImageControls({
  panel,
  dimensions,
  options,
  isLocked,
  originalByteSize,
  estimatedByteSize,
  dimensionError,
  invalidWidth,
  invalidHeight,
  hasImage,
  canDownload,
  exportStatus,
  limitControl,
  onLimitToggle,
  onDimensionChange,
  onLockChange,
  onOptionsChange,
  onCopy,
  onReset,
}: ImageControlsProps): ReactElement {
  const fieldsId = useId();
  const qualityId = useId();
  const errorId = useId();
  const lockLabel = isLocked ? "Unlock aspect ratio" : "Lock aspect ratio";
  const muted = panel ? "text-term-muted" : "text-muted-foreground";
  const error = panel ? "text-term-red" : "text-destructive";
  const sizeIncreased = typeof estimatedByteSize === "number" && originalByteSize !== null
    && estimatedByteSize > originalByteSize;
  const sizeDecreased = typeof estimatedByteSize === "number" && originalByteSize !== null
    && estimatedByteSize < originalByteSize;
  const newSize = estimatedByteSize === "unavailable" ? "Unavailable"
    : canDownload && estimatedByteSize === null ? "Estimating…"
    : estimatedByteSize === null ? "—" : formatFileSize(estimatedByteSize);
  const isBusy = exportStatus === "encoding" || exportStatus === "copying";
  const isCopied = exportStatus === "copied";
  const isStatusError =
    exportStatus === "error"
    || exportStatus === "copy-error"
    || exportStatus === "copy-unsupported";

  const lock = (
    <Button
      type="button"
      variant={panel ? "outline" : "ghost"}
      onClick={() => onLockChange(!isLocked)}
      disabled={!hasImage}
      title={lockLabel}
      aria-pressed={isLocked}
      aria-label={lockLabel}
      className={cn(
        "min-h-touch min-w-touch px-2",
        panel ? TERM_CONTROL : "font-mono text-xs font-normal text-muted-foreground",
        panel && isLocked && "border-term-accent text-[var(--term-strong)]",
      )}
    >
      {isLocked ? <Lock aria-hidden /> : <Unlock aria-hidden />}
      {!panel && (
        <span>
          <span className="hidden min-[360px]:inline">Ratio </span>
          {isLocked ? "locked" : "unlocked"}
        </span>
      )}
    </Button>
  );
  const reset = (
    <Button
      type="button"
      variant={panel ? "outline" : "ghost"}
      onClick={onReset}
      disabled={!hasImage}
      title="Reset to original dimensions"
      aria-label="Reset to original dimensions"
      className={cn("min-h-touch min-w-touch px-2", panel ? TERM_CONTROL : "text-muted-foreground")}
    >
      <RotateCcw aria-hidden />
      {panel && "Reset"}
    </Button>
  );

  return (
    <div className={cn("min-w-0", panel ? "space-y-3" : "space-y-2 sm:space-y-4")}>
      <fieldset className="min-w-0 space-y-1">
        <legend className={panel ? "text-xs text-term-muted" : "sr-only"}>Dimensions (px)</legend>
        {!panel && (
          <div className="flex flex-wrap items-center justify-between">
            <span className="text-base font-semibold">Dimensions</span>
            <div className="flex">{lock}{reset}</div>
          </div>
        )}
        <div className={cn(
          "grid items-end gap-2",
          panel
            ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            : "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
        )}>
          {(["width", "height"] as const).map((axis) => {
            const invalid = axis === "width" ? invalidWidth : invalidHeight;
            return (
              <div key={axis} className={cn(
                "relative min-w-0", panel ? "space-y-1" : axis === "height" && "col-start-3",
              )}>
                <Label htmlFor={`${fieldsId}-${axis}`} className={cn(
                  "capitalize", muted, panel ? "!text-xs !font-normal" : "sr-only",
                )}>
                  {axis}
                </Label>
                <Input
                  id={`${fieldsId}-${axis}`}
                  type="number"
                  inputMode="numeric"
                  value={dimensions[axis]}
                  onChange={(event) => onDimensionChange(axis, event.currentTarget.value)}
                  min={1}
                  max={MAX_IMAGE_EDGE}
                  step={1}
                  disabled={!hasImage}
                  placeholder="—"
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? errorId : undefined}
                  className={cn(
                    "min-h-touch min-w-0 px-2 tabular-nums",
                    panel ? TERM_CONTROL : "h-11 pr-8 font-mono text-base sm:h-12",
                    invalid && (panel ? "border-term-red" : "border-destructive"),
                  )}
                />
                {!panel && (
                  <span aria-hidden className="pointer-events-none absolute right-3 top-1/2
                    -translate-y-1/2 font-mono text-sm text-muted-foreground"
                  >
                    px
                  </span>
                )}
              </div>
            );
          })}
          {panel ? lock : (
            <span aria-hidden className="col-start-2 row-start-1 self-center text-sm">×</span>
          )}
        </div>
        <p id={errorId} aria-live="polite" className={cn("text-xs empty:sr-only", error)}>
          {dimensionError}
        </p>
        {!panel && (!isLocked || options.centerCrop) && (
          <label className="flex min-h-touch cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!options.centerCrop}
              onChange={(event) => onOptionsChange({ centerCrop: event.currentTarget.checked })}
              className="size-4 min-h-0 min-w-0 accent-primary"
            />
            Center crop instead of stretching
          </label>
        )}
      </fieldset>

      <div className={cn(
        "grid min-w-0",
        panel
          ? "grid-cols-[minmax(5.5rem,1fr)_minmax(0,1.5fr)] items-end gap-3"
          : "gap-2 sm:gap-4",
      )}>
        <FormatSelector
          format={options.format}
          onFormatChange={(format) => onOptionsChange({ format })}
          panel={panel}
        />
        {panel ? (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-1">
              <Label htmlFor={qualityId} className="!text-xs !font-normal text-term-muted">
                Quality
              </Label>
              <span aria-hidden className="text-xs tabular-nums">{options.quality}%</span>
            </div>
            <input
              id={qualityId}
              type="range"
              min={1}
              max={100}
              value={options.quality}
              aria-valuetext={`${options.quality}%`}
              onChange={(event) => onOptionsChange({ quality: event.currentTarget.valueAsNumber })}
              disabled={!hasImage}
              className={cn(
                "block min-h-touch w-full accent-term-accent disabled:opacity-50",
                "focus-visible:outline focus-visible:outline-2",
                "focus-visible:outline-[var(--term-strong)]",
              )}
            />
          </div>
        ) : options.format === "image/png" ? (
          <p className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">
            PNG is lossless. Choose JPEG or WebP to adjust quality or set a file size limit.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <ExportChoices
                label="Export mode"
                choices={{ quality: "Quality", limit: "File size limit" }}
                value={limitControl ? "limit" : "quality"}
                onChange={(mode) => onLimitToggle(mode === "limit")}
              />
              {!limitControl && (
                <span aria-hidden className="font-mono text-sm">{options.quality}%</span>
              )}
            </div>
            {limitControl ?? (
              <Slider
                thumbProps={{
                  "aria-label": "Quality",
                  "aria-valuetext": `${options.quality}%`,
                }}
                value={[options.quality]}
                onValueChange={([value]) => {
                  if (value !== undefined) onOptionsChange({ quality: value });
                }}
                min={1}
                max={100}
                step={1}
                disabled={!hasImage}
                className="min-h-touch"
              />
            )}
          </>
        )}
      </div>

      <div className={cn(
        "space-y-2",
        panel ? "border-t border-term-surface2 pt-3" : !limitControl && "border-t pt-3",
      )}>
        {!limitControl && (
          <dl className={cn("flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs", muted)}>
            <div className="flex gap-1">
              <dt>Original size:</dt>
              <dd className={panel ? "text-term-fg" : "text-foreground"}>
                {originalByteSize === null ? "—" : formatFileSize(originalByteSize)}
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>New size:</dt>
              <dd className={cn(
                panel ? "text-term-fg" : "text-foreground",
                sizeIncreased
                  && (panel ? "text-term-yellow" : "text-yellow-700 dark:text-yellow-400"),
                sizeDecreased
                  && (panel ? "text-term-green" : "text-emerald-700 dark:text-emerald-400"),
              )}>
                {newSize}
              </dd>
            </div>
          </dl>
        )}
        <div className={cn(
          "grid gap-2",
          panel ? "grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]"
            : !limitControl && "grid-cols-[auto_minmax(0,1fr)]",
        )}>
          {panel && reset}
          {!limitControl && (
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCopy}
                  disabled={!canDownload}
                  aria-disabled={isBusy || undefined}
                  aria-label={isCopied ? "Copied to clipboard" : "Copy to clipboard"}
                  className={cn(
                    "min-h-touch min-w-touch px-2",
                    panel && TERM_CONTROL,
                    isCopied && (
                      panel ? "text-term-green" : "text-emerald-600 dark:text-emerald-400"
                    ),
                  )}
                >
                  {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {isCopied ? "Copied to clipboard" : "Copy to clipboard"}
              </TooltipContent>
            </Tooltip>
          )}
          <Tooltip delayDuration={150}>
            <TooltipTrigger asChild>
              <Button
                type="submit"
                disabled={!canDownload}
                aria-disabled={isBusy || undefined}
                aria-label={panel ? "Download image" : undefined}
                className={cn(
                  "min-h-touch min-w-touch px-2",
                  !panel && "text-base font-semibold",
                  panel
                    && "border border-term-accent bg-[var(--term-soft)] text-[var(--term-strong)]",
                  panel && "hover:bg-term-surface2",
                  panel && TERM_FOCUS,
                )}
              >
                <Download aria-hidden="true" />
                {!panel && `Download ${FORMAT_NAMES[options.format]}`}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Download image</TooltipContent>
          </Tooltip>
        </div>
        <p role="status" className={cn(
          "text-xs empty:sr-only", isStatusError ? error : muted,
        )}>
          {exportStatus === "encoding" && "Preparing download…"}
          {exportStatus === "requested" && "Download requested."}
          {exportStatus === "copying" && "Copying image…"}
          {exportStatus === "copied" && "Copied to clipboard."}
          {exportStatus === "error" && "Could not export. Try a smaller size or another format."}
          {exportStatus === "copy-unsupported"
            && "Clipboard copy isn't available in this browser."}
          {exportStatus === "copy-error"
            && "Could not copy image. Allow clipboard access or download instead."}
        </p>
      </div>
    </div>
  );
}
