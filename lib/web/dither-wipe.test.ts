import { describe, expect, it } from "vitest";

import { ditherEdgeUrl, ditherRamp, ditherWipeTravel, ditherWipeUrl } from "./dither-wipe";

const filled = (row: boolean[]) => row.filter(Boolean).length;

function markup(url: string): string {
  const encoded = url.match(/^url\("data:image\/svg\+xml,(.*)"\)$/)?.[1];
  return decodeURIComponent(encoded ?? "");
}

describe("ditherRamp", () => {
  it("thins out from solid to empty, eight cells at a time", () => {
    const ramp = ditherRamp(32);
    expect(ramp).toHaveLength(32);
    expect(filled(ramp[0]!)).toBe(8);
    const blocks = [0, 8, 16, 24].map((start) =>
      ramp.slice(start, start + 8).reduce((total, row) => total + filled(row), 0),
    );
    expect(blocks).toEqual([...blocks].sort((a, b) => b - a));
    expect(blocks[0]).toBeGreaterThan(48);
    expect(blocks[3]).toBeLessThan(16);
  });

  it("handles an empty ramp", () => {
    expect(ditherRamp(0)).toEqual([]);
  });
});

describe("mask images", () => {
  it("sizes an edge to whole cells and flips it for the other side", () => {
    const top = markup(ditherEdgeUrl(16, 6));
    expect(top).toContain('width="48" height="96" viewBox="0 0 8 16"');
    expect(top).toContain("M0 0h8");
    expect(markup(ditherEdgeUrl(16, 6, true))).not.toBe(top);
  });

  it("never leaves a character that would end the quoted CSS url early", () => {
    expect(ditherWipeUrl(4).slice(5, -2)).not.toMatch(/["\\\n]/);
  });
});

describe("ditherWipeTravel", () => {
  it.each([1, 90, 333, 1200])("hides then fully uncovers a %ipx element", (height) => {
    const cell = 4;
    const { from, to, steps } = ditherWipeTravel(height, cell);
    const image = Number(markup(ditherWipeUrl(cell)).match(/height="(\d+)"/)?.[1]);
    const solid = image - 32 * cell;
    expect(from + image).toBe(0);
    expect(to + solid).toBeGreaterThanOrEqual(height);
    expect((to - from) / steps).toBe(32);
  });
});
