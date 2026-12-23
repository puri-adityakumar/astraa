import { describe, expect, it } from "vitest";

import {
  ASTRA_MASK,
  DARK_MARK_PALETTE,
  fitMark,
  markCanvasSize,
  markShelves,
  renderMark,
  shrinkMask,
} from "./astra-mark";

const count = (cells: Uint8Array) => cells.reduce((total, cell) => total + cell, 0);

describe("ASTRA_MASK", () => {
  it("unpacks to a tightly cropped bitmap", () => {
    const { cols, rows, cells } = ASTRA_MASK;
    expect(cells).toHaveLength(cols * rows);
    const row = (y: number) => count(cells.subarray(y * cols, (y + 1) * cols));
    expect(row(0)).toBeGreaterThan(0);
    expect(row(rows - 1)).toBeGreaterThan(0);
    expect(count(cells) / cells.length).toBeGreaterThan(0.4);
  });

  it("shrinks without losing the letters", () => {
    const small = shrinkMask(ASTRA_MASK, 3);
    expect([small.cols, small.rows]).toEqual([80, 30]);
    const coverage = count(small.cells) / small.cells.length;
    expect(coverage).toBeCloseTo(count(ASTRA_MASK.cells) / ASTRA_MASK.cells.length, 1);
    expect(shrinkMask(ASTRA_MASK, 1)).toBe(ASTRA_MASK);
  });
});

describe("fitMark", () => {
  it.each([280, 326, 358, 600, 720, 976, 1232])("fits whole-pixel cells into %ipx", (width) => {
    const { factor, cell } = fitMark(width);
    const drawn = markCanvasSize(shrinkMask(ASTRA_MASK, factor)).width * cell;
    expect(Number.isInteger(cell)).toBe(true);
    expect(drawn).toBeLessThanOrEqual(width);
    expect(drawn).toBeGreaterThan(width * 0.72);
  });
});

describe("markShelves", () => {
  it("covers every column from the letters' top edge down", () => {
    const shelves = markShelves(ASTRA_MASK);
    expect(shelves.reduce((total, { width }) => total + width, 0)).toBe(ASTRA_MASK.cols);
    const widest = shelves.reduce((best, shelf) => (shelf.width > best.width ? shelf : best));
    // The headline bar that joins the letters is the long flat run.
    expect(widest.width).toBeGreaterThan(ASTRA_MASK.cols * 0.6);
    expect(widest.y).toBeLessThan(6);
  });
});

describe("renderMark", () => {
  const { width, height } = markCanvasSize(ASTRA_MASK);
  const paint = (pointer: { x: number; y: number } | null) => {
    const data = new Uint8ClampedArray(width * height * 4);
    renderMark(data, ASTRA_MASK, DARK_MARK_PALETTE, { sweep: -1, pointer });
    return data;
  };
  const bright = (data: Uint8ClampedArray, top: number, bottom: number) => {
    let total = 0;
    for (let i = top * width * 4; i < bottom * width * 4; i += 4) {
      if (data[i + 3] && data[i] === DARK_MARK_PALETTE.bright[0]) total++;
    }
    return total;
  };

  it("only uses palette colours and fades from bright to deep", () => {
    const data = paint(null);
    const inks = new Set(Object.values(DARK_MARK_PALETTE).map((rgb) => rgb.join()));
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const rgb = [data[i], data[i + 1], data[i + 2]].join();
      if (!inks.has(rgb)) {
        const pixel = i / 4;
        const x = pixel % width;
        const y = Math.floor(pixel / width);
        throw new Error(`Unexpected RGB ${rgb} at (${x}, ${y})`);
      }
    }
    expect(bright(data, 0, 15)).toBeGreaterThan(bright(data, 60, 75) * 2);
  });

  it("lights up around the pointer", () => {
    expect(bright(paint({ x: 120, y: 60 }), 45, 75)).toBeGreaterThan(bright(paint(null), 45, 75));
  });
});
