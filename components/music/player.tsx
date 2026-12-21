"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { logError } from "@/lib/error-handler";
import { BEAT_BPM, BEAT_TITLE } from "@/lib/music/lofi-beat";
import { NOISE_KINDS } from "@/lib/music/noise";
import { updateStudio } from "@/lib/music/studio-store";
import { cn } from "@/lib/utils";
import { BatteryScreen } from "./battery-screen";
import { LOFI_GIRL, LofiGirlScreen } from "./lofi-girl-screen";
import { StudioAudio } from "./studio-audio";
import { studioControl, studioMuted } from "./studio-styles";
import type { NoiseKind } from "@/lib/music/noise";
import type { MusicSource, NoiseLevels } from "@/lib/music/session";
import type { StudioVariant } from "./studio-styles";

type Beat = "idle" | "starting" | "playing" | "paused";

const SOURCES: readonly { value: MusicSource; label: string }[] = [
  { value: "beat", label: "Studio beat" },
  { value: "lofi-girl", label: "Lofi Girl" },
];
const NOISE_LABELS: Record<NoiseKind, string> = { white: "White", pink: "Pink", brown: "Brown" };
const NOISE_DOTS: Record<StudioVariant, Record<NoiseKind, string>> = {
  page: { white: "bg-white ring-1 ring-black/25", pink: "bg-pink-300", brown: "bg-amber-700" },
  panel: { white: "bg-term-fg", pink: "bg-term-red", brown: "bg-term-yellow" },
};
const ALL_OFF: Record<NoiseKind, boolean> = { white: false, pink: false, brown: false };

function listNames(names: string[]): string {
  if (names.length < 2) return names.join("");
  const lower = names.map((name, index) => (index === 0 ? name : name.toLowerCase()));
  return `${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]}`;
}

