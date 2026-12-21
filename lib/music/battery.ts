import { BAYER_8X8 } from "@/lib/web/dither";
import type { Rgb } from "@/lib/web/dither";

export const SCREEN_WIDTH = 192;
export const SCREEN_HEIGHT = 108;

const SEGMENTS = 6;
const RING_POINTS = 420;
const SHAPE_POINTS = 48;
const FIELD_CAP = 1.5;

export interface BandLevels {
  bass: number;
  mid: number;
  treble: number;
}

export interface Battery {
  width: number;
  height: number;
  field: Float32Array;
  next: Float32Array;
  radius: Float32Array;
  angle: Float32Array;
  shape: Float32Array;
  time: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Averages analyser byte magnitudes into bass (<250 Hz), mid (<2 kHz) and treble (<8 kHz). */
export function bandLevels(
  frequencies: ArrayLike<number>,
  sampleRate: number,
  fftSize: number,
): BandLevels {
  const binHz = sampleRate / fftSize;
  const bands = [[20, 250], [250, 2000], [2000, 8000]] as const;
  const [bass, mid, treble] = bands.map(([low, high]) => {
    const first = Math.max(0, Math.floor(low / binHz));
    const last = Math.min(frequencies.length, Math.ceil(high / binHz));
    if (last <= first) return 0;
    let sum = 0;
    for (let i = first; i < last; i++) sum += frequencies[i] ?? 0;
    return clamp(sum / (last - first) / 255, 0, 1);
  });
  return { bass: bass ?? 0, mid: mid ?? 0, treble: treble ?? 0 };
}

export function createBattery(width = SCREEN_WIDTH, height = SCREEN_HEIGHT): Battery {
  const size = width * height;
  const radius = new Float32Array(size);
  const angle = new Float32Array(size);
  const scale = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5 - width / 2) / scale;
      const v = (y + 0.5 - height / 2) / scale;
      radius[y * width + x] = Math.hypot(u, v);
      angle[y * width + x] = Math.atan2(v, u);
    }
  }
  return {
    width, height, radius, angle, time: 0,
    shape: new Float32Array(SHAPE_POINTS),
    field: new Float32Array(size),
    next: new Float32Array(size),
  };
}

function sample(field: Float32Array, width: number, height: number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 >= width - 1 || y0 >= height - 1) return 0;
  const fx = x - x0;
  const fy = y - y0;
  const i = y0 * width + x0;
  const top = field[i]! + (field[i + 1]! - field[i]!) * fx;
  const bottom = field[i + width]! + (field[i + width + 1]! - field[i + width]!) * fx;
  return top + (bottom - top) * fy;
}

function splat(
  field: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  value: number,
): void {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 >= width - 1 || y0 >= height - 1) return;
  const fx = x - x0;
  const fy = y - y0;
  const i = y0 * width + x0;
  field[i] = field[i]! + value * (1 - fx) * (1 - fy);
  field[i + 1] = field[i + 1]! + value * fx * (1 - fy);
  field[i + width] = field[i + width]! + value * (1 - fx) * fy;
  field[i + width + 1] = field[i + width + 1]! + value * fx * fy;
}

/**
 * Advances a Battery-style frame: the previous frame is spun, swirled and zoomed outward
 * (feedback trails), then two kaleidoscopic rings traced from the waveform are drawn on top.
 */
