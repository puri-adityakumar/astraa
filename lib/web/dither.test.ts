import { describe, expect, it } from "vitest";

import {
  BAYER_8X8,
  DARK_DITHER_PALETTE,
  LIGHT_DITHER_PALETTE,
  ditherField,
  renderBayerDither,
} from "./dither";

describe("BAYER_8X8", () => {
  it("contains every threshold 0..63 exactly once", () => {
    const flat = BAYER_8X8.flat().sort((a, b) => a - b);
    expect(flat).toHaveLength(64);
    expect(flat[0]).toBe(0);
    expect(flat[63]).toBe(63);
    expect(new Set(flat).size).toBe(64);
  });
});

describe("ditherField", () => {
  it("is strongest along the top edge and fades to 0 below the horizon", () => {
    expect(ditherField(0, 0)).toBeCloseTo(1, 5);
    expect(ditherField(0.5, 0)).toBeCloseTo(0.8, 5);
    expect(ditherField(0.5, 0.5)).toBe(0);
    expect(ditherField(0.5, 1)).toBe(0);
  });

  it("stays bounded in [0, 1] across the viewport", () => {
    for (let y = 0; y <= 10; y++) {
      for (let x = 0; x <= 10; x++) {
        const value = ditherField(x / 10, y / 10);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("renderBayerDither", () => {
  it("handles zero or empty dimensions without throwing", () => {
    const empty = new Uint8ClampedArray(0);
    expect(() => renderBayerDither(empty, 0, 10, LIGHT_DITHER_PALETTE)).not.toThrow();
    expect(() => renderBayerDither(empty, 10, 0, DARK_DITHER_PALETTE)).not.toThrow();
  });

  it("writes transparent base pixels and opaque sky stop RGB values", () => {
    const width = 32;
    const height = 24;
    const data = new Uint8ClampedArray(width * height * 4);
    renderBayerDither(data, width, height, LIGHT_DITHER_PALETTE);

    const skyStops = new Set(LIGHT_DITHER_PALETTE.stops.slice(1).map((c) => c.join(",")));
    const seenStops = new Set<string>();
    let transparentCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) {
        transparentCount++;
      } else {
        const key = `${data[i]},${data[i + 1]},${data[i + 2]}`;
        expect(skyStops.has(key)).toBe(true);
        expect(data[i + 3]).toBe(255);
        seenStops.add(key);
      }
    }

    expect(transparentCount).toBeGreaterThan(0);
    expect(seenStops.size).toBeGreaterThanOrEqual(2);
  });

  it("leaves the bottom half transparent so the base body background shows through", () => {
    const width = 16;
    const height = 16;
    const data = new Uint8ClampedArray(width * height * 4);
    renderBayerDither(data, width, height, DARK_DITHER_PALETTE);

    for (let x = 0; x < width; x++) {
      const offset = ((height - 1) * width + x) * 4;
      expect(data[offset + 3]).toBe(0);
    }
  });
});
