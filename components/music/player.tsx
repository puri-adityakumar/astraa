"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { ambientWave } from "@/lib/music/ambient";
import { updateStudio } from "@/lib/music/studio-store";
import { cn } from "@/lib/utils";
import { studioControl, studioField, studioMuted } from "./studio-styles";
import type { StudioVariant } from "./studio-styles";

const BUFFER_TIMEOUT_MS = 12_000;
const LOCAL_NAME = "Still Air";

export interface StudioStream {
  name: string;
  url: string;
}

type Source = "local" | "remote";
type Playback = "idle" | "loading" | "buffering" | "playing" | "paused" | "error";

interface Attempt {
  audio: HTMLAudioElement;
  events: AbortController;
  source: Source;
  timeout: number | undefined;
}

function clearWatchdog(attempt: Attempt): void {
  window.clearTimeout(attempt.timeout);
  attempt.timeout = undefined;
}

export function MusicPlayer({
  variant, volume, muted, stream,
}: {
  variant: StudioVariant;
  volume: number;
  muted: boolean;
  stream?: StudioStream;
}) {
  const [source, setSource] = useState<Source>("local");
  const [playback, setPlayback] = useState<Playback>("idle");
  const [error, setError] = useState("");
  const [deviceVolume, setDeviceVolume] = useState(false);
  const audioHost = useRef<HTMLDivElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const active = useRef<Attempt | null>(null);
  const localUrl = useRef("");
  const localPosition = useRef(0);
  const panel = variant === "panel";
  const remote = source === "remote" ? stream : undefined;
  const name = remote?.name ?? LOCAL_NAME;

  function release() {
    const attempt = active.current;
    active.current = null;
    if (!attempt) return;
    clearWatchdog(attempt);
    attempt.events.abort();
    attempt.audio.pause();
    attempt.audio.removeAttribute("src");
    attempt.audio.load();
    attempt.audio.remove();
  }

  useEffect(() => {
    const onLeave = () => {
      if (!active.current) return;
      release();
      setPlayback("paused");
    };
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      release();
      if (localUrl.current) URL.revokeObjectURL(localUrl.current);
      localUrl.current = "";
    };
  }, []);

  function applyLevels(attempt: Attempt, nextVolume: number, nextMuted: boolean) {
    attempt.audio.muted = nextMuted;
    attempt.audio.volume = nextVolume / 100;
    setDeviceVolume(Math.abs(attempt.audio.volume - nextVolume / 100) > 0.001);
  }

  useEffect(() => {
    if (active.current) applyLevels(active.current, volume, muted);
  }, [volume, muted]);

  function choose(next: Source) {
    release();
    localPosition.current = 0;
    setSource(next);
    setPlayback("idle");
    setError("");
  }

  function play() {
    release();
    setPlayback("loading");
    setError("");
    const audio = document.createElement("audio");
    const events = new AbortController();
    const attempt: Attempt = { audio, events, source, timeout: undefined };
    active.current = attempt;

    function fail(message: string) {
      if (active.current !== attempt) return;
      release();
      setError(message);
      setPlayback("error");
    }

    function watch() {
      if (attempt.timeout === undefined) {
        attempt.timeout = window.setTimeout(() => fail(`${name} did not respond.`), BUFFER_TIMEOUT_MS);
      }
    }

    function buffering() {
      if (active.current !== attempt || audio.paused) return;
      setPlayback((current) => current === "loading" ? "loading" : "buffering");
      watch();
    }

    function on(event: string, listener: () => void) {
      audio.addEventListener(event, listener, { signal: events.signal });
    }

    on("playing", () => {
      if (active.current !== attempt || audio.paused) return;
      clearWatchdog(attempt);
      setPlayback("playing");
    });
    on("waiting", buffering);
    on("stalled", () => { if (audio.readyState < 3) buffering(); });
    on("error", () => fail(`${name} could not load.`));
    on("ended", () => fail(`${name} stopped.`));
    on("pause", () => {
      if (active.current !== attempt || audio.ended || audio.error) return;
      if (attempt.source === "local") localPosition.current = audio.currentTime;
      release();
      setPlayback("paused");
    });
    if (!remote && localPosition.current > 0) {
      on("loadedmetadata", () => { audio.currentTime = localPosition.current; });
    }

    try {
      applyLevels(attempt, volume, muted);
      audio.preload = "none";
      audio.loop = !remote;
      if (!remote && !localUrl.current) {
        localUrl.current = URL.createObjectURL(new Blob([ambientWave()], { type: "audio/wav" }));
      }
      audioHost.current?.append(audio);
      audio.src = remote?.url ?? localUrl.current;
      watch();
      void audio.play().catch(() => fail(`${name} could not start.`));
    } catch {
      fail(`${name} could not start.`);
    }
  }

  function pause() {
    if (active.current?.source === "local") {
      localPosition.current = active.current.audio.currentTime;
    }
    release();
    setPlayback("paused");
  }

  function changeLevels(nextVolume: number, nextMuted: boolean) {
    updateStudio((current) => ({ ...current, volume: nextVolume, muted: nextMuted }));
  }

  const pending = playback === "loading" || playback === "buffering";
  const playing = playback === "playing";
  const label = pending ? "Stop loading"
    : playing ? "Pause audio"
    : playback === "error" ? "Retry audio"
    : remote ? "Play stream" : "Play local audio";
  const status = {
    idle: "Not playing",
    loading: remote ? `Connecting to ${name}…` : `Starting ${name}…`,
    buffering: `Buffering ${name}…`,
    playing: `Playing ${name}`,
    paused: "Audio paused",
    error,
  }[playback];

  return (
    <section aria-labelledby="lofi-audio" className="min-w-0 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="lofi-audio" className={panel ? "text-sm font-medium" : "text-lg font-semibold"}>
          {panel ? "audio" : "Listening room"}
        </h2>
        {!panel && (
          <svg
            aria-hidden="true"
            viewBox="0 0 96 22"
            className="h-5 w-20 shrink-0 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          >
            <path d="M0 11h11l6-5 6 10 7-14 7 18 6-9h8l7-7 7 13 7-10 5 4h19" />
          </svg>
        )}
      </div>
      {stream ? (
        <div className="grid gap-1.5">
          <label htmlFor="lofi-source" className={cn("text-xs", studioMuted(variant))}>
            Audio source
          </label>
          <select
            id="lofi-source"
            value={source}
            onChange={(event) => choose(event.target.value === "remote" ? "remote" : "local")}
            className={studioField(variant)}
          >
            <option value="local">{LOCAL_NAME} (local)</option>
            <option value="remote">{stream.name} (external stream)</option>
          </select>
        </div>
      ) : (
        <p className="text-sm font-medium">{LOCAL_NAME} · Ambient loop</p>
      )}
      <p className={cn("text-xs", studioMuted(variant))}>
        {remote
          ? `Play connects directly to ${new URL(remote.url).hostname} and shares your IP with it.`
          : "Generated in your browser. No stream or download required."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          ref={playButton}
          type="button"
          className={studioControl(variant, true)}
          onClick={playing || pending ? pause : play}
        >
          {!panel && (playing || pending
            ? <Pause aria-hidden="true" className="size-4" />
            : <Play aria-hidden="true" className="size-4" />)}
          {label}
        </button>
        <button
          type="button"
          aria-label={muted ? "Unmute audio" : "Mute audio"}
          className={studioControl(variant)}
          onClick={() => changeLevels(volume, !muted)}
        >
          {panel ? (muted ? "Unmute" : "Mute") : muted
            ? <VolumeX aria-hidden="true" className="size-4" />
            : <Volume2 aria-hidden="true" className="size-4" />}
        </button>
        {remote && playback === "error" && (
          <button
            type="button"
            className={studioControl(variant)}
            onClick={() => { choose("local"); playButton.current?.focus(); }}
          >
            Use local audio
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3">
        <label htmlFor="lofi-volume" className="text-xs">Volume</label>
        <input
          id="lofi-volume"
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          disabled={deviceVolume}
          onChange={(event) => changeLevels(event.target.valueAsNumber, muted)}
          className={cn(
            "h-11 min-w-16 flex-1 cursor-pointer focus-visible:outline-2",
            panel
              ? "accent-term-accent focus-visible:outline-term-accent"
              : "accent-primary focus-visible:outline-primary",
          )}
        />
        <span aria-hidden="true" className={cn("text-xs tabular-nums", studioMuted(variant))}>
          {deviceVolume ? "Device controlled" : `${volume}%`}
        </span>
      </div>
      <p role="status" className={cn("text-xs", studioMuted(variant))}>
        {status}{muted && playing ? " · Muted" : ""}
      </p>
      {deviceVolume && <p className="text-xs">Use your device’s volume controls.</p>}
      <div ref={audioHost} hidden />
    </section>
  );
}
