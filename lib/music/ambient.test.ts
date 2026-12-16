import { expect, it } from "vitest";
import { ambientWave, LOOP_SECONDS } from "./ambient";

it("generates deterministic, non-silent PCM with headroom and a zero-crossing loop seam", () => {
  const wave = ambientWave();
  const view = new DataView(wave);
  expect(view.getUint32(0)).toBe(0x52494646);
  expect(view.getUint32(8)).toBe(0x57415645);
  expect(view.getUint16(20, true)).toBe(1);
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint16(34, true)).toBe(16);
  expect(view.getUint32(40, true)).toBe(view.getUint32(24, true) * LOOP_SECONDS * 2);
  expect(view.getUint32(4, true)).toBe(wave.byteLength - 8);
  expect(view.getInt16(44, true)).toBe(0);
  expect(view.getInt16(wave.byteLength - 2, true)).toBe(0);
  let peak = 0;
  for (let offset = 44; offset < wave.byteLength; offset += 2) {
    peak = Math.max(peak, Math.abs(view.getInt16(offset, true)));
  }
  expect(peak).toBeGreaterThan(3000);
  expect(peak).toBeLessThan(20000);
  const again = new Uint8Array(ambientWave());
  expect(new Uint8Array(wave).every((byte, index) => byte === again[index])).toBe(true);
});
