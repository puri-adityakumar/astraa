import { describe, expect, it } from "vitest";

import { DARK_SUN_PALETTE, renderSun, sunField } from "./dither-sun";

const LIGHT = { x: -0.7, y: -0.5, time: 0 };

describe("sunField", () => {
  it("is empty in the corners and brighter on the lit side", () => {
    expect(sunField(0, 0, LIGHT)).toBe(0);
    expect(sunField(0.32, 0.38, LIGHT)).toBeGreaterThan(sunField(0.68, 0.62, LIGHT) + 0.4);
  });

  it("follows the light", () => {
    const right = { ...LIGHT, x: 0.7 };
    expect(sunField(0.68, 0.38, right)).toBeGreaterThan(sunField(0.68, 0.38, LIGHT));
  });

  it("stays in range over time", () => {
    for (let i = 0; i < 400; i++) {
      const value = sunField((i % 20) / 20, Math.floor(i / 20) / 20, { ...LIGHT, time: i });
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });
});

describe("renderSun", () => {
  it("leaves the canvas clear outside the disc and paints palette colours inside", () => {
    const size = 64;
    const data = new Uint8ClampedArray(size * size * 4);
    renderSun(data, size, DARK_SUN_PALETTE, LIGHT);
    expect(data[3]).toBe(0);
    const centre = ((size / 2) * size + size / 2) * 4;
    const stops = DARK_SUN_PALETTE.stops.map((stop) => stop.join());
    expect(data[centre + 3]).toBe(255);
    expect(stops).toContain([data[centre], data[centre + 1], data[centre + 2]].join());
  });
});