export function MusicPlayer({
  variant, volume, muted, source, noise,
}: {
  variant: StudioVariant;
  volume: number;
  muted: boolean;
  source: MusicSource;
  noise: NoiseLevels;
}) {
  const [beat, setBeat] = useState<Beat>("idle");
  const [noiseOn, setNoiseOn] = useState(ALL_OFF);
  const [lofiLoaded, setLofiLoaded] = useState(false);
  const [error, setError] = useState("");
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const engine = useRef<StudioAudio | null>(null);
  const startToken = useRef(0);
  const panel = variant === "panel";

  useEffect(() => {
    const token = startToken;
    const audio = engine;
    const onLeave = () => {
      token.current += 1;
      audio.current?.stopAll();
      setBeat((current) => (current === "idle" ? current : "paused"));
      setNoiseOn(ALL_OFF);
    };
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      token.current += 1;
      audio.current?.close();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setLevels(volume, muted);
  }, [volume, muted]);

  useEffect(() => {
    for (const kind of NOISE_KINDS) engine.current?.setNoiseLevel(kind, noise[kind]);
  }, [noise]);

  function ensureEngine(): StudioAudio | null {
    if (!engine.current) {
      const created = StudioAudio.create();
      if (!created) {
        setError("This browser can’t play generated audio.");
        return null;
      }
      engine.current = created;
      setAnalyser(created.analyser);
    }
    const audio = engine.current;
    audio.setLevels(volume, muted);
    audio.resume().catch((cause: unknown) => {
      logError(cause, { context: "music.resume" });
      setError("Audio could not start. Try again.");
    });
    return audio;
  }

  function playBeat() {
    const audio = ensureEngine();
    if (!audio) return;
    setError("");
    setBeat("starting");
    const token = ++startToken.current;
    // The first play renders the loop (~0.1 s), so let "Starting" paint before that work.
    requestAnimationFrame(() => window.setTimeout(() => {
      if (token !== startToken.current || engine.current !== audio) return;
      try {
        audio.playBeat();
        setBeat("playing");
      } catch (cause) {
        logError(cause, { context: "music.beat" });
        setError(`${BEAT_TITLE} could not start.`);
        setBeat("idle");
      }
    }, 0));
  }

  function pauseBeat() {
    startToken.current += 1;
    engine.current?.pauseBeat();
    setBeat("paused");
  }

  function toggleNoise(kind: NoiseKind) {
    const on = !noiseOn[kind];
    if (on) {
      const audio = ensureEngine();
      if (!audio) return;
      try {
        audio.setNoise(kind, true, noise[kind]);
      } catch (cause) {
        logError(cause, { context: "music.noise", kind });
        setError(`${NOISE_LABELS[kind]} noise could not start.`);
        return;
      }
      setError("");
    } else {
      engine.current?.setNoise(kind, false, noise[kind]);
    }
    setNoiseOn((current) => ({ ...current, [kind]: on }));
  }

  function choose(next: MusicSource) {
    if (next === source) return;
    if (beat === "playing" || beat === "starting") pauseBeat();
    setLofiLoaded(false);
    setError("");
    updateStudio((current) => ({ ...current, source: next }));
  }

  function changeLevels(nextVolume: number, nextMuted: boolean) {
    updateStudio((current) => ({ ...current, volume: nextVolume, muted: nextMuted }));
  }

  function changeNoise(kind: NoiseKind, level: number) {
    updateStudio((current) => ({ ...current, noise: { ...current.noise, [kind]: level } }));
  }

  const playing = beat === "playing";
  const pending = beat === "starting";
  const onNoises = NOISE_KINDS.filter((kind) => noiseOn[kind]);
  const audible = playing || onNoises.length > 0;
  const beatSource = source === "beat";
  const rule = panel ? "border-term-border" : "border-border";
  const screenColors = panel ? "bg-term-bg text-term-accent" : "bg-[#05070d] text-[#6d8cff]";
  const range = cn(
    "h-11 min-w-16 flex-1 cursor-pointer focus-visible:outline-2",
    panel
      ? "accent-term-accent focus-visible:outline-term-accent"
      : "accent-primary focus-visible:outline-primary",
  );
  const status = error || [
    beatSource
      ? {
        idle: "Beat not playing",
        starting: `Starting ${BEAT_TITLE}…`,
        playing: `Playing ${BEAT_TITLE}`,
        paused: "Beat paused",
      }[beat]
      : lofiLoaded ? "Lofi Girl is on screen" : "Lofi Girl not loaded",
    ...(onNoises.length > 0
      ? [`${listNames(onNoises.map((kind) => NOISE_LABELS[kind]))} noise on`]
      : []),
    ...(muted && audible ? ["Muted"] : []),
  ].join(" · ");

  return (
    <section
      aria-labelledby="lofi-audio"
      className={cn("flex min-w-0 flex-col", panel ? "gap-3" : "gap-4")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id="lofi-audio" className={panel ? "text-sm font-medium" : "text-lg font-semibold"}>
          {panel ? "audio" : "Listening room"}
        </h2>
        <div
          role="group"
          aria-label="Music source"
          className={panel
            ? "flex gap-2"
            : "flex h-10 shrink-0 items-center gap-0.5 rounded-lg bg-muted p-1"}
        >
          {SOURCES.map(({ value, label }) => {
            const selected = source === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(value)}
                className={panel ? studioControl(variant, selected) : cn(
                  "relative flex h-8 min-w-11 items-center justify-center rounded-md px-3",
                  "text-xs font-semibold transition-colors",
                  "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={cn(
        "relative aspect-video min-h-[200px] w-full min-w-[200px] overflow-hidden",
        panel
          ? "max-w-[32rem] border border-term-border bg-term-bg"
          : "rounded-xl bg-[#05070d] ring-1 ring-black/10 dark:ring-white/10",
      )}>
        {beatSource ? (
          <>
            <BatteryScreen analyser={analyser} active={audible} className={screenColors} />
            <p
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute bottom-2 left-3 font-mono text-[0.625rem] uppercase",
                "tracking-[0.2em]",
                panel ? "text-term-muted" : "text-white/55",
              )}
            >
              Battery
            </p>
          </>
        ) : (
          <LofiGirlScreen
            loaded={lofiLoaded}
            onLoad={() => setLofiLoaded(true)}
            variant={variant}
            screenClass={screenColors}
          />
        )}
      </div>

      <div className="min-w-0">
        <p className={cn("truncate", panel ? "text-sm" : "font-semibold")}>
          {beatSource ? BEAT_TITLE : LOFI_GIRL.title}
        </p>
        <p className={cn("text-xs", studioMuted(variant))}>
          {beatSource
            ? `Generated lofi beat · ${BEAT_BPM} BPM · made in your browser`
            : (
              <>
                {LOFI_GIRL.channel} on YouTube. Use its player to pause or change its volume.{" "}
                <a
                  href={LOFI_GIRL.streams}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "underline underline-offset-2",
                    panel ? "text-term-accent" : "text-foreground hover:text-primary",
                  )}
                >
                  Open on YouTube
                </a>
              </>
            )}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {beatSource && (
          <button
            type="button"
            className={cn(studioControl(variant, true), !panel && "rounded-full px-4")}
            onClick={playing || pending ? pauseBeat : playBeat}
          >
            {!panel && (playing || pending
              ? <Pause aria-hidden="true" className="size-4" />
              : <Play aria-hidden="true" className="size-4" />)}
            {playing || pending ? "Pause beat" : "Play beat"}
          </button>
        )}
        <button
          type="button"
          aria-label={muted ? "Unmute" : "Mute"}
          className={cn(studioControl(variant), !panel && "rounded-full")}
          onClick={() => changeLevels(volume, !muted)}
        >
          {panel ? (muted ? "Unmute" : "Mute") : muted
            ? <VolumeX aria-hidden="true" className="size-4" />
            : <Volume2 aria-hidden="true" className="size-4" />}
        </button>
        <label htmlFor="lofi-volume" className="sr-only">
          {beatSource ? "Volume" : "Noise volume"}
        </label>
        <input
          id="lofi-volume"
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          onChange={(event) => changeLevels(event.target.valueAsNumber, muted)}
          className={range}
        />
        <span
          aria-hidden="true"
          className={cn("w-9 shrink-0 text-right text-xs tabular-nums", studioMuted(variant))}
        >
          {volume}%
        </span>
      </div>

      <div role="group" aria-labelledby="lofi-noise" className={cn("border-t pt-3", rule)}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 pb-1">
          <h3 id="lofi-noise" className={panel ? "text-sm" : "text-sm font-semibold"}>
            {panel ? "noise" : "Noise"}
          </h3>
          <p className={cn("text-xs", studioMuted(variant))}>
            Made in your browser. Mix it with any music.
          </p>
        </div>
        {NOISE_KINDS.map((kind) => (
          <div key={kind} className="flex items-center gap-3">
            <button
              type="button"
              aria-pressed={noiseOn[kind]}
              aria-label={`${NOISE_LABELS[kind]} noise`}
              onClick={() => toggleNoise(kind)}
              className={cn(
                studioControl(variant, noiseOn[kind]),
                "w-24 shrink-0 justify-start",
                !panel && "rounded-full text-sm font-semibold",
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-full", NOISE_DOTS[variant][kind])}
              />
              {NOISE_LABELS[kind]}
            </button>
            <label htmlFor={`lofi-noise-${kind}`} className="sr-only">
              {NOISE_LABELS[kind]} noise level
            </label>
            <input
              id={`lofi-noise-${kind}`}
              type="range"
              min={0}
              max={100}
              step={1}
              value={noise[kind]}
              onChange={(event) => changeNoise(kind, event.target.valueAsNumber)}
              className={range}
            />
            <span
              aria-hidden="true"
              className={cn("w-9 shrink-0 text-right text-xs tabular-nums", studioMuted(variant))}
            >
              {noise[kind]}%
            </span>
          </div>
        ))}
      </div>

      <p role="status" className={cn("text-xs", studioMuted(variant))}>{status}</p>
    </section>
  );
}
