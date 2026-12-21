import { BEAT_RATE, renderLofiBeat } from "@/lib/music/lofi-beat";
import { NOISE_KINDS, NOISE_RATE, renderNoiseStereo } from "@/lib/music/noise";
import type { NoiseKind } from "@/lib/music/noise";

const RAMP_SECONDS = 0.04;
const IDLE_SUSPEND_MS = 500;
// Noise is far denser than the beat, so its full level sits well under the music.
const NOISE_TRIM = 0.45;
// Noise feeds the visualizer at a lower weight so it adds shimmer without drowning the beat.
const NOISE_TAP = 0.35;

interface NoiseChannel {
  gain: GainNode;
  source: AudioBufferSourceNode | null;
  buffer: AudioBuffer | null;
}

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

function levelGain(level: number): number {
  const value = Math.max(0, Math.min(100, level)) / 100;
  return value * value;
}

/**
 * Web Audio graph for the studio: a looping generated beat and three noise loops mixed into a
 * master gain, with an analyser tap that drives the visualizer.
 */
export class StudioAudio {
  readonly analyser: AnalyserNode;
  private readonly context: AudioContext;
  private readonly master: GainNode;
  private readonly music: GainNode;
  private readonly noises: Record<NoiseKind, NoiseChannel>;
  private beatBuffer: AudioBuffer | null = null;
  private beatSource: AudioBufferSourceNode | null = null;
  private beatOffset = 0;
  private beatStartedAt = 0;
  private idleTimer: number | undefined;

  static create(): StudioAudio | null {
    const scope = window as Window & { webkitAudioContext?: AudioContextConstructor };
    const Context: AudioContextConstructor | undefined = window.AudioContext
      ?? scope.webkitAudioContext;
    if (!Context) return null;
    // Lets iOS play Web Audio with the ringer switch on silent, like a media app.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    try {
      return new StudioAudio(new Context({ latencyHint: "playback" }));
    } catch {
      return null;
    }
  }

  private constructor(context: AudioContext) {
    this.context = context;
    this.master = context.createGain();
    this.music = context.createGain();
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.78;
    const noiseBus = context.createGain();
    const tap = context.createGain();
    const sink = context.createGain();
    tap.gain.value = NOISE_TAP;
    sink.gain.value = 0;
    this.music.gain.value = 0;
    this.music.connect(this.master);
    noiseBus.connect(this.master);
    this.master.connect(context.destination);
    this.music.connect(this.analyser);
    noiseBus.connect(tap);
    tap.connect(this.analyser);
    // Some engines only pull an analyser that eventually reaches the destination.
    this.analyser.connect(sink);
    sink.connect(context.destination);
    const channel = (): NoiseChannel => {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(noiseBus);
      return { gain, source: null, buffer: null };
    };
    this.noises = { white: channel(), pink: channel(), brown: channel() };
  }

  get beatPlaying(): boolean {
    return this.beatSource !== null;
  }

  /** Must be called from the user gesture that starts audio, or browsers keep it suspended. */
  resume(): Promise<void> {
    window.clearTimeout(this.idleTimer);
    return this.context.state === "running" ? Promise.resolve() : this.context.resume();
  }

  setLevels(volume: number, muted: boolean): void {
    this.ramp(this.master.gain, muted ? 0 : levelGain(volume));
  }

  playBeat(): void {
    if (this.beatSource) return;
    this.beatBuffer ??= this.buffer(renderLofiBeat(BEAT_RATE), BEAT_RATE);
    const source = this.context.createBufferSource();
    source.buffer = this.beatBuffer;
    source.loop = true;
    source.connect(this.music);
    this.music.gain.cancelScheduledValues(this.context.currentTime);
    this.music.gain.setValueAtTime(0, this.context.currentTime);
    this.ramp(this.music.gain, 1);
    source.start(0, this.beatOffset);
    this.beatStartedAt = this.context.currentTime;
    this.beatSource = source;
  }

  pauseBeat(): void {
    const source = this.beatSource;
    if (!source || !this.beatBuffer) return;
    this.beatSource = null;
    const played = this.context.currentTime - this.beatStartedAt;
    this.beatOffset = (this.beatOffset + played) % this.beatBuffer.duration;
    this.ramp(this.music.gain, 0);
    source.stop(this.context.currentTime + RAMP_SECONDS + 0.01);
    this.suspendWhenIdle();
  }

  setNoise(kind: NoiseKind, on: boolean, level: number): void {
    const channel = this.noises[kind];
    const now = this.context.currentTime;
    if (!on) {
      if (!channel.source) return;
      this.ramp(channel.gain.gain, 0);
      channel.source.stop(now + RAMP_SECONDS + 0.01);
      channel.source = null;
      this.suspendWhenIdle();
      return;
    }
    if (!channel.source) {
      channel.buffer ??= this.buffer(renderNoiseStereo(kind, NOISE_RATE), NOISE_RATE);
      const source = this.context.createBufferSource();
      source.buffer = channel.buffer;
      source.loop = true;
      source.connect(channel.gain);
      channel.gain.gain.cancelScheduledValues(now);
      channel.gain.gain.setValueAtTime(0, now);
      source.start();
      channel.source = source;
    }
    this.ramp(channel.gain.gain, levelGain(level) * NOISE_TRIM);
  }

  setNoiseLevel(kind: NoiseKind, level: number): void {
    const channel = this.noises[kind];
    if (channel.source) this.ramp(channel.gain.gain, levelGain(level) * NOISE_TRIM);
  }

  stopAll(): void {
    this.pauseBeat();
    for (const kind of NOISE_KINDS) this.setNoise(kind, false, 0);
  }

  close(): void {
    window.clearTimeout(this.idleTimer);
    this.beatSource = null;
    for (const kind of NOISE_KINDS) this.noises[kind].source = null;
    void this.context.close().catch(() => undefined);
  }

  private ramp(param: AudioParam, value: number): void {
    const now = this.context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + RAMP_SECONDS);
  }

  private busy(): boolean {
    return this.beatSource !== null || NOISE_KINDS.some((kind) => this.noises[kind].source);
  }

  /** Suspends the context once everything is silent, so an idle studio uses no audio CPU. */
  private suspendWhenIdle(): void {
    if (this.busy()) return;
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      if (!this.busy()) void this.context.suspend().catch(() => undefined);
    }, IDLE_SUSPEND_MS);
  }

  private buffer(channels: Float32Array<ArrayBuffer>[], rate: number): AudioBuffer {
    const length = channels[0]?.length ?? 1;
    const buffer = this.context.createBuffer(channels.length, length, rate);
    channels.forEach((data, index) => buffer.copyToChannel(data, index));
    return buffer;
  }
}
