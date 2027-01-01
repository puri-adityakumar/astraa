export const BYTES_PER_UNIT = { KB: 1_000, MB: 1_000_000 };

export interface FileSizeLimit {
  value: string;
  unit: keyof typeof BYTES_PER_UNIT;
}

export type SizeResult =
  | { status: "fits"; blob: Blob; quality: number }
  | { status: "over"; smallestBytes: number };

export function parseLimitBytes({ value, unit }: FileSizeLimit): number | null {
  const digits = Math.log10(BYTES_PER_UNIT[unit]);
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;

  const [whole, fraction = ""] = value.split(".");
  if (/[1-9]/.test(fraction.slice(digits))) return null;
  const bytes = Number(`${whole}${fraction.slice(0, digits).padEnd(digits, "0")}`);
  return Number.isSafeInteger(bytes) && bytes > 0 ? bytes : null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < BYTES_PER_UNIT.KB) return `${bytes} B`;
  const unit = bytes < BYTES_PER_UNIT.MB ? "KB" : "MB";
  const size = bytes / BYTES_PER_UNIT[unit];
  return `${size.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${unit}`;
}

export async function findQuality(
  encode: (quality: number) => Promise<Blob>,
  limitBytes: number,
  signal: AbortSignal,
): Promise<SizeResult> {
  let low = 1;
  let high = 100;
  let best: SizeResult | null = null;
  let smallestBytes = Infinity;

  while (low <= high) {
    signal.throwIfAborted();
    const quality = Math.floor((low + high) / 2);
    const blob = await encode(quality);
    signal.throwIfAborted();
    if (blob.size <= limitBytes) {
      best = { status: "fits", blob, quality };
      low = quality + 1;
    } else {
      smallestBytes = Math.min(smallestBytes, blob.size);
      high = quality - 1;
    }
  }
  return best ?? { status: "over", smallestBytes };
}
