"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { ChevronLeft, Maximize, Minimize, Pause, Play, RotateCcw } from "lucide-react";

import type { GameId, Ticket } from "@/lib/games/leaderboard";
import { PostScore, startRun, TopNine, useRanking } from "./arcade-ranking";
import styles from "./arcade.module.css";

type Controls = {
  start: () => Promise<void>;
  pause: () => void;
  active: boolean;
  full: boolean;
};

type Props = {
  game: GameId;
  title: string;
  score: number;
  playing: boolean;
  finished: boolean;
  moves: string;
  guide: string;
  paintBackdrop: (canvas: HTMLCanvasElement, anchor: HTMLElement | null) => void;
  backdropAnchor?: RefObject<HTMLElement | null>;
  children: (controls: Controls) => ReactNode;
  onStart: (seed: number, ticket: Ticket) => void;
  onPause: () => void;
  onResume: () => void;
  onRestart?: (seed: number, ticket: Ticket) => void;
  tools?: ReactNode;
  again?: string;
  replay?: string;
  result?: string;
  endTitle?: string;
  pad?: ReactNode;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
};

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

function readBest(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

export function Arcade({
  game, title, score, playing, finished, moves, guide, paintBackdrop, backdropAnchor, children,
  onStart, onPause, onResume, onRestart = onStart, tools, again = "Play again",
  replay, result, endTitle = "Round complete", pad, onKeyDown,
}: Props) {
  const area = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const restartDialog = useRef<HTMLDialogElement>(null);
  const ranking = useRanking(game);
  const storageKey = `astraa:${game}:best:v1`;
  const [sessionBest, setSessionBest] = useState(0);
  const savedBest = useSyncExternalStore(subscribeBest, () => readBest(storageKey), () => 0);
  const best = Math.max(savedBest, sessionBest, finished || game === "snake" ? score : 0);
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const [full, setFull] = useState(false);
  const [denied, setDenied] = useState(false);
  const needsFullscreen = phone && !full;
  const [starting, setStarting] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const ready = !ticket && !finished && !playing;
  const paused = !ready && !playing && !finished;
  const active = playing && !needsFullscreen && !starting;
  const snake = game === "snake";
  const interrupt = useEffectEvent(() => {
    if (playing) onPause();
  });

  useEffect(() => {
    const canvas = backdrop.current;
    if (!canvas) return;
    const anchor = backdropAnchor?.current ?? null;
    const observer = new ResizeObserver(() => paintBackdrop(canvas, anchor));
    observer.observe(canvas);
    if (anchor) observer.observe(anchor);
    return () => observer.disconnect();
  }, [paintBackdrop, backdropAnchor]);

  useEffect(() => {
    if (!playing) return;
    if (needsFullscreen) interrupt();
    const hide = () => {
      if (document.hidden) interrupt();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", interrupt);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", interrupt);
    };
  }, [playing, needsFullscreen]);

  useEffect(() => {
    function sync() {
      const isFull = document.fullscreenElement === area.current;
      setFull(isFull);
      if (!isFull) interrupt();
    }
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (best <= savedBest) return;
    try {
      localStorage.setItem(storageKey, String(best));
    } catch {
      return;
    }
  }, [best, savedBest, storageKey]);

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

  function pause() {
    if (playing) onPause();
  }

  function fullscreen() {
    if (!full) {
      void enterFullscreen();
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(pause);
    } else {
      setFull(false);
      pause();
    }
  }

  async function play(mode: "start" | "resume" | "restart" = "start") {
    if (starting) return;
    setStarting(true);
    try {
      if (needsFullscreen && !await enterFullscreen()) return;
      if (mode === "resume") {
        area.current?.focus({ preventScroll: true });
        onResume();
        return;
      }
      pause();
      const run = await startRun(game);
      const element = area.current;
      if (!element || document.hidden || element.querySelector("dialog[open]")) return;
      setSessionBest(best);
      setTicket(run);
      element.focus({ preventScroll: true });
      if (mode === "restart") onRestart(run.seed, run);
      else onStart(run.seed, run);
    } finally {
      setStarting(false);
    }
  }

  const playButton = (
    <button ref={primary} className={styles.play} disabled={starting}
      onClick={() => play(paused ? "resume" : "start")}>
      {needsFullscreen ? <Maximize size={18} aria-hidden /> :
        <Play size={20} fill="currentColor" aria-hidden />}
      {starting ? "Starting…" : paused ? "Resume" : ready ? "Play" : again}
      {!starting && needsFullscreen && " fullscreen"}
    </button>
  );
  const board = children({ start: () => play(), active, pause, full });
  return (
    <section ref={area} aria-label={title} tabIndex={-1} aria-describedby="arcade-guide"
      className={styles.game} data-game={game} data-full={full} data-pad={!!pad && playing}
      onBlur={(event) => {
        if (snake && !event.currentTarget.contains(event.relatedTarget)) pause();
      }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement || event.altKey || event.ctrlKey ||
          event.metaKey || event.currentTarget.querySelector("dialog[open]")) return;
        if (event.key === "Escape" && full && !document.fullscreenElement) setFull(false);
        if (!playing && event.target === area.current && ["Enter", " "].includes(event.key)) {
          event.preventDefault();
          if (!event.repeat) void play(paused ? "resume" : "start");
        } else if (playing && (event.key === "Escape" ||
          (snake && event.key === " " && event.target === area.current))) {
          event.preventDefault();
          pause();
        } else if (active) onKeyDown?.(event);
      }}>
      <div className={styles.backdrop} aria-hidden>
        <canvas ref={backdrop} aria-hidden="true"
          className={game === "sudoku" ? undefined : "absolute inset-0 size-full"}
          style={snake ? { imageRendering: "pixelated" } : game === "sudoku"
            ? { width: "100%", height: "100%" } : undefined} />
      </div>
      <h1 className="sr-only">{title}</h1>
      <div className={snake ? styles.layout : styles.arcade}>
        <header className={styles.hud}>
          <a href="/arcade" aria-label="Back to Arcade" title="Arcade" className={styles.icon}>
            <ChevronLeft size={20} /><span>Arcade</span>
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
            {tools}
            {!needsFullscreen && (
              <button className={styles.icon} onClick={fullscreen}
                aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
                title={full ? "Exit fullscreen" : "Enter fullscreen"}>
                {full ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            )}
          </div>
        </header>
        {snake ? board : <div className={styles.content} inert={!active}>{board}</div>}
        {denied && needsFullscreen && (
          <p role="alert" className={styles.denied}>Allow fullscreen to play.</p>
        )}
        <p id="arcade-guide" className="sr-only">{guide} Press Escape to pause.</p>
        {ready && (
          <div className={snake ? styles.intro : styles.prompt}>
            {playButton}
            {snake ? (
              <>
                <p className={styles.keys}><kbd>↑ ↓ ← →</kbd> or <kbd>W A S D</kbd> to steer</p>
                <p className={styles.touch}>Swipe or tap toward your next turn</p>
              </>
            ) : <p>{guide}</p>}
          </div>
        )}
        {playing && !ticket?.id && <span className={styles.practice}>Practice · offline</span>}
        {playing && pad}
        {(paused || finished) && (
          <div className={styles.result}>
            <h2>{paused ? "Paused" : endTitle}</h2>
            <p>{paused ? guide : result ?? `${score} points`}</p>
            {finished && score > 0 && (
              <PostScore ticket={ticket} moves={moves} ranking={ranking} score={score} />
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {playButton}
              {paused && (
                <button className={styles.icon} title="Restart" onClick={() => {
                  if (snake || game === "dino") void play("restart");
                  else restartDialog.current?.showModal();
                }}
                  aria-label="Restart" disabled={starting}><RotateCcw size={20} /></button>
              )}
            </div>
            {finished && replay && (
              <button className={styles.secondary} onClick={() => play("restart")}
                disabled={starting}>{replay}</button>
            )}
          </div>
        )}
        <dialog ref={restartDialog} className={styles.dialog} aria-labelledby="restart-heading">
          <h2 id="restart-heading" className="text-xl font-semibold">Restart this round?</h2>
          <p>Your progress in this round will be lost.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={styles.secondary} onClick={() => restartDialog.current?.close()}>
              Cancel
            </button>
            <button className={styles.secondary} onClick={() => {
              restartDialog.current?.close();
              void play("restart");
            }}>
              Restart round
            </button>
          </div>
        </dialog>
      </div>
    </section>
  );
}
