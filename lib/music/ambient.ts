const RATE = 22_050;
export const LOOP_SECONDS = 8;
const SAMPLES = RATE * LOOP_SECONDS;
const HEADER_BYTES = 44;
const VOICES = [
  { cycles: 523, gain: 0.22, phase: 0 },
  { cycles: 785, gain: 0.11, phase: 0.8 },
  { cycles: 1047, gain: 0.08, phase: 1.7 },
  { cycles: 1569, gain: 0.055, phase: 2.4 },
  { cycles: 1978, gain: 0.035, phase: 3.2 },
] as const;

export function ambientWave(): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_BYTES + SAMPLES * 2);
  const view = new DataView(buffer);
  view.setUint32(0, 0x52494646);
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(8, 0x57415645);
  view.setUint32(12, 0x666d7420);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461);
  view.setUint32(40, SAMPLES * 2, true);
  for (let frame = 0; frame < SAMPLES; frame++) {
    const t = (frame / SAMPLES) * 2 * Math.PI;
    let sample = 0;
    for (const { cycles, gain, phase } of VOICES) {
      const swell = 0.52 + 0.22 * Math.cos(t + phase) + 0.13 * Math.cos(2 * t - phase);
      sample += gain * swell * Math.sin(cycles * t + 0.5 * Math.sin(t + phase));
    }
    const edge = Math.min(1, frame / 550, (SAMPLES - 1 - frame) / 550);
    view.setInt16(HEADER_BYTES + frame * 2, Math.round(32767 * sample * edge), true);
  }
  return buffer;
}
