import { seededRandom } from "./noise";

export const BEAT_TITLE = "Night Desk";
export const BEAT_BPM = 72;
export const BEAT_BARS = 8;
export const BEAT_RATE = 32_000;

const STEPS = 16;
const SWING = 0.16;
const SEED = 0x10f1;

interface Chord {
  bass: number;
  notes: readonly number[];
}

// ii–V–I–vi in C with rootless voicings: Dm9, G13, Cmaj9, Am9. Two bars each.
const CHORDS: readonly Chord[] = [
  { bass: 38, notes: [53, 57, 60, 64] },
  { bass: 43, notes: [53, 59, 64, 69] },
  { bass: 36, notes: [52, 55, 59, 62] },
  { bass: 45, notes: [55, 60, 64, 71] },
];

const KICKS: readonly (readonly number[])[] = [[0, 7, 10], [0, 10, 11]];
const SNARES = [4, 12] as const;

const TABLE_SIZE = 4096;
const SINE = Float32Array.from(
  { length: TABLE_SIZE + 1 },
  (_, i) => Math.sin((2 * Math.PI * i) / TABLE_SIZE),
);

/** Table sine; `cycles` is phase in turns, not radians. */
function sine(cycles: number): number {
  const position = (cycles - Math.floor(cycles)) * TABLE_SIZE;
  const index = position | 0;
  const a = SINE[index]!;
  return a + (SINE[index + 1]! - a) * (position - index);
}

function midiHz(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

export function beatLength(rate: number): number {
  return Math.round((rate * BEAT_BARS * 4 * 60) / BEAT_BPM);
}

class Mix {
  readonly left: Float32Array<ArrayBuffer>;
  readonly right: Float32Array<ArrayBuffer>;

  constructor(readonly length: number, readonly rate: number) {
    this.left = new Float32Array(length);
    this.right = new Float32Array(length);
  }

  /** Adds a sample, wrapping past the end so tails ring into the loop start. */
  add(index: number, value: number, pan: number): void {
    const i = index % this.length;
    this.left[i] = this.left[i]! + value * (1 - pan) * 0.5;
    this.right[i] = this.right[i]! + value * (1 + pan) * 0.5;
  }
}

function stepTime(bar: number, step: number): number {
  const sixteenth = 60 / BEAT_BPM / 4;
  return (bar * STEPS + step + (step % 2 === 1 ? SWING : 0)) * sixteenth;
}

function keys(mix: Mix, start: number, seconds: number, note: number, velocity: number, pan: number) {
  const { rate } = mix;
  const hz = midiHz(note);
  const first = Math.round(start * rate);
  const length = Math.round(seconds * rate);
  const attack = Math.round(0.006 * rate);
  const release = Math.round(0.12 * rate);
  const decay = Math.exp(-1 / (1.5 * rate));
  const bite = Math.exp(-1 / (0.07 * rate));
  let env = 1;
  let index = 1;
  let phase = 0;
  for (let k = 0; k < length; k++) {
    const t = (first + k) / rate;
    phase += (hz * (1 + 0.0028 * sine(t * 0.55))) / rate;
    const shape = (k < attack ? k / attack : 1) * (k > length - release ? (length - k) / release : 1);
    const tone = sine(phase + ((0.18 + 0.85 * index) / (2 * Math.PI)) * sine(phase));
    mix.add(first + k, tone * env * shape * velocity, pan);
    env *= decay;
    index *= bite;
  }
}

function bass(mix: Mix, start: number, seconds: number, note: number) {
  const { rate } = mix;
  const hz = midiHz(note);
  const first = Math.round(start * rate);
  const length = Math.round(seconds * rate);
  const edge = Math.round(0.015 * rate);
  let phase = 0;
  for (let k = 0; k < length; k++) {
    phase += hz / rate;
    const shape = Math.min(1, k / edge, (length - k) / edge);
    const tone = sine(phase) + 0.25 * sine(phase * 2);
    mix.add(first + k, tone * shape * 0.3, 0);
  }
}

function kick(mix: Mix, start: number, velocity: number) {
  const { rate } = mix;
  const first = Math.round(start * rate);
  const length = Math.round(0.45 * rate);
  let phase = 0;
  for (let k = 0; k < length; k++) {
    const t = k / rate;
    phase += (46 + 84 * Math.exp(-t / 0.03)) / rate;
    mix.add(first + k, sine(phase) * Math.exp(-t / 0.2) * 0.85 * velocity, 0);
  }
}

function snare(mix: Mix, start: number, random: () => number) {
  const { rate } = mix;
  const first = Math.round(start * rate);
  const length = Math.round(0.3 * rate);
  const echoes: readonly (readonly [number, number])[] = [
    [0, 1], [Math.round(0.047 * rate), 0.28], [Math.round(0.096 * rate), 0.12],
  ];
  let previous = 0;
  let high = 0;
  let low = 0;
  let phase = 0;
  for (let k = 0; k < length; k++) {
    const t = k / rate;
    const white = random() * 2 - 1;
    high = 0.86 * (high + white - previous);
    previous = white;
    low += 0.45 * (high - low);
    phase += 185 / rate;
    const value = low * Math.exp(-t / 0.1) * 0.42 + sine(phase) * Math.exp(-t / 0.045) * 0.22;
    for (const [offset, gain] of echoes) mix.add(first + k + offset, value * gain, 0.05);
  }
}

function hat(mix: Mix, start: number, velocity: number, random: () => number) {
  const { rate } = mix;
  const first = Math.round(start * rate);
  const length = Math.round(0.07 * rate);
  let previous = 0;
  for (let k = 0; k < length; k++) {
    const white = random() * 2 - 1;
    mix.add(first + k, (white - previous) * Math.exp(-k / (0.02 * rate)) * 0.07 * velocity, 0.2);
    previous = white;
  }
}

function vinyl(mix: Mix, random: () => number) {
  const { rate, length } = mix;
  const clickChance = 7 / rate;
  for (let i = 0; i < length; i++) {
    mix.add(i, (random() * 2 - 1) * 0.006, 0);
    if (random() >= clickChance) continue;
    const size = (0.03 + 0.16 * random() ** 3) * (random() < 0.5 ? -1 : 1);
    const pan = random() * 1.2 - 0.6;
    for (let k = 0; k < 24; k++) mix.add(i + k, size * Math.exp(-k / 4) * (k % 2 ? -1 : 1), pan);
  }
}

/** One-pole low-pass, run twice around the loop so the filter state matches at the seam. */
function warm(channel: Float32Array<ArrayBuffer>, rate: number, cutoff: number): void {
  const a = 1 - Math.exp((-2 * Math.PI * cutoff) / rate);
  const source = Float32Array.from(channel);
  let state = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < source.length; i++) {
      state += a * (source[i]! - state);
      if (pass === 1) channel[i] = state;
    }
  }
}

