"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, Gamepad2, Maximize,
  Minimize, Pause, Play, RotateCcw,
} from "lucide-react";

import { useSnakeGame } from "@/lib/games/snake/useSnakeGame";
import type { Direction } from "@/lib/games/snake/types";
import { SnakeArena } from "./snake-arena";
import { PostScore, startRun, TopNine, useRanking } from "./snake-ranking";
import { SnakeSky } from "./snake-sky";
import styles from "./snake-client.module.css";

const KEYS: Record<string, Direction> = {
  arrowup: "UP", w: "UP", arrowdown: "DOWN", s: "DOWN",
  arrowleft: "LEFT", a: "LEFT", arrowright: "RIGHT", d: "RIGHT",
};
const PAD = [
  ["LEFT", ArrowLeft], ["UP", ArrowUp], ["DOWN", ArrowDown], ["RIGHT", ArrowRight],
] as const;
const BEST = "astraa:snake:best:v1";
const PHONE = "(max-width: 599px), (max-width: 959px) and (max-height: 520px)";

function subscribePhone(notify: () => void) {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function isPhone(): boolean {
  return window.matchMedia(PHONE).matches;
}

function subscribeBest(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
}

export function SnakeClient() {
  const { game, dispatch, ticket, moves } = useSnakeGame();
  const { phase, score } = game;
  const playing = phase === "playing";
  const ready = phase === "ready";
  const paused = phase === "paused";
  const finished = !playing && !ready && !paused;
  const area = useRef<HTMLElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const ranking = useRanking();
  const [pad, setPad] = useState(false);
  const [sessionBest, setSessionBest] = useState(0);
  const savedBest = useSyncExternalStore(subscribeBest, readBest, () => 0);
  const best = Math.max(savedBest, sessionBest, score);
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const [full, setFull] = useState(false);
  const [denied, setDenied] = useState(false);
  const needsFullscreen = phone && !full;
  const [starting, setStarting] = useState(false);
  const [practice, setPractice] = useState(false);
  const pause = () => dispatch({ type: "pause" });
  const steer = (direction: Direction) => dispatch({ type: "turn", direction });

  useEffect(() => {
    if (playing && needsFullscreen) dispatch({ type: "pause" });
  }, [playing, needsFullscreen, dispatch]);

  useEffect(() => {
    function sync() {
      const isFull = document.fullscreenElement === area.current;
      setFull(isFull);
      if (!isFull) dispatch({ type: "pause" });
    }
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [dispatch]);

  useEffect(() => {
    if (score <= savedBest) return;
    try {
      localStorage.setItem(BEST, String(score));
    } catch {
      return;
    }
  }, [score, savedBest]);

  useEffect(() => {
    if (ready) {
      area.current?.focus({ preventScroll: true });
    } else if (!playing && !area.current?.querySelector("dialog[open]")) {
      primary.current?.focus({ preventScroll: true });
    }
  }, [playing, ready]);

  async function enterFullscreen(): Promise<boolean> {
    const element = area.current;
    if (!element) return false;
    setDenied(false);
    if (!document.fullscreenEnabled || !element.requestFullscreen) {
      setFull(true);
      return true;
    }
    try {
      await element.requestFullscreen({ navigationUI: "hide" });
      setFull(true);
      return true;
    } catch {
      setDenied(true);
      return false;
    }
  }

  function fullscreen() {
    if (!full) {
      void enterFullscreen();
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => pause());
    } else {
      setFull(false);
      pause();
    }
  }

  async function play(restart = false) {
    if (starting) return;
    setStarting(true);
    if (needsFullscreen && !await enterFullscreen()) {
      setStarting(false);
      return;
    }
    if (paused && !restart) {
      setStarting(false);
      area.current?.focus({ preventScroll: true });
      dispatch({ type: "resume" });
      return;
    }
    setSessionBest(best);
    const run = await startRun();
    setStarting(false);
    if (!area.current || document.hidden || area.current.querySelector("dialog[open]")) return;
    setPractice(!run.id);
    area.current.focus({ preventScroll: true });
    dispatch({ type: "start", ticket: run });
  }

  const playButton = (
    <button ref={primary} className={styles.play} onClick={() => play()} disabled={starting}>
      {needsFullscreen ? <Maximize size={18} aria-hidden /> :
        <Play size={20} fill="currentColor" aria-hidden />}
      {starting ? "Starting…" : paused ? "Resume" : ready ? "Play" : "Play again"}
      {!starting && needsFullscreen && " fullscreen"}
    </button>
  );

  return (
    <section ref={area} aria-label="Snake" tabIndex={-1} aria-describedby="snake-guide"
      className={styles.game} data-full={full} data-pad={pad && playing}
      onBlur={(event) => {
        if (playing && !event.currentTarget.contains(event.relatedTarget)) pause();
      }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement || event.altKey || event.ctrlKey ||
          event.metaKey || event.currentTarget.querySelector("dialog[open]")) return;
        if (event.key === "Escape" && full && !document.fullscreenElement) setFull(false);
        const direction = KEYS[event.key.toLowerCase()];
        if (!playing && event.target === area.current && ["Enter", " "].includes(event.key)) {
          event.preventDefault();
          if (!event.repeat) play();
        } else if (playing && direction) {
          event.preventDefault();
          if (!event.repeat) steer(direction);
        } else if (playing && (event.key === "Escape" ||
          (event.key === " " && event.target === area.current))) {
          event.preventDefault();
          pause();
        }
      }}>
      <SnakeSky />
      <h1 className="sr-only">Snake</h1>
      <div className={styles.layout}>
        <header className={styles.hud}>
          <a href="/games" aria-label="Back to Arcade" title="Arcade" className={styles.icon}>
            <ChevronLeft size={20} />
            <span>Arcade</span>
          </a>
          <TopNine ranking={ranking} pause={pause} score={score} best={best} />
          <div className={styles.cluster}>
            {playing && (
              <button className={styles.icon} onClick={pause} aria-label="Pause" title="Pause"
                onPointerUp={(event) => {
                  if (event.pointerType === "touch") pause();
                }}>
                <Pause size={18} fill="currentColor" />
              </button>
            )}
            <button className={styles.icon} aria-pressed={pad} title="Direction pad"
              aria-label="Direction pad" onClick={() => setPad(!pad)}>
              <Gamepad2 size={21} />
            </button>
            {!needsFullscreen && (
              <button className={styles.icon} onClick={fullscreen}
                aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
                title={full ? "Exit fullscreen" : "Enter fullscreen"}>
                {full ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            )}
          </div>
        </header>
        <SnakeArena game={game} steer={steer} />
        {denied && needsFullscreen && (
          <p role="alert" className={styles.denied}>Allow fullscreen to play.</p>
        )}
        <p role="status" className="sr-only">{phase}. Score: {score}.</p>
        <p id="snake-guide" className="sr-only">
          Collect diamonds. Avoid walls and your tail. Steer with arrows, WASD, taps or swipes.
          Press Escape or Space to pause. Enable the direction pad for buttons.
        </p>
        {ready && (
          <div className={styles.intro}>
            {playButton}
            <p className={styles.keys}><kbd>↑ ↓ ← →</kbd> or <kbd>W A S D</kbd> to steer</p>
            <p className={styles.touch}>Swipe or tap toward your next turn</p>
          </div>
        )}
        {playing && practice && <span className={styles.practice}>Practice · offline</span>}
        {playing && pad && (
          <div className={styles.pad} role="group" aria-label="Direction controls">
            {PAD.map(([direction, Icon]) => (
              <button className={styles.icon} key={direction} aria-label={`Steer ${direction}`}
                onClick={() => steer(direction)}><Icon size={20} /></button>
            ))}
          </div>
        )}
        {(paused || finished) && (
          <div className={styles.result}>
            <h2>{paused ? "Paused" : phase === "won" ? "Board cleared!" : "Game over"}</h2>
            <p>{paused ? "Collect diamonds. Avoid walls and your tail."
              : `${score} ${score === 1 ? "point" : "points"} · ${phase === "self" ? "Hit your tail" :
                phase === "wall" ? "Hit a wall" : "Perfect run"}`}</p>
            {finished && score > 0 && (
              <PostScore ticket={ticket} moves={moves} update={ranking.update} />
            )}
            <div className="flex items-center justify-center gap-3">
              {playButton}
              {paused && (
                <button className={styles.icon} onClick={() => play(true)} title="Restart"
                  aria-label="Restart" disabled={starting}><RotateCcw size={20} /></button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
