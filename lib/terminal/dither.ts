/**
 * Deterministic 4x4 Bayer ordered-dither pixel wordmark generator.
 * Pure data and geometry (no React, no DOM) so SSR and hydration produce
 * byte-identical SVG paths across every terminal colour scheme.
 */

const BAYER_4: readonly (readonly [number, number, number, number])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const GLYPHS: Record<string, readonly string[]> = {
  a: [
    "........",
    "........",
    "........",
    ".######.",
    "##....##",
    "......##",
    ".#######",
    "##....##",
    "##....##",
    "##...###",
    ".#####.#",
  ],
  s: [
    "........",
    "........",
    "........",
    ".######.",
    "##....##",
    "###.....",
    ".######.",
    ".....###",
    "......##",
    "##....##",
    ".######.",
  ],
  t: [
    "......",
    ".##...",
    ".##...",
    "#####.",
    ".##...",
    ".##...",
    ".##...",
    ".##...",
    ".##...",
    ".##..#",
    "..####",
  ],
  r: [
    ".......",
    ".......",
    ".......",
    "##.###.",
    "###..##",
    "##.....",
    "##.....",
    "##.....",
    "##.....",
    "##.....",
    "##.....",
  ],
};

export interface DitherWordmarkData {
  width: number;
  height: number;
  fgPath: string;
  accentPath: string;
}

const GLYPH_HEIGHT = 11;
const LETTER_GAP = 2;
const SUB_SCALE = 2;
const PAD_X = 4;
const PAD_Y = 4;

/** Returns true when cell (x, y) passes the 4x4 Bayer threshold for density in [0, 1]. */
export function bayerThreshold(x: number, y: number, density: number): boolean {
  const row = BAYER_4[y & 3];
  const value = row ? row[x & 3] : 0;
  return ((value ?? 0) + 0.5) / 16 < density;
}

/** Merges contiguous filled horizontal cells into compact SVG path runs. */
export function cellsToSvgPath(cells: readonly (readonly boolean[])[]): string {
  let path = "";
  for (let y = 0; y < cells.length; y++) {
    const row = cells[y];
    if (!row) continue;
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end]) end++;
      path += `M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  }
  return path;
}

function buildMask(word: string): boolean[][] {
  const glyphs = word
    .toLowerCase()
    .split("")
    .map((char) => GLYPHS[char])
    .filter((glyph): glyph is readonly string[] => glyph !== undefined);

  if (glyphs.length === 0) return [];

  const rawWidth =
    glyphs.reduce((total, glyph) => total + (glyph[0]?.length ?? 0), 0) +
    LETTER_GAP * (glyphs.length - 1);
  const width = rawWidth * SUB_SCALE;
  const height = GLYPH_HEIGHT * SUB_SCALE;
  const mask = Array.from({ length: height }, () => Array<boolean>(width).fill(false));

  let xOffset = 0;
  for (const glyph of glyphs) {
    const glyphWidth = glyph[0]?.length ?? 0;
    for (let y = 0; y < GLYPH_HEIGHT; y++) {
      const line = glyph[y] ?? "";
      for (let x = 0; x < glyphWidth; x++) {
        if (line[x] !== "#") continue;
        for (let sy = 0; sy < SUB_SCALE; sy++) {
          const targetRow = mask[y * SUB_SCALE + sy];
          if (!targetRow) continue;
          for (let sx = 0; sx < SUB_SCALE; sx++) {
            targetRow[(xOffset + x) * SUB_SCALE + sx] = true;
          }
        }
      }
    }
    xOffset += glyphWidth + LETTER_GAP;
  }

  return mask;
}

/**
 * Builds a two-layer Bayer ordered-dither wordmark: foreground cells transition
 * vertically into the accent layer, backed by an offset dithered accent shadow.
 */
export function buildDitherWordmark(word: string): DitherWordmarkData {
  const base = buildMask(word);
  const baseHeight = base.length;
  const baseWidth = base[0]?.length ?? 0;
  if (baseHeight === 0 || baseWidth === 0) {
    return { width: 0, height: 0, fgPath: "", accentPath: "" };
  }

  const width = baseWidth + PAD_X * 2;
  const height = baseHeight + PAD_Y * 2;
  const fgLayer = Array.from({ length: height }, () => Array<boolean>(width).fill(false));
  const accentLayer = Array.from({ length: height }, () => Array<boolean>(width).fill(false));

  for (let y = 0; y < height; y++) {
    const fgRow = fgLayer[y];
    const accentRow = accentLayer[y];
    if (!fgRow || !accentRow) continue;
    for (let x = 0; x < width; x++) {
      const bx = x - PAD_X;
      const by = y - PAD_Y;
      const inside = base[by]?.[bx] === true;
      if (inside) {
        const progress = Math.max(0, Math.min(1, (by - 4) / (baseHeight - 5)));
        const fgWeight = 1 - progress * 0.85;
        if (bayerThreshold(x, y, fgWeight)) {
          fgRow[x] = true;
        } else {
          accentRow[x] = true;
        }
      } else {
        const inShadow = base[by - 2]?.[bx - 2] === true;
        if (inShadow && bayerThreshold(x, y, 0.42)) {
          accentRow[x] = true;
        }
      }
    }
  }

  return {
    width,
    height,
    fgPath: cellsToSvgPath(fgLayer),
    accentPath: cellsToSvgPath(accentLayer),
  };
}

/** Precomputed dither wordmark for the terminal entry screen. */
export const ASTRAA_DITHER_WORDMARK: DitherWordmarkData = buildDitherWordmark("astraa");

/** Length of the theme row's dither sweep. */
export const DITHER_SWEEP_MS = 650;

const SWEEP_TAIL_CELLS = 24;
const SWEEP_PEAK_DENSITY = 0.9;

/**
 * Lit cells for one frame of a left-to-right dither sweep across a
 * `cols` x `rows` grid. A band with a dense leading edge and a fading Bayer
 * tail enters at the left edge (progress 0) and has fully left the right edge
 * by progress 1. Cells stay fixed to the grid; only the density moves.
 */
export function ditherSweepFrame(
  cols: number,
  rows: number,
  progress: number,
  tail = SWEEP_TAIL_CELLS,
): boolean[][] {
  if (cols <= 0 || rows <= 0 || tail <= 0) return [];
  const head = Math.max(0, Math.min(1, progress)) * (cols + tail);
  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      const behind = head - x;
      if (behind < 0 || behind >= tail) return false;
      const density = SWEEP_PEAK_DENSITY * Math.pow(1 - behind / tail, 1.6);
      return bayerThreshold(x, y, density);
    }),
  );
}
