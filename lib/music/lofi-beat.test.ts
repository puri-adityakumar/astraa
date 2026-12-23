import { expect, it } from "vitest";
import { BEAT_BARS, BEAT_BPM, beatLength, renderLofiBeat } from "./lofi-beat";

const RATE = 16_000;
const [left, right] = renderLofiBeat(RATE);

function rms(data: Float32Array, start = 0, end = data.length): number {
  let sum = 0;
  for (let i = start; i < end; i++) sum += data[i]! ** 2;
  return Math.sqrt(sum / (end - start));
}

it("renders whole bars of stereo audio with headroom", () => {
  expect(beatLength(RATE)).toBe(Math.round((RATE * BEAT_BARS * 240) / BEAT_BPM));
  expect(left).toHaveLength(beatLength(RATE));
  expect(right).toHaveLength(left.length);
  const peakOf = (channel: Float32Array) =>
    channel.reduce((top, value) => Math.max(top, Math.abs(value)), 0);
  const peak = Math.max(peakOf(left), peakOf(right));
  expect(peak).toBeCloseTo(0.85, 2);
  expect(rms(left)).toBeGreaterThan(0.05);
  expect(left.some((value, i) => !Object.is(value, right[i]))).toBe(true);
});

it("is deterministic and loops without a click", () => {
  const [again] = renderLofiBeat(RATE);
  expect(again).toHaveLength(left.length);
  const mismatch = again.findIndex((value, i) => !Object.is(value, left[i]));
  expect(mismatch, "first differing sample (-1 means identical)").toBe(-1);
  for (const channel of [left, right]) {
    expect(Math.abs(channel[0]! - channel[channel.length - 1]!)).toBeLessThan(0.05);
  }
});

it("lands the kick on each downbeat", () => {
  const bar = (RATE * 240) / BEAT_BPM;
  const hit = Math.round(RATE * 0.06);
  for (let b = 0; b < BEAT_BARS; b++) {
    const start = Math.round(b * bar);
    const offbeat = Math.round(b * bar + (bar * 5) / 16);
    const downbeat = rms(left, start, start + hit);
    const before = rms(left, offbeat - hit, offbeat);
    expect(downbeat).toBeGreaterThan(before);
  }
});
