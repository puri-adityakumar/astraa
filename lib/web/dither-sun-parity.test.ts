import { expect, it } from "vitest";

import { BAYER_8X8 } from "./dither";
import { DARK_SUN_PALETTE, LIGHT_SUN_PALETTE, renderSun, sunField } from "./dither-sun";

it("paints the same pixels as the field after moving the light, changing theme and resizing", () => {
  for (const size of [48, 137, 232, 48]) {
    const data = new Uint8ClampedArray(size * size * 4);
    for (const [palette, light] of [
      [LIGHT_SUN_PALETTE, { x: -0.75, y: -0.6, time: 0 }],
      [DARK_SUN_PALETTE, { x: 0.41, y: -0.12, time: 1.35 }],
      [LIGHT_SUN_PALETTE, { x: 0.82, y: 0.54, time: 7.8 }],
    ] as const) {
      const reference = new Uint8ClampedArray(data.length);
      const maxStop = palette.stops.length - 1;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const scaled = sunField((x + 0.5) / size, (y + 0.5) / size, light) * maxStop;
          const threshold = (BAYER_8X8[y & 7]![x & 7]! + 0.5) / 64;
          const lo = Math.floor(scaled);
          const stop = scaled - lo > threshold ? lo + 1 : lo;
          const rgb = stop > 0 ? palette.stops[stop] : undefined;
          if (rgb) reference.set([...rgb, 255], (y * size + x) * 4);
        }
      }
      renderSun(data, size, palette, light);
      expect(Buffer.compare(Buffer.from(data), Buffer.from(reference))).toBe(0);
    }
  }
});
