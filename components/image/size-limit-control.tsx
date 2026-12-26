"use client";

import { useId, type ReactElement } from "react";
import { Check, ChevronDown } from "lucide-react";
import { suggestResolution } from "@/lib/image/image-utils";
import {
  BYTES_PER_UNIT,
  parseLimitBytes,
  type FileSizeLimit,
  type SizeResult,
} from "@/lib/image/size-limit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FORMAT_NAMES } from "./format-selector";
import type { ImageDimensions, ImageFormat } from "@/lib/image/types";

export type LimitResult = SizeResult | { status: "unsupported" | "error" };

interface SizeLimitControlProps {
  limit: FileSizeLimit;
  result: LimitResult | null;
  dimensions: ImageDimensions | null;
  format: ImageFormat;
  onChange: (limit: FileSizeLimit) => void;
  onResize: (dimensions: ImageDimensions) => void;
}

export function SizeLimitControl({
  limit, result, dimensions, format, onChange, onResize,
}: SizeLimitControlProps): ReactElement {
  const id = useId();
  const bytes = parseLimitBytes(limit);
  const unitBytes = BYTES_PER_UNIT[limit.unit];
  const suggestion = dimensions && bytes && result?.status === "over"
    ? suggestResolution(dimensions, bytes, result.smallestBytes)
    : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label htmlFor={id} className="text-base font-semibold">Maximum size</label>
          <p id={`${id}-units`} className="text-xs text-muted-foreground">
            1 {limit.unit} = {unitBytes.toLocaleString("en-US")} bytes
          </p>
        </div>
        <div className="flex w-36 items-center rounded-md border border-input bg-background
          min-[360px]:w-44"
        >
          <Input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={limit.value}
            onChange={(event) => onChange({ ...limit, value: event.currentTarget.value })}
            aria-invalid={!bytes}
            aria-describedby={`${id}-units ${id}-status`}
            className="relative min-h-touch min-w-0 border-0 px-2 text-right font-mono
              text-base focus-visible:z-10"
          />
          <div className="relative">
            <select
              aria-label="File size unit"
              value={limit.unit}
              onChange={(event) => onChange({
                ...limit, unit: event.currentTarget.value === "KB" ? "KB" : "MB",
              })}
              className="min-h-touch cursor-pointer appearance-none rounded-md bg-background
                pl-2 pr-7 text-base focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option>KB</option>
              <option>MB</option>
            </select>
            <ChevronDown aria-hidden
              className="pointer-events-none absolute right-2 top-4 size-3"
            />
          </div>
        </div>
      </div>
      <div id={`${id}-status`} role="status" aria-atomic="true"
        className="flex min-h-20 flex-col justify-center gap-2 rounded-md border bg-background
          p-2.5 text-sm text-muted-foreground sm:min-h-24 sm:p-3"
      >
        {!bytes ? (
          <p className="text-destructive">
            Enter a positive size in {limit.unit} with up to {Math.log10(unitBytes)} decimals.
          </p>
        ) : !dimensions ? (
          <p>Choose an image and valid dimensions to check the limit.</p>
        ) : !result ? (
          <p>Checking {FORMAT_NAMES[format]} quality settings…</p>
        ) : result.status === "fits" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-2 font-mono">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                <Check aria-hidden className="size-4" />
                <span className="sr-only">Fits: </span>
                {result.blob.size / unitBytes} {limit.unit}
              </span>
              <span className="text-xs">{Number(limit.value)} {limit.unit} limit</span>
            </div>
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-300"
                style={{ width: `${result.blob.size / bytes * 100}%` }}
              />
            </div>
            <p className="flex flex-wrap justify-between gap-x-1 font-mono text-xs">
              <span>{FORMAT_NAMES[format]} · Quality {result.quality}%</span>
              <span>{dimensions.width} × {dimensions.height} px</span>
            </p>
          </>
        ) : result.status === "over" ? (
          <>
            <p className="font-semibold text-foreground">None of the tested settings fit.</p>
            <p>
              The smallest file at {dimensions.width} × {dimensions.height} px was{" "}
              {result.smallestBytes.toLocaleString("en-US")} bytes. Raise the limit
              {suggestion ? " or try a smaller resolution." : "."}
            </p>
            {suggestion && (
              <Button type="button" variant="outline" onClick={() => onResize(suggestion)}
                className="self-start text-foreground"
              >
                Try {suggestion.width} × {suggestion.height} px
              </Button>
            )}
          </>
        ) : result.status === "unsupported" ? (
          <p>This browser can’t export {FORMAT_NAMES[format]}. Choose another format.</p>
        ) : (
          <p>Could not encode this image. Try smaller dimensions or another format.</p>
        )}
      </div>
    </>
  );
}
