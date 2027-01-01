import { findQuality, type SizeResult } from "./size-limit";
import type { ImageDimensions, ImageOptions } from "./types";

type DimensionInputs = Record<keyof ImageDimensions, string>;

export const MAX_IMAGE_EDGE = 16_384;
export const MAX_IMAGE_PIXELS = 64 * 1024 * 1024;

const isValidEdge = (value: number) =>
  Number.isSafeInteger(value) && value >= 1 && value <= MAX_IMAGE_EDGE;

export function validateDimensions(inputs: DimensionInputs): {
  dimensions: ImageDimensions | null;
  invalidWidth: boolean;
  invalidHeight: boolean;
  tooManyPixels: boolean;
} {
  const width = Number(inputs.width);
  const height = Number(inputs.height);
  const invalidWidth = !isValidEdge(width);
  const invalidHeight = !isValidEdge(height);
  const tooManyPixels = !invalidWidth && !invalidHeight && width * height > MAX_IMAGE_PIXELS;
  return {
    dimensions: invalidWidth || invalidHeight || tooManyPixels ? null : { width, height },
    invalidWidth,
    invalidHeight,
    tooManyPixels,
  };
}

/**
 * Calculate new dimensions while maintaining aspect ratio
 */
export function calculateDimensions(
  value: number,
  originalSize: ImageDimensions,
  isWidth: boolean,
): ImageDimensions {
  const { width, height } = originalSize;
  return isWidth
    ? { width: value, height: Math.max(1, Math.round(value * height / width)) }
    : { width: Math.max(1, Math.round(value * width / height)), height: value };
}

export function suggestResolution(
  dimensions: ImageDimensions,
  limitBytes: number,
  smallestBytes: number,
): ImageDimensions | null {
  const { width, height } = dimensions;
  const longest = Math.max(width, height);
  if (longest === 1) return null;
  const scale = 0.9 * Math.sqrt(limitBytes / smallestBytes);
  const next = Math.max(1, Math.floor(longest * scale));
  return calculateDimensions(next, dimensions, width >= height);
}

export function editDimensions(
  inputs: DimensionInputs,
  axis: keyof ImageDimensions,
  value: string,
  originalSize: ImageDimensions,
  isLocked: boolean,
): DimensionInputs {
  if (!isLocked || !isValidEdge(Number(value))) return { ...inputs, [axis]: value };

  const next = calculateDimensions(Number(value), originalSize, axis === "width");
  return axis === "width"
    ? { width: value, height: String(next.height) }
    : { width: String(next.width), height: value };
}

/**
 * Resize an image by drawing it to a canvas with new dimensions
 */
export function resizeImage(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  dimensions: ImageDimensions,
  centerCrop = false,
): void {
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  if (centerCrop) {
    const scale = Math.max(
      dimensions.width / image.naturalWidth,
      dimensions.height / image.naturalHeight,
    );
    const width = dimensions.width / scale;
    const height = dimensions.height / scale;
    ctx.drawImage(
      image, (image.naturalWidth - width) / 2, (image.naturalHeight - height) / 2,
      width, height, 0, 0, dimensions.width, dimensions.height,
    );
    return;
  }
  ctx.drawImage(image, 0, 0, dimensions.width, dimensions.height);
}

export class UnsupportedImageFormat extends Error {}

async function withImageEncoder<T>(
  image: HTMLImageElement,
  dimensions: ImageDimensions,
  options: ImageOptions,
  run: (encode: (quality: number) => Promise<Blob>) => Promise<T>,
): Promise<T> {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");

  try {
    resizeImage(canvas, context, image, dimensions, options.centerCrop);
    return await run((quality) => new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob?.size) {
          reject(new Error("Image encoder did not produce the requested format"));
        } else if (blob.type !== options.format) {
          reject(new UnsupportedImageFormat("Browser does not support the requested format"));
        } else {
          resolve(blob);
        }
      }, options.format, quality / 100);
    }));
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function encodeImage(
  image: HTMLImageElement,
  dimensions: ImageDimensions,
  options: ImageOptions,
): Promise<Blob> {
  return withImageEncoder(image, dimensions, options, (encode) => encode(options.quality));
}

export async function encodeToLimit(
  image: HTMLImageElement,
  dimensions: ImageDimensions,
  options: ImageOptions,
  limitBytes: number,
  signal: AbortSignal,
): Promise<SizeResult> {
  if (options.format === "image/png" || !Number.isSafeInteger(limitBytes) || limitBytes < 1) {
    throw new Error("A positive byte limit and a lossy format are required");
  }
  return withImageEncoder(image, dimensions, options, (encode) =>
    findQuality(encode, limitBytes, signal),
  );
}

export const CLIPBOARD_IMAGE_FORMAT = "image/png" as const;

export function isImageClipboardSupported(): boolean {
  return (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  );
}

/**
 * Copies a resized image to the clipboard as PNG. Browsers only accept
 * image/png reliably in ClipboardItem.write, and passing the Promise<Blob>
 * directly keeps the write call inside the user gesture on Safari/WebKit.
 */
export async function copyImageToClipboard(
  createBlob: () => Promise<Blob>,
): Promise<void> {
  if (!isImageClipboardSupported()) {
    throw new Error("Clipboard image copy is not supported in this browser");
  }
  const item = new ClipboardItem({
    [CLIPBOARD_IMAGE_FORMAT]: createBlob(),
  });
  await navigator.clipboard.write([item]);
}

export function downloadImage(blob: Blob, options: ImageOptions): void {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = `resized-image.${options.format.split("/")[1]}`;
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
