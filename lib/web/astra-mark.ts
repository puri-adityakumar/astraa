import { BAYER_8X8, type Rgb } from "./dither";

export interface PixelMask {
  cols: number;
  rows: number;
  /** Row-major, 1 where the letters are. */
  cells: Uint8Array;
}

export interface MarkPalette {
  bright: Rgb;
  deep: Rgb;
  shadow: Rgb;
}

export interface MarkLight {
  /** Position of the sweeping highlight: 0 is the left edge, 1 the right. */
  sweep: number;
  /** Pointer position in cells, or null when it is elsewhere. */
  pointer: { x: number; y: number } | null;
}

/** Ink palettes follow the site primaries: cobalt on ivory, yellow on black. */
export const LIGHT_MARK_PALETTE: MarkPalette = {
  bright: [27, 48, 152],
  deep: [88, 118, 222],
  shadow: [255, 218, 74],
};

export const DARK_MARK_PALETTE: MarkPalette = {
  bright: [255, 218, 74],
  deep: [55, 88, 222],
  shadow: [32, 50, 102],
};

const COLS = 240;
const ROWS = 90;
const SHADOW_CELLS = 3;

// अस्त्र set in Poppins Black (SIL OFL) and thresholded to a 240x90 bitmap, packed one
// bit per cell. A bitmap keeps the conjunct identical on devices with no Devanagari font.
const PACKED = [
  "AAAH/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB///wAAAH/////////////////////////////AAH///+AAAH/",
  "////////////////////////////AAf////gAAH/////////////////////////////AB/////wAAH/////////////",
  "////////////////AD/////8AAH/////////////////////////////AH/////+AAH/////////////////////////",
  "////Af//////AAH/////////////////////////////Af//////gAH/////////////////////////////A///////",
  "gAH/////////////////////////////B///////wAH/////////////////////////////D///////4AH/////////",
  "////////////////////D///////4AH/////////////////////////////H///////8AH/////////////////////",
  "////////H///////8AH/////////////////////////////P///////8AH/////////////////////////////P///",
  "////8AH/////////////////////////////P///////+AH/////////////////////////////f///////+AH/////",
  "////////////////////////f///////+AH/////////////////////////////f///////+AH/////////////////",
  "////////////f///A///+AH///4AAAAAH///4AAAAAAAAAH///4Af///Af//+AH///4AAAAAH///4AAAAAAAAAH///4A",
  "f//+Af//+AH///4AAAAAH///4AAAAAAAAAH///4Af//+AP//+AH///4AAAAAH///4AAAAAAAAAH///4AAAAAAP//+AH/",
  "//4AAAAAH///4AAAAAAAAAH///4AAAAAAP//+AH///4AAAAAH///4AAAAAAAAAH///4AAAAAAf//8AH///4AAAAAH///",
  "4AAAAAAAAAH///4AAAAAA///8AH///4AAAAAH///4AAAAAAeAAH///4AAAAAB///8AH///4AAAAAH///4AAAAA///AH/",
  "//4AAAAf////4AH///4AAAAAH///4AAAAH///4H///4AAAAf////4AH///4AAAAAP///4AAAA////+H///4AAAAf////",
  "wAH///4AAAAAP///4AAAD/////n///4AAAAf////gAH///4AAAAAP///4AAAH/////////4AAAAf////gAH///4AAAAA",
  "f///wAAAf/////////4AAAAf////AAH///4AAAAAf///wAAA//////////4AAAAf///+AAH///4AAAAA////wAAB////",
  "//////4AAAAf///4AAH///4AAAAB//////////////////4AAAAf///wAAH///4AAAAH//////////////////4AAAAf",
  "///AAAH///4AAAA///////////////////4AAAAf///gAAH///4AB/////////////////////4AAAAf///4AAH///4A",
  "B/////////////////////4AAAAf///+AAP///4AB/////////////////////4AAAAf//////////4AB///////////",
  "//////////4AAAAf//////////4AB/////////////////////4AAAAf//////////4AB/////////////////////4A",
  "AAAf//////////4AB/////////////////////4AAAAf//////////4AB///////////////x/////4AAAAf////////",
  "//4AB//////////////8AH////4AAAAf//////////4AB//////////////wAB////4AAAAAB/////////4AB///////",
  "///////AAA////4AAAAAA/////////4AB/////////////+AAB////4AAAAAAf////////4AB/////////////+AAD//",
  "//4AAAAAAP////////4AB/////////////8AAH////4AAAAAAP////////4AB/////////////8AAP////4AAAAAAP//",
  "//////4AB/////////////4AA/////4A///+AP////////4AB/////////////4AB/////4A///+AP////////4AB///",
  "+AAAAAAAAAAAD/////4A///+AP////////4AB///+AAAAAAAAAAAH/////4A////Af////////4AB///+AAAAAAAAAAA",
  "P/////4A////g/////////4AB///+AAAAAAAAAAAf/////4Af/////////////4AB///+AAAAAAAAAAB//////4Af///",
  "//////////4AB///+AAAAAAAAAAD//////4Af////////AH///4AB///+AAAAAAAAAAH//////4Af///////+AH///4A",
  "B///+A///+AAAAAP//////4AP///////+AH///4AB///+A///+AAAAAf//////4AP///////+AH///4AB///+A///+AA",
  "AAB///////4AH///////+AH///4AB///+A///+AAAAD///////4AH///////8AH///4AB////B///+AAAAH///////4A",
  "D///////8AH///4AB////3///+AAAAP///////4AD///////4AH///4AB////////+AAAAf///////4AB///////wAH/",
  "//4AA////////+AAAA////////4AA///////wAH///4AA////////+AAAD////////4AAf//////gAH///4AA///////",
  "/+AAAH////////4AAP//////AAH///4AAf///////8AAAP////////4AAH/////+AAH///4AAf///////8AAAf////3/",
  "//4AAD/////8AAH///4AAf///////8AAA/////n///4AAA/////wAAH///4AAP///////4AAD/////H///4AAAP////g",
  "AAH///4AAH///////4AAH////+H///4AAAD///+AAAH///4AAH///////wAAP////8H///4AAAAP//wAAAH///4AAD//",
  "/////gAAf////4H///4AAAAAPwAAAAH///4AAB///////gAA/////wH///4AAAAAAAAAAAH///4AAA///////AAB////",
  "/gH///4AAAAAAAAAAAH///4AAAf/////+AAH/////AH///4AAAAAAAAAAAH///4AAAP/////8AAP////+AH///4AAAAA",
  "AAAAAAH///4AAAH/////wAAf////8AH///4AAAAAAAAAAAH///4AAAB/////gAA/////4AH///4AAAAAAAAAAAH///4A",
  "AAAf///+AAB/////wAH///4AAAAAAAAAAAH///4AAAAD///wAAD/////AAH///4AAAAAAAAAAAAAAAAAAAAAP/8AAAAA",
  "AAAAAAAAAAAA",
].join("");

