export const BAYER_8X8: readonly (readonly number[])[] = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

export type Rgb = readonly [number, number, number];

export interface DitherPalette {
  /** Stop 0 is rendered transparent (base canvas); stops 1..N-1 are opaque sky tints. */
  stops: readonly Rgb[];
}

export const LIGHT_DITHER_PALETTE: DitherPalette = {
  stops: [
    [250, 249, 242], // Foldout warm ivory canvas
    [237, 240, 246], // Whisper mist
    [219, 227, 246], // Soft Foldout periwinkle
    [198, 211, 244], // Upper sky cobalt tint
  ],
};

export const DARK_DITHER_PALETTE: DitherPalette = {
  stops: [
    [0, 0, 0],       // Obsidian canvas
    [11, 16, 32],    // Deep night mist
    [20, 31, 64],    // Muted Foldout midnight cobalt
    [32, 50, 102],   // Upper sky indigo wash
  ],
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes a single continuous atmospheric sky-to-canvas field in [0, 1]:
 * strongest along the top edge and upper corners, gently lifted at center
 * so headlines and cards stay crisp and high-contrast.
 */
export function ditherField(nx: number, ny: number): number {
  const centerDist = Math.abs(nx - 0.5) * 2; // 0 at center, 1 at left/right edges
  const horizon = 0.44 + centerDist * centerDist * 0.24;
  const vertical = 1 - smoothstep(0, horizon, ny);
  const cornerLift = 0.8 + centerDist * centerDist * 0.2;
  return clamp01(vertical * cornerLift);
}

/**
 * Renders a multi-stop 8x8 ordered Bayer dither gradient into an RGBA buffer.
 */
export function renderBayerDither(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  palette: DitherPalette,
): void {
  if (width <= 0 || height <= 0 || palette.stops.length === 0) return;

  const maxStop = palette.stops.length - 1;

  for (let y = 0; y < height; y++) {
    const ny = height > 1 ? y / (height - 1) : 0;
    const bayerRow = BAYER_8X8[y & 7]!;

    for (let x = 0; x < width; x++) {
      const nx = width > 1 ? x / (width - 1) : 0;
      const threshold = ((bayerRow[x & 7] ?? 0) + 0.5) / 64;

      const scaled = ditherField(nx, ny) * maxStop;
      const lo = Math.min(maxStop, Math.floor(scaled));
      const hi = Math.min(maxStop, lo + 1);
      const frac = scaled - lo;

      const stopIdx = frac > threshold ? hi : lo;
      const offset = (y * width + x) * 4;
      if (stopIdx === 0) {
        data[offset] = 0;
        data[offset + 1] = 0;
        data[offset + 2] = 0;
        data[offset + 3] = 0;
      } else {
        const rgb = palette.stops[stopIdx] ?? palette.stops[0]!;
        data[offset] = rgb[0];
        data[offset + 1] = rgb[1];
        data[offset + 2] = rgb[2];
        data[offset + 3] = 255;
      }
    }
  }
}
