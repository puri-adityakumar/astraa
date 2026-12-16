"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { GRID_SIZE } from "@/lib/games/snake/snake-game";
import { useSnakeGame } from "@/lib/games/snake/useSnakeGame";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { KeyboardEvent } from "react";
import type { Direction, GamePhase, GameState } from "@/lib/games/snake/types";
import styles from "./snake-client.module.css";

const DIRECTIONS = [
  { direction: "UP", key: "ArrowUp", label: "Steer up", icon: ArrowUp, position: "col-start-2" },
  {
    direction: "LEFT", key: "ArrowLeft", label: "Steer left", icon: ArrowLeft,
    position: "row-start-2",
  },
  {
    direction: "DOWN", key: "ArrowDown", label: "Steer down", icon: ArrowDown,
    position: "row-start-2",
  },
  {
    direction: "RIGHT", key: "ArrowRight", label: "Steer right", icon: ArrowRight,
    position: "row-start-2",
  },
] as const;

const STATUS: Record<GamePhase, { label: string; action: string; message: string }> = {
  ready: { label: "Ready", action: "Start", message: "The snake starts by moving right." },
  playing: { label: "Playing", action: "Pause", message: "" },
  paused: { label: "Paused", action: "Resume", message: "Resume when you’re ready." },
  wall: { label: "Game over", action: "Play again", message: "You hit a wall." },
  self: { label: "Game over", action: "Play again", message: "You hit your tail." },
  won: { label: "Board cleared", action: "Play again", message: "You filled every square!" },
};

const GRID_LINES = Array.from({ length: GRID_SIZE - 1 }, (_, index) => {
  const n = index + 1;
  return `M${n} 0v${GRID_SIZE}M0 ${n}h${GRID_SIZE}`;
}).join("");

function BoardArt({ snake, food }: Pick<GameState, "snake" | "food">) {
  const head = snake[0];
  return (
    <svg
      aria-hidden="true"
      className="block h-auto w-full bg-muted"
      viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
    >
      <path d={GRID_LINES} fill="none" className="stroke-border" strokeWidth=".045" />
      {snake.map(({ x, y }) => (
        <rect
          key={`${x},${y}`}
          x={x + 0.08}
          y={y + 0.08}
          width=".84"
          height=".84"
          rx=".13"
          className="fill-primary"
        />
      ))}
      {head && <circle cx={head.x + 0.5} cy={head.y + 0.5} r=".15" className="fill-muted" />}
      {food && (
        <path
          d="M.5 .09 .91 .5 .5 .91 .09 .5Z"
          transform={`translate(${food.x} ${food.y})`}
          fill="#ffda4b"
          className="stroke-foreground"
          strokeWidth=".075"
        />
      )}
    </svg>
  );
}

export function SnakeClient() {
  const { game, dispatch } = useSnakeGame();
  const { phase, score } = game;
  const status = STATUS[phase];
  const playing = phase === "playing";
  const finished = phase === "wall" || phase === "self" || phase === "won";
  const area = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (finished && area.current?.contains(document.activeElement)) {
      primary.current?.focus({ preventScroll: true });
    }
  }, [finished]);

  const start = (type: "start" | "resume") => {
    board.current?.focus({ preventScroll: true });
    dispatch({ type });
  };

  const steer = (direction: Direction) => dispatch({ type: "turn", direction });

  const handleKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (!playing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      dispatch({ type: "pause" });
      primary.current?.focus({ preventScroll: true });
      return;
    }
    const turn = DIRECTIONS.find(({ key }) => key === event.key);
    if (!turn) return;
    event.preventDefault();
    if (!event.repeat) steer(turn.direction);
  };

  return (
    <section
      ref={area}
      aria-labelledby="snake-title"
      className={styles.game}
      onKeyDown={handleKeys}
      onBlur={(event) => {
        if (playing && !event.currentTarget.contains(event.relatedTarget)) {
          dispatch({ type: "pause" });
        }
      }}
    >
      <header className="mb-2 flex flex-wrap items-end justify-between gap-x-4 sm:mb-4">
        <h1 id="snake-title" className="text-3xl font-semibold leading-tight sm:text-4xl">
          Snake
        </h1>
        <p className="pb-0.5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Astraa arcade
        </p>
      </header>

      <div className={styles.layout}>
        <div className="w-full overflow-hidden rounded-lg border bg-card">
          <div className={cn(
            styles.scoreboard,
            "flex items-center justify-between gap-2 border-b px-3 py-1 font-mono",
          )}>
            <p aria-hidden="true" className="flex items-center gap-2 text-xs">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              {status.label}
            </p>
            <p className="text-sm font-medium">
              Score <span className="pl-1 tabular-nums">{score}</span>
            </p>
          </div>
          <div
            ref={board}
            role="group"
            aria-label="Snake playfield"
            aria-describedby="snake-instructions"
            tabIndex={playing ? 0 : -1}
            className="relative focus-visible:outline-none focus-visible:after:pointer-events-none
              focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:ring-2
              focus-visible:after:ring-inset focus-visible:after:ring-ring"
          >
            <BoardArt snake={game.snake} food={game.food} />
            {(phase === "paused" || finished) && (
              <div
                aria-hidden="true"
                className="absolute inset-x-3 bottom-3 rounded-md border
                  bg-card px-3 py-2 text-center"
              >
                <p className="font-semibold">{status.label}</p>
                <p className="text-xs text-muted-foreground">{status.message}</p>
              </div>
            )}
          </div>
        </div>

        <div className={styles.controls}>
          <div>
            <p role="status" className="sr-only">
              {status.label}. {status.message} Score: {score}.
            </p>
            <Button
              ref={primary}
              className="h-11 w-full px-2"
              onClick={() => playing
                ? dispatch({ type: "pause" })
                : start(phase === "paused" ? "resume" : "start")}
            >
              {status.action}
            </Button>
            {(playing || phase === "paused") && (
              <Button
                variant="outline"
                className="mt-1.5 h-11 w-full px-2"
                onClick={() => start("start")}
              >
                Restart
              </Button>
            )}
          </div>

          <div
            role="group"
            aria-label="Direction controls"
            className="grid grid-cols-3 grid-rows-2 gap-1.5 justify-self-center"
          >
            {DIRECTIONS.map(({ direction, label, icon: Icon, position }) => (
              <Button
                key={direction}
                variant="outline"
                size="icon"
                aria-label={label}
                aria-disabled={!playing}
                tabIndex={playing ? 0 : -1}
                className={cn(position, "size-11 touch-manipulation aria-disabled:opacity-50")}
                onClick={() => steer(direction)}
              >
                <Icon aria-hidden="true" />
              </Button>
            ))}
          </div>

          <p
            id="snake-instructions"
            className="col-span-full border-t pt-2 text-xs leading-normal text-muted-foreground"
          >
            Eat diamonds to grow. Avoid the walls and your tail.
            Use arrow keys or tap the controls to steer. Esc pauses.
          </p>
        </div>
      </div>
    </section>
  );
}