export function stepBattery(
  battery: Battery,
  wave: ArrayLike<number>,
  levels: BandLevels,
  dt: number,
): void {
  const step = clamp(dt * 60, 0, 4);
  battery.time += dt;
  const { width, height, field, next, radius, angle, time } = battery;
  const scale = height / 2;
  const cx = width / 2 - 0.5;
  const cy = height / 2 - 0.5;
  const spin = (0.008 + 0.03 * levels.mid) * step;
  const zoom = 1 - (0.01 + 0.03 * levels.bass) * step;
  const decay = 0.86 ** step;
  const twist = 0.05 * Math.sin(time * 0.37) * step;

  for (let i = 0; i < next.length; i++) {
    const r = radius[i]!;
    const a = angle[i]! - spin - twist * Math.sin(r * 5 - time * 1.3);
    const sr = r * zoom * scale;
    next[i] = sample(field, width, height, cx + Math.cos(a) * sr, cy + Math.sin(a) * sr) * decay;
  }

  // Averaging the waveform into a few points keeps the kick and chords but drops hi-hat and
  // crackle jitter, so the rings stay smooth shapes instead of fuzz.
  const { shape } = battery;
  const count = wave.length;
  for (let k = 0; k < SHAPE_POINTS; k++) {
    const from = Math.floor((k * count) / SHAPE_POINTS);
    const to = Math.max(from + 1, Math.floor(((k + 1) * count) / SHAPE_POINTS));
    let sum = 0;
    for (let i = from; i < to && i < count; i++) sum += wave[i] ?? 0;
    shape[k] = count > 0 ? clamp((sum / (to - from)) * 1.6, -1, 1) : 0;
  }
  const sector = Math.PI / SEGMENTS;
  const base = 0.36 + 0.24 * levels.bass;
  const turn = time * 0.55;
  const outer = 0.5 + 0.4 * levels.mid;
  const inner = 0.3 + 0.4 * levels.treble;
  // Points per pixel of arc shrink with radius, so small rings don't pile up brightness.
  const spacing = (radiusPx: number) => clamp((2 * Math.PI * radiusPx) / RING_POINTS, 0.05, 1);
  for (let j = 0; j < RING_POINTS; j++) {
    const theta = (j / RING_POINTS) * Math.PI * 2;
    const m = theta % (2 * sector);
    const folded = m > sector ? 2 * sector - m : m;
    const position = (folded / sector) * (SHAPE_POINTS - 1);
    const index = Math.min(SHAPE_POINTS - 2, Math.floor(position));
    const a0 = shape[index]!;
    const w = a0 + (shape[index + 1]! - a0) * (position - index);
    const r1 = (base + 0.45 * w) * scale;
    splat(next, width, height,
      cx + Math.cos(theta + turn) * r1, cy + Math.sin(theta + turn) * r1,
      outer * spacing(r1));
    const r2 = Math.abs(base * 0.45 - 0.3 * w) * scale;
    splat(next, width, height,
      cx + Math.cos(-theta - turn * 1.6) * r2, cy + Math.sin(-theta - turn * 1.6) * r2,
      inner * spacing(r2));
  }
  for (let i = 0; i < next.length; i++) if (next[i]! > FIELD_CAP) next[i] = FIELD_CAP;

  battery.field = next;
  battery.next = field;
}

const POSTER_FRAMES = 48;

/** A still, pre-run frame shown before anything plays (and when motion is reduced). */
export function posterBattery(width = SCREEN_WIDTH, height = SCREEN_HEIGHT): Battery {
  const battery = createBattery(width, height);
  const wave = Float32Array.from({ length: 256 }, (_, i) => {
    const t = (i / 256) * Math.PI * 2;
    return 0.32 * Math.sin(t * 3) + 0.14 * Math.sin(t * 7 + 1);
  });
  const levels = { bass: 0.45, mid: 0.35, treble: 0.25 };
  for (let frame = 0; frame < POSTER_FRAMES; frame++) stepBattery(battery, wave, levels, 1 / 60);
  return battery;
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function shiftHue([r, g, b]: Rgb, degrees: number): Rgb {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return [r, g, b];
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue = max === red
    ? ((green - blue) / delta) % 6
    : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  hue = (((hue * 60 + degrees) % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const offset = lightness - chroma / 2;
  const [r1, g1, b1] = hue < 60 ? [chroma, x, 0]
    : hue < 120 ? [x, chroma, 0]
    : hue < 180 ? [0, chroma, x]
    : hue < 240 ? [0, x, chroma]
    : hue < 300 ? [x, 0, chroma]
    : [chroma, 0, x];
  return [
    Math.round((r1 + offset) * 255),
    Math.round((g1 + offset) * 255),
    Math.round((b1 + offset) * 255),
  ];
}

/** Six dither stops from the screen background up through the accent to a near-white glow. */
export function screenPalette(background: Rgb, accent: Rgb, hueShift = 0): Rgb[] {
  const tint = shiftHue(accent, hueShift);
  const white: Rgb = [255, 255, 255];
  return [
    background,
    mix(background, tint, 0.18),
    mix(background, tint, 0.4),
    mix(background, tint, 0.7),
    tint,
    mix(tint, white, 0.6),
  ];
}

/** Slow colour drift, nudged by treble, like Battery's cycling presets. */
export function screenHue(time: number, treble = 0): number {
  return 28 * Math.sin(time / 9) + 18 * treble;
}

/** Quantizes the field to the palette with the site's 8x8 Bayer ordered dither. */
export function ditherBattery(
  battery: Battery,
  palette: readonly Rgb[],
  out: Uint8ClampedArray,
): void {
  const { width, height, field } = battery;
  const top = palette.length - 1;
  if (top < 0) return;
  for (let y = 0; y < height; y++) {
    const row = BAYER_8X8[y & 7]!;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const value = Math.sqrt(clamp(field[i]!, 0, 1));
      const scaled = value * top;
      const low = Math.floor(scaled);
      const threshold = (row[x & 7]! + 0.5) / 64;
      const stop = palette[Math.min(top, scaled - low > threshold ? low + 1 : low)]!;
      const o = i * 4;
      out[o] = stop[0];
      out[o + 1] = stop[1];
      out[o + 2] = stop[2];
      out[o + 3] = 255;
    }
  }
}
