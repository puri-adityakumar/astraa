import { describe, expect, it } from "vitest";
import {
  ASTRAA_DITHER_WORDMARK,
  DITHER_SWEEP_MS,
  bayerThreshold,
  buildDitherWordmark,
  cellsToSvgPath,
  ditherSweepFrame,
} from "@/lib/terminal/dither";

describe("terminal dither wordmark", () => {
  it("computes deterministic SVG layers for astraa", () => {
    const first = buildDitherWordmark("astraa");
    const second = buildDitherWordmark("ASTRAA");
    expect(first).toEqual(second);
    expect(first).toEqual(ASTRAA_DITHER_WORDMARK);
    expect(first.width).toBe(118);
    expect(first.height).toBe(30);
    expect(first.fgPath.length).toBeGreaterThan(0);
    expect(first.accentPath.length).toBeGreaterThan(0);
  });

  it("handles empty and unsupported inputs safely", () => {
    expect(buildDitherWordmark("")).toEqual({
      width: 0,
      height: 0,
      fgPath: "",
      accentPath: "",
    });
    expect(buildDitherWordmark("123!")).toEqual({
      width: 0,
      height: 0,
      fgPath: "",
      accentPath: "",
    });
  });

  it("keeps Bayer threshold monotonic across density bounds", () => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        expect(bayerThreshold(x, y, 0)).toBe(false);
        expect(bayerThreshold(x, y, 1)).toBe(true);
      }
    }
  });

  it("merges adjacent horizontal cells into compact SVG path runs", () => {
    const path = cellsToSvgPath([
      [false, true, true, true, false],
      [true, false, true, false, false],
    ]);
    expect(path).toBe("M1 0h3v1h-3zM0 1h1v1h-1zM2 1h1v1h-1z");
  });
});

describe("theme row dither sweep", () => {
  const litColumns = (frame: boolean[][]): number[] => {
    const columns = new Set<number>();
    frame.forEach((row) => row.forEach((lit, x) => lit && columns.add(x)));
    return [...columns].sort((a, b) => a - b);
  };

  it("enters at the left edge and has left the grid by the end", () => {
    const start = litColumns(ditherSweepFrame(60, 11, 0));
    expect(start).toEqual([0]);
    expect(litColumns(ditherSweepFrame(60, 11, 1))).toEqual([]);
    expect(litColumns(ditherSweepFrame(60, 11, 1.5))).toEqual([]);
    expect(litColumns(ditherSweepFrame(60, 11, -1))).toEqual([0]);
  });

  it("moves the band from left to right as progress grows", () => {
    let previous = -Infinity;
    for (const progress of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const columns = litColumns(ditherSweepFrame(60, 11, progress));
      expect(columns.length).toBeGreaterThan(0);
      const head = progress * (60 + 24);
      expect(Math.max(...columns)).toBeLessThanOrEqual(head);
      expect(Math.min(...columns)).toBeGreaterThan(head - 24 - 1);
      const centre = columns.reduce((sum, x) => sum + x, 0) / columns.length;
      expect(centre).toBeGreaterThan(previous);
      previous = centre;
    }
  });

  it("is densest at the leading edge and fades behind it", () => {
    const frame = ditherSweepFrame(80, 16, 0.6);
    const head = Math.floor(0.6 * (80 + 24));
    const litIn = (from: number, to: number) =>
      frame.reduce(
        (count, row) => count + row.slice(from, to).filter(Boolean).length,
        0,
      );
    expect(litIn(head - 7, head + 1)).toBeGreaterThan(litIn(head - 23, head - 15));
  });

  it("returns an empty grid for empty sizes", () => {
    expect(ditherSweepFrame(0, 11, 0.5)).toEqual([]);
    expect(ditherSweepFrame(60, 0, 0.5)).toEqual([]);
    expect(ditherSweepFrame(60, 11, 0.5, 0)).toEqual([]);
  });

  it("is deterministic for the same inputs", () => {
    expect(ditherSweepFrame(40, 11, 0.42)).toEqual(ditherSweepFrame(40, 11, 0.42));
    expect(DITHER_SWEEP_MS).toBeGreaterThan(0);
  });
});
