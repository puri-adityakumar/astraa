import { BAYER_8X8, type DitherPalette } from "./dither";

export interface SunLight {
  /** Direction the light comes from, each in -1..1 (x right, y down). */
  x: number;
  y: number;
  /** Seconds, drives the slow bands across the surface. */
  time: number;
}

/** Stop 0 is transparent; later stops go from the night side to the lit edge. */
export const LIGHT_SUN_PALETTE: DitherPalette = {
  stops: [
    [250, 249, 242],
    [198, 211, 244],
    [130, 155, 235],
    [65, 99, 201],
    [255, 218, 74],
  ],
};

export const DARK_SUN_PALETTE: DitherPalette = {
  stops: [
    [0, 0, 0],
    [20, 31, 64],
    [27, 48, 152],
    [65, 99, 226],
    [255, 218, 74],
  ],
};

const RADIUS = 0.34;
const HALO = 0.16;
const DEPTH = 0.62;
const OUTSIDE = -1;

function haloField(distance: number): number {
  const fade = 1 - (distance - 1) / (HALO / RADIUS);
  return fade > 0 ? fade * fade * 0.26 : 0;
}

function surfaceField(dot: number, length: number, band: number): number {
  const lit = dot / length;
  return Math.max(0.2, Math.min(1, 0.16 + Math.max(0, lit) * 0.86 + band * 0.045));
}

/** Brightness in [0, 1] at normalised canvas coordinates; 0 outside the halo. */
export function sunField(nx: number, ny: number, light: SunLight): number {
  const x = (nx - 0.5) / RADIUS;
  const y = (ny - 0.5) / RADIUS;
  const distance = Math.hypot(x, y);
  if (distance > 1) return haloField(distance);
  const z = Math.sqrt(1 - distance * distance);
  const length = Math.hypot(light.x, light.y, DEPTH);
  const bands = Math.sin(y * 9 + Math.sin(x * 3 + light.time * 0.6) * 0.8 + light.time * 0.35);
  return surfaceField(x * light.x + y * light.y + z * DEPTH, length, bands);
}

function createGrid(size: number) {
  const positions = Float64Array.from({ length: size }, (_, i) =>
    ((i + 0.5) / size - 0.5) / RADIUS,
  );
  const surface = new Float64Array(size * size);
  const waves = new Float64Array(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(positions[x]!, positions[y]!);
      const value = distance > 1
        ? -haloField(distance) || OUTSIDE
        : Math.sqrt(1 - distance * distance) * DEPTH;
      surface[y * size + x] = value;
    }
  }
  return { size, positions, surface, waves };
}

let grid: ReturnType<typeof createGrid> | undefined;

export function renderSun(
  data: Uint8ClampedArray,
  size: number,
  palette: DitherPalette,
  light: SunLight,
): void {
  if (size <= 0) return;
  if (grid?.size !== size) grid = createGrid(size);
  const { positions, surface, waves } = grid;
  const maxStop = palette.stops.length - 1;
  const length = Math.hypot(light.x, light.y, DEPTH);
  const time = light.time * 0.35;
  for (let x = 0; x < size; x++) {
    waves[x] = Math.sin(positions[x]! * 3 + light.time * 0.6) * 0.8;
  }
  for (let y = 0; y < size; y++) {
    const row = y * size;
    const rowY = positions[y]!;
    const litY = rowY * light.y;
    const bandY = rowY * 9;
    const bayerRow = BAYER_8X8[y & 7]!;
    for (let x = 0; x < size; x++) {
      const z = surface[row + x]!;
      const field = z < 0
        ? (z === OUTSIDE ? 0 : -z)
        : surfaceField(positions[x]! * light.x + litY + z, length,
          Math.sin(bandY + waves[x]! + time));
      const scaled = field * maxStop;
      const threshold = (bayerRow[x & 7]! + 0.5) / 64;
      const floor = Math.floor(scaled);
      const stop = Math.min(maxStop, scaled - floor > threshold ? floor + 1 : floor);
      const rgb = stop === 0 ? undefined : palette.stops[stop];
      const offset = (row + x) * 4;
      data[offset] = rgb?.[0] ?? 0;
      data[offset + 1] = rgb?.[1] ?? 0;
      data[offset + 2] = rgb?.[2] ?? 0;
      data[offset + 3] = rgb ? 255 : 0;
    }
  }
}
