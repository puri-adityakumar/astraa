import { describe, expect, it } from "vitest";
import {
  bandLevels, createBattery, ditherBattery, posterBattery, screenPalette, shiftHue, stepBattery,
} from "./battery";
import type { Rgb } from "@/lib/web/dither";

describe("band levels", () => {
  it("reads silence as zero and splits energy into bass, mid and treble", () => {
    expect(bandLevels(new Uint8Array(512), 48_000, 1024)).toEqual({ bass: 0, mid: 0, treble: 0 });
    const bins = new Uint8Array(512);
    bins.fill(255, 1, 5);
    const levels = bandLevels(bins, 48_000, 1024);
    expect(levels.bass).toBeGreaterThan(0.5);
    expect(levels.mid).toBe(0);
    expect(levels.treble).toBe(0);
    expect(bandLevels([], 48_000, 1024)).toEqual({ bass: 0, mid: 0, treble: 0 });
  });
});

describe("battery field", () => {
  it("draws a centred ring from silence and keeps values bounded", () => {
    const battery = createBattery(96, 54);
    stepBattery(battery, new Float32Array(128), { bass: 0, mid: 0, treble: 0 }, 1 / 60);
    const center = battery.field[27 * 96 + 48]!;
    expect(center).toBe(0);
    const lit = battery.field.filter((value) => value > 0.05).length;
    expect(lit).toBeGreaterThan(50);
    for (let i = 0; i < 200; i++) {
      stepBattery(battery, new Float32Array(128).fill(0.4), { bass: 1, mid: 1, treble: 1 }, 1);
    }
    expect(battery.field.reduce((a, b) => Math.max(a, b), 0)).toBeLessThanOrEqual(1.5);
    expect(battery.field.every(Number.isFinite)).toBe(true);
  });

  it("builds a non-empty poster frame", () => {
    const poster = posterBattery(96, 54);
    expect(poster.field.filter((value) => value > 0.05).length).toBeGreaterThan(300);
  });
});

describe("dithered output", () => {
  const black: Rgb = [0, 0, 0];
  const accent: Rgb = [100, 140, 255];
  const palette = screenPalette(black, accent);

  it("maps empty and full fields to the end stops and mixes neighbours in between", () => {
    const battery = createBattery(16, 16);
    const out = new Uint8ClampedArray(16 * 16 * 4);
    ditherBattery(battery, palette, out);
    expect([...out.slice(0, 4)]).toEqual([0, 0, 0, 255]);
    battery.field.fill(1);
    ditherBattery(battery, palette, out);
    expect([...out.slice(0, 3)]).toEqual([...palette[palette.length - 1]!]);
    battery.field.fill(0.25);
    ditherBattery(battery, palette, out);
    const colours = new Set<string>();
    for (let i = 0; i < out.length; i += 4) colours.add(out.slice(i, i + 3).join(","));
    expect(colours.size).toBe(2);
  });

  it("starts at the background and shifts hue without changing greys", () => {
    expect(palette[0]).toEqual(black);
    expect(palette[4]).toEqual(accent);
    expect(shiftHue([255, 0, 0], 120)).toEqual([0, 255, 0]);
    expect(shiftHue([255, 0, 0], -120)).toEqual([0, 0, 255]);
    expect(shiftHue(accent, 360)).toEqual(accent);
    expect(shiftHue([128, 128, 128], 90)).toEqual([128, 128, 128]);
  });
});
