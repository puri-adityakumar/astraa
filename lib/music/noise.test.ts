import { describe, expect, it } from "vitest";
import {
  NOISE_KINDS, NOISE_RATE, NOISE_SECONDS, renderNoise, renderNoiseStereo, seededRandom,
} from "./noise";

function rms(data: Float32Array): number {
  let sum = 0;
  for (const value of data) sum += value * value;
  return Math.sqrt(sum / data.length);
}

function roughness(data: Float32Array): number {
  let sum = 0;
  for (let i = 1; i < data.length; i++) sum += Math.abs(data[i]! - data[i - 1]!);
  return sum / (data.length - 1) / rms(data);
}

describe("generated noise", () => {
  const length = NOISE_RATE * 2;

  it("is deterministic for a seed and normalized to the same loudness for every colour", () => {
    for (const kind of NOISE_KINDS) {
      const a = renderNoise(kind, length, seededRandom(7));
      const b = renderNoise(kind, length, seededRandom(7));
      expect(b, kind).toHaveLength(a.length);
      const mismatch = a.findIndex((value, i) => !Object.is(value, b[i]));
      expect(mismatch, `${kind}: first differing sample (-1 means identical)`).toBe(-1);
      const loudness = rms(a);
      expect(loudness, kind).toBeGreaterThan(0.15);
      expect(loudness, kind).toBeLessThanOrEqual(0.2001);
      expect(a.reduce((top, value) => Math.max(top, Math.abs(value)), 0))
        .toBeLessThanOrEqual(0.95);
    }
  });

  it("gets smoother from white to pink to brown", () => {
    const [white, pink, brown] = NOISE_KINDS.map((kind) =>
      roughness(renderNoise(kind, length, seededRandom(3))));
    expect(white).toBeGreaterThan(1);
    expect(white).toBeGreaterThan(pink!);
    expect(pink).toBeGreaterThan(brown!);
    expect(brown).toBeLessThan(0.25);
  });

  it("loops without a jump at the seam", () => {
    for (const kind of NOISE_KINDS) {
      const data = renderNoise(kind, length, seededRandom(5));
      const seam = Math.abs(data[0]! - data[data.length - 1]!);
      const typicalStep = roughness(data) * rms(data);
      expect(seam).toBeLessThan(4 * typicalStep);
    }
  });

  it("handles empty and tiny lengths and renders decorrelated stereo", () => {
    expect(renderNoise("white", 0, seededRandom(1))).toHaveLength(0);
    expect(renderNoise("pink", 3, seededRandom(1))).toHaveLength(3);
    const [left, right] = renderNoiseStereo("pink");
    expect(left).toHaveLength(NOISE_RATE * NOISE_SECONDS);
    expect(right).toHaveLength(left.length);
    expect(left.some((value, i) => !Object.is(value, right[i]))).toBe(true);
  });
});