function unpack(): PixelMask {
  const bytes = atob(PACKED);
  const cells = new Uint8Array(COLS * ROWS);
  for (let index = 0; index < cells.length; index++) {
    cells[index] = (bytes.charCodeAt(index >> 3) >> (7 - (index & 7))) & 1;
  }
  return { cols: COLS, rows: ROWS, cells };
}

export const ASTRA_MASK: PixelMask = unpack();

/** Shrinks a mask by a whole factor, keeping a cell when most of its area was filled. */
export function shrinkMask(mask: PixelMask, factor: number): PixelMask {
  if (factor <= 1) return mask;
  const cols = Math.floor(mask.cols / factor);
  const rows = Math.floor(mask.rows / factor);
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let filled = 0;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          filled += mask.cells[(y * factor + dy) * mask.cols + x * factor + dx] ?? 0;
        }
      }
      cells[y * cols + x] = filled * 2 >= factor * factor ? 1 : 0;
    }
  }
  return { cols, rows, cells };
}

export interface MarkFit {
  factor: number;
  /** Whole CSS pixels per cell, so every pixel of the mark is the same size. */
  cell: number;
}

/** The largest whole-pixel fit whose cells stay big enough to read as pixels. */
export function fitMark(width: number, minCell = 4): MarkFit {
  const cellFor = (factor: number) => Math.floor(width / (COLS / factor + SHADOW_CELLS));
  let best: MarkFit = { factor: 3, cell: Math.max(1, cellFor(3)) };
  for (const factor of [2, 1]) {
    const cell = cellFor(factor);
    if (cell >= minCell && (COLS / factor) * cell >= (COLS / best.factor) * best.cell) {
      best = { factor, cell };
    }
  }
  return best;
}

/** Canvas size in cells, leaving room for the offset shadow. */
export function markCanvasSize(mask: PixelMask): { width: number; height: number } {
  return { width: mask.cols + SHADOW_CELLS, height: mask.rows };
}

/** Boxes (in cells) under the top outline of the letters, so tiles can stand on them. */
export function markShelves(
  mask: PixelMask,
): { x: number; y: number; width: number; height: number }[] {
  const top = (x: number): number => {
    for (let y = 0; y < mask.rows; y++) if (mask.cells[y * mask.cols + x]) return y;
    return mask.rows;
  };
  const shelves: { x: number; y: number; width: number; height: number }[] = [];
  const slab = Math.max(2, Math.round(mask.cols / 40));
  for (let x = 0; x < mask.cols; x += slab) {
    const width = Math.min(slab, mask.cols - x);
    let y = mask.rows;
    for (let dx = 0; dx < width; dx++) y = Math.min(y, top(x + dx));
    const last = shelves[shelves.length - 1];
    if (last && last.y === y) last.width += width;
    else shelves.push({ x, y, width, height: mask.rows - y });
  }
  return shelves.filter(({ height }) => height > 0);
}

/** Paints the mark into an RGBA buffer sized by markCanvasSize. */
export function renderMark(
  data: Uint8ClampedArray,
  mask: PixelMask,
  palette: MarkPalette,
  { sweep, pointer }: MarkLight,
): void {
  const { width, height } = markCanvasSize(mask);
  const filled = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < mask.cols && mask.cells[y * mask.cols + x] === 1;

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    // Letters thin out towards the footer.
    const presence = ny < 0.7 ? 1 : 1 - ((ny - 0.7) / 0.3) * 0.72;
    for (let x = 0; x < width; x++) {
      const threshold = ((BAYER_8X8[y & 7]?.[x & 7] ?? 0) + 0.5) / 64;
      const offset = (y * width + x) * 4;
      let ink: Rgb | null = null;
      if (filled(x, y)) {
        const band = (x / width + ny * 0.3 - sweep) / 0.09;
        let light = 1.02 - ny * 0.95 + Math.exp(-band * band) * 0.7;
        if (pointer) {
          const near = 1 - Math.hypot(x - pointer.x, y - pointer.y) / (mask.cols * 0.14);
          light += Math.max(0, near) * 0.9;
        }
        if (threshold < presence) ink = threshold < light ? palette.bright : palette.deep;
      } else if (
        filled(x - SHADOW_CELLS, y - SHADOW_CELLS) && threshold < 0.45 * presence
      ) {
        ink = palette.shadow;
      }
      data[offset] = ink?.[0] ?? 0;
      data[offset + 1] = ink?.[1] ?? 0;
      data[offset + 2] = ink?.[2] ?? 0;
      data[offset + 3] = ink ? 255 : 0;
    }
  }
}
