// lib/snippet-generator/capture.ts
import type { ExportScale } from "./export";
import type { AspectRatio } from "./types";

export type ExportSize = { width: number; height: number };

const MIN_CAPTURE_FONT_SIZE = 8;

export function fittedCodePadding(
  canvas: ExportSize,
  composition: ExportSize,
  aspect: AspectRatio,
  padding: number,
): number {
  if (composition.width <= canvas.width && composition.height <= canvas.height) return padding;

  const responsive = Math.min(1, canvas.width / aspect.w, canvas.height / aspect.h);
  const room = Math.min(canvas.width - composition.width, canvas.height - composition.height);
  const paddingEdges = 4;
  return Math.max(padding * responsive, padding + room / paddingEdges);
}

export function fittedCodeScale(
  canvas: ExportSize,
  composition: ExportSize,
  fontSize: number,
): number | null {
  if (canvas.width <= 0 || canvas.height <= 0 ||
      composition.width <= 0 || composition.height <= 0) return null;
  const scale = Math.min(1, canvas.width / composition.width, canvas.height / composition.height);
  return fontSize * scale >= MIN_CAPTURE_FONT_SIZE ? scale : null;
}

/**
 * Legacy export branch: the raster follows the measured on-screen canvas
 * bounds times the scale, so the output size depends on the viewport.
 */
export function measuredExportSize(
  width: number,
  height: number,
  scale: ExportScale,
): ExportSize {
  return { width: width * scale, height: height * scale };
}

/**
 * Terminal export branch: the raster is the selected composition size
 * (aspect.w × aspect.h) times the requested scale, independent of the
 * on-screen display bounds.
 */
export function selectedExportSize(
  aspect: AspectRatio,
  scale: ExportScale,
): ExportSize {
  return { width: aspect.w * scale, height: aspect.h * scale };
}

export type FittedDisplay = { width: number; height: number; scale: number };

/**
 * Terminal display fit: scale the canonical composition down into the host
 * column without upscaling past its natural size or exceeding a maximum
 * display height. Display-only — the result never feeds back into the store.
 */
export function fittedDisplaySize(
  hostWidth: number,
  maxHeight: number,
  aspect: AspectRatio,
): FittedDisplay {
  if (hostWidth <= 0 || maxHeight <= 0 || aspect.w <= 0 || aspect.h <= 0) {
    return { width: 0, height: 0, scale: 0 };
  }
  const scale = Math.min(hostWidth / aspect.w, maxHeight / aspect.h, 1);
  return { width: aspect.w * scale, height: aspect.h * scale, scale };
}
