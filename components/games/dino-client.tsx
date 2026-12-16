"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowLeft, ArrowUp, ArrowUpRight, Globe2, Pause, Play, RotateCcw } from "lucide-react";
import { useDinoGame } from "@/lib/games/dino/useDinoGame";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DinoCourse } from "./dino-course";

const SHORT_LANDSCAPE_GRID =
  "[@media(orientation:landscape)_and_(max-height:450px)]:grid-cols-[minmax(0,1fr)_10.5rem]";
const SHORT_LANDSCAPE_BUTTON = "[@media(orientation:landscape)_and_(max-height:450px)]:px-2";
const CONTROL = "min-h-11 min-w-11 touch-manipulation rounded-lg";
const STATUS_TEXT = {
  ready: "Ready",
  running: "Running",
  paused: "Paused",
  over: "Run ended",
};

export function DinoClient() {
  const [external, setExternal] = useState(false);
  const { gameState, startGame, jump, pause } = useDinoGame();
  const { phase, score, highScore } = gameState;
  const running = phase === "running";
  const actionLabel = running ? "Jump"
    : phase === "paused" ? "Resume"
    : phase === "over" ? "Play again"
    : "Start run";
  const ActionIcon = running ? ArrowUp : phase === "over" ? RotateCcw : Play;
  const instructions = useId();
  const field = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const local = useRef<HTMLDivElement>(null);
  const externalHeading = useRef<HTMLHeadingElement>(null);
  const returningToLocal = useRef(false);

  useEffect(() => {
    if (external) {
      externalHeading.current?.focus();
    } else if (returningToLocal.current) {
      returningToLocal.current = false;
      action.current?.focus();
    }
  }, [external]);

  useEffect(() => {
    if (phase === "over" && local.current?.contains(document.activeElement)) {
      action.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  function act(): void {
    if (running) {
      jump();
    } else {
      startGame();
      field.current?.focus({ preventScroll: true });
    }
  }

  function pauseLocally(): void {
    pause();
    action.current?.focus({ preventScroll: true });
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>): void {
    if (!running || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      pauseLocally();
    } else if (
      (event.target === field.current || event.target === action.current) &&
      (event.code === "Space" || event.key === "ArrowUp" || event.key === "Enter")
    ) {
      event.preventDefault();
      if (!event.repeat) jump();
    }
  }

  return (
    <section
      aria-labelledby="dino-title"
      className="mx-auto mt-[4.125rem] max-w-3xl sm:mt-14"
    >
      <header
        className="mb-2 flex items-baseline justify-between gap-2 sm:mb-4
          [@media(orientation:landscape)_and_(max-height:450px)]:mb-2"
      >
        <h1 id="dino-title" className="text-[1.7rem] leading-tight font-semibold sm:text-4xl">
          Dino Jump
        </h1>
        <p className="text-right font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground">
          ASTRAA ARCADE
        </p>
      </header>

      {external ? (
        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-2 font-mono text-xs text-muted-foreground">
            EXTERNAL GAME
          </div>
          <div className="space-y-4 p-4 sm:p-6">
            <h2
              ref={externalHeading}
              tabIndex={-1}
              className="text-xl font-semibold focus-visible:outline-none"
            >
              Play on chromedino.com
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
              We don&apos;t embed this game: the site restricts framing without permission.
              The link opens a new tab on a separate site, which may use cookies,
              analytics and ads.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild className={CONTROL}>
                <a
                  href="https://chromedino.com/"
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  Open external site <ArrowUpRight aria-hidden="true" />
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                className={CONTROL}
                onClick={() => {
                  returningToLocal.current = true;
                  setExternal(false);
                }}
              >
                <ArrowLeft aria-hidden="true" /> Back to local play
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              If the site is blocked or doesn&apos;t load, close that tab and return to local play.
              You can try the link again at any time.
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={local}
          onKeyDown={handleKeys}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) pause();
          }}
          className={cn(
            "grid items-start gap-2 sm:gap-3 md:grid-cols-[minmax(0,1fr)_11rem]",
            SHORT_LANDSCAPE_GRID,
          )}
        >
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-1.5">
              <p role="status" className="flex items-center gap-2 text-xs sm:text-sm">
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
                {STATUS_TEXT[phase]}
                {phase === "over" && <span className="sr-only">. Final score: {score}.</span>}
              </p>
              <div className="flex gap-x-3 font-mono text-xs tabular-nums sm:text-sm">
                <span>Score <strong>{score}</strong></span>
                <span className="text-muted-foreground">Best <strong>{highScore}</strong></span>
              </div>
            </div>
            <button
              ref={field}
              type="button"
              aria-label={`${actionLabel} on the playfield`}
              aria-describedby={instructions}
              onClick={act}
              className={cn(
                "relative block w-full cursor-pointer overflow-hidden border-t border-border",
                "focus-visible:outline-2 focus-visible:-outline-offset-4",
                "focus-visible:outline-ring",
                running ? "touch-none" : "touch-manipulation",
              )}
            >
              <DinoCourse state={gameState} />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-3 font-mono
                  text-[0.625rem] tracking-[0.14em] text-muted-foreground sm:top-3 sm:text-xs"
              >
                01 / BASIN SURVEY
              </span>
            </button>
            <p
              className="flex justify-between gap-2 border-t border-border px-3 py-1.5 font-mono
                text-[0.65rem] tracking-wide text-muted-foreground
                [@media(orientation:landscape)_and_(max-height:450px)]:hidden"
            >
              <span>FIELD NOTES</span>
              <span>STRATA TRAIL</span>
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-card p-2.5 sm:p-3">
            <div
              className={cn(
                "grid gap-2 md:grid-cols-1",
                running && "grid-cols-[minmax(0,1fr)_auto]",
              )}
            >
              <Button
                ref={action}
                type="button"
                className={cn(CONTROL, SHORT_LANDSCAPE_BUTTON, "w-full")}
                aria-describedby={instructions}
                onClick={act}
              >
                <ActionIcon aria-hidden="true" /> {actionLabel}
              </Button>
              {running && (
                <Button
                  type="button"
                  variant="outline"
                  className={cn(CONTROL, SHORT_LANDSCAPE_BUTTON)}
                  onClick={pauseLocally}
                >
                  <Pause aria-hidden="true" /> Pause
                </Button>
              )}
            </div>
            <p id={instructions} className="text-xs leading-relaxed text-muted-foreground">
              {phase === "over" ? (
                <>Pip hit a marker. Play again to start at the trailhead.</>
              ) : (
                <>Help Pip hop the markers. Tap the trail or use Space or ↑. Esc pauses.</>
              )}
            </p>
            <Button
              type="button"
              variant="ghost"
              className={cn(
                CONTROL,
                "w-full justify-start rounded-none border-t border-border px-1 text-xs",
              )}
              onClick={() => {
                pause();
                setExternal(true);
              }}
            >
              <Globe2 aria-hidden="true" /> External game
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
