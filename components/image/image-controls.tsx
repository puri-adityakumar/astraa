"use client";

import { useId } from "react";
import { Check, Copy, Download, Lock, RotateCcw, Unlock } from "lucide-react";
import { MAX_IMAGE_EDGE } from "@/lib/image/image-utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { FormatSelector } from "./format-selector";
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

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes === 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${Math.round(bytes / 1024 ** unit)} ${units[unit]}`;
}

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
  onDimensionChange,
  onLockChange,
  onOptionsChange,
  onCopy,
  onReset,
}: ImageControlsProps) {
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
    : formatBytes(estimatedByteSize);
  const isBusy = exportStatus === "encoding" || exportStatus === "copying";
  const isCopied = exportStatus === "copied";
  const isStatusError =
    exportStatus === "error"
    || exportStatus === "copy-error"
    || exportStatus === "copy-unsupported";

  return (
    <div className={cn("min-w-0", panel ? "space-y-3" : "space-y-5")}>
      <fieldset className="min-w-0 space-y-2">
        <legend className={cn("mb-1", panel ? "text-xs text-term-muted" : "font-semibold")}>
          Dimensions <span className={cn("text-xs font-normal", muted)}>(px)</span>
        </legend>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
          {(["width", "height"] as const).map((axis) => {
            const invalid = axis === "width" ? invalidWidth : invalidHeight;
            return (
              <div key={axis} className="min-w-0 space-y-1">
                <Label htmlFor={`${fieldsId}-${axis}`} className={cn(
                  "capitalize", muted, panel && "!text-xs !font-normal",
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
                    panel && TERM_CONTROL,
                    invalid && (panel ? "border-term-red" : "border-destructive"),
                  )}
                />
              </div>
            );
          })}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onLockChange(!isLocked)}
            disabled={!hasImage}
            title={lockLabel}
            aria-pressed={isLocked}
            aria-label={lockLabel}
            className={cn(
              "min-h-touch min-w-touch",
              panel && TERM_CONTROL,
              isLocked && (panel
                ? "border-term-accent text-[var(--term-strong)]"
                : "border-primary bg-secondary text-primary"),
            )}
          >
            {isLocked ? <Lock aria-hidden="true" /> : <Unlock aria-hidden="true" />}
          </Button>
        </div>
        <p id={errorId} aria-live="polite" className={cn("text-xs empty:sr-only", error)}>
          {dimensionError}
        </p>
        {!panel && !dimensionError && (
          <p className={cn("text-xs", muted)}>
            {isLocked
              ? "Editing either side keeps the original aspect ratio."
              : "Width and height can be edited independently."}
          </p>
        )}
      </fieldset>

      <div className={cn(
        "grid min-w-0",
        panel
          ? "grid-cols-[minmax(5.5rem,1fr)_minmax(0,1.5fr)] items-end gap-3"
          : "gap-3 border-t border-border pt-4",
      )}>
        {!panel && <h2 className="!text-base !font-semibold !leading-6">Export settings</h2>}
        <FormatSelector
          format={options.format}
          onFormatChange={(format) => onOptionsChange({ format })}
          panel={panel}
        />
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1">
            {panel ? (
              <Label htmlFor={qualityId} className="!text-xs !font-normal text-term-muted">
                Quality
              </Label>
            ) : (
              <span id={qualityId} className={cn("text-sm font-medium", muted)}>Quality</span>
            )}
            <span aria-hidden="true" className="text-xs tabular-nums">{options.quality}%</span>
          </div>
          {panel ? (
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
          ) : (
            <Slider
              thumbProps={{
                "aria-labelledby": qualityId,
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
          {!panel && options.format === "image/png" && (
            <p className={cn("text-xs", muted)}>PNG is lossless; the quality setting is kept.</p>
          )}
        </div>
      </div>

      <div className={cn(
        "space-y-2 border-t pt-3",
        panel ? "border-term-surface2" : "border-border",
      )}>
        <dl className={cn("flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs", muted)}>
          <div className="flex gap-1">
            <dt>Original size:</dt>
            <dd className={panel ? "text-term-fg" : "text-foreground"}>
              {formatBytes(originalByteSize)}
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
        <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={!hasImage}
            title="Reset to original dimensions"
            className={cn("min-h-touch px-3", panel && TERM_CONTROL)}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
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
          <Tooltip delayDuration={150}>
            <TooltipTrigger asChild>
              <Button
                type="submit"
                disabled={!canDownload}
                aria-disabled={isBusy || undefined}
                aria-label="Download image"
                className={cn(
                  "min-h-touch min-w-touch px-2",
                  panel
                    && "border border-term-accent bg-[var(--term-soft)] text-[var(--term-strong)]",
                  panel && "hover:bg-term-surface2",
                  panel && TERM_FOCUS,
                )}
              >
                <Download aria-hidden="true" />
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
