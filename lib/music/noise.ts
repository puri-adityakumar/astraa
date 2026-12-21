export const NOISE_KINDS = ["white", "pink", "brown"] as const;
export type NoiseKind = (typeof NOISE_KINDS)[number];

export const NOISE_RATE = 32_000;
export const NOISE_SECONDS = 6;
const FADE_SECONDS = 0.25;
const TARGET_RMS = 0.2;
const PEAK_LIMIT = 0.95;

/** Small deterministic PRNG (mulberry32) so generated audio is identical on every load. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function colored(kind: NoiseKind, length: number, random: () => number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(length);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let brown = 0;
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1;
    if (kind === "white") {
      out[i] = white;
    } else if (kind === "pink") {
      // Paul Kellet's refined pink filter (-3 dB/octave).
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
    } else {
      brown = (brown + 0.02 * white) / 1.02;
      out[i] = brown;
    }
  }
  return out;
}

/**
 * Renders a loopable noise channel. The tail past `length` is equal-power crossfaded into the
 * head, so playback that wraps from the last sample to the first has no click.
 */
export function renderNoise(
  kind: NoiseKind,
  length: number,
  random: () => number,
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.max(0, Math.floor(length)));
  if (out.length === 0) return out;
  const fade = Math.min(Math.floor(out.length / 4), Math.round(NOISE_RATE * FADE_SECONDS));
  const raw = colored(kind, out.length + fade, random);
  let mean = 0;
  for (let i = 0; i < out.length; i++) mean += raw[i]!;
  mean /= out.length;
  for (let i = 0; i < out.length; i++) {
    let value = raw[i]! - mean;
    if (i < fade) {
      const angle = (Math.PI / 2) * (i / fade);
      value = value * Math.sin(angle) + (raw[out.length + i]! - mean) * Math.cos(angle);
    }
    out[i] = value;
  }
  let power = 0;
  let peak = 0;
  for (const value of out) {
    power += value * value;
    peak = Math.max(peak, Math.abs(value));
  }
  const rms = Math.sqrt(power / out.length);
  if (rms === 0) return out;
  const gain = Math.min(TARGET_RMS / rms, PEAK_LIMIT / peak);
  for (let i = 0; i < out.length; i++) out[i] = out[i]! * gain;
  return out;
}

/** Two decorrelated channels so noise sounds wide instead of centered. */
export function renderNoiseStereo(
  kind: NoiseKind,
  rate = NOISE_RATE,
): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const length = rate * NOISE_SECONDS;
  const seed = NOISE_KINDS.indexOf(kind) * 2 + 11;
  return [
    renderNoise(kind, length, seededRandom(seed)),
    renderNoise(kind, length, seededRandom(seed + 1)),
  ];
}