/**
 * Renders "Night Desk": an 8-bar swung lofi loop (keys, bass, drums, vinyl) in the browser.
 * Deterministic, seamless when looped, peak-normalized to leave headroom.
 */
export function renderLofiBeat(
  rate = BEAT_RATE,
): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const mix = new Mix(beatLength(rate), rate);
  const random = seededRandom(SEED);
  const bar = (60 / BEAT_BPM) * 4;

  for (let b = 0; b < BEAT_BARS; b++) {
    const chord = CHORDS[Math.floor(b / 2) % CHORDS.length]!;
    const second = b % 2 === 1;
    const hits: [number, number, number][] = second
      ? [[0, 0.75, 11], [11, 0.45, 5]]
      : [[0, 1, 16]];
    for (const [step, velocity, steps] of hits) {
      chord.notes.forEach((note, n) => {
        const strum = n * 0.011 + random() * 0.006;
        const pan = (n / (chord.notes.length - 1)) * 0.6 - 0.3;
        const seconds = (steps * bar) / STEPS + 0.35;
        keys(mix, stepTime(b, step) + strum, seconds, note, velocity * 0.11, pan);
      });
    }
    bass(mix, stepTime(b, 0), (6 * bar) / STEPS, chord.bass);
    bass(mix, stepTime(b, 10), (4 * bar) / STEPS, chord.bass + (second ? 7 : 0));
    for (const step of KICKS[b % 2]!) kick(mix, stepTime(b, step), step === 0 ? 1 : 0.7);
    for (const step of SNARES) snare(mix, stepTime(b, step), random);
    for (let step = 0; step < STEPS; step += 2) {
      hat(mix, stepTime(b, step), step % 4 === 0 ? 0.9 : 0.55, random);
    }
    if (b % 4 === 3) hat(mix, stepTime(b, 15), 0.4, random);
  }
  vinyl(mix, random);

  let peak = 0;
  for (const channel of [mix.left, mix.right]) {
    warm(channel, rate, 4200);
    for (let i = 0; i < channel.length; i++) {
      channel[i] = Math.tanh(channel[i]! * 1.3);
      peak = Math.max(peak, Math.abs(channel[i]!));
    }
  }
  const gain = peak > 0 ? 0.85 / peak : 1;
  for (const channel of [mix.left, mix.right]) {
    for (let i = 0; i < channel.length; i++) channel[i] = channel[i]! * gain;
  }
  return [mix.left, mix.right];
}
