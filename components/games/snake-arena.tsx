import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { touchDirection } from "@/lib/games/snake/run";
import { GRID_SIZE } from "@/lib/games/snake/snake-game";
import type { Direction, GameState, Position } from "@/lib/games/snake/types";
import type { mountScene } from "./snake-scene";
import styles from "./snake-client.module.css";

const DEMO = [
  [12, 8], [11, 8], [10, 8], [9, 8], [8, 8], [7, 8],
  [7, 9], [7, 10], [7, 11], [6, 11], [5, 11], [4, 11], [4, 10], [4, 9],
] as const;

const sample = DEMO.map(([x, y]) => ({ x, y }));

function ArenaArt({ game }: { game: GameState }) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountScene> | null>(null);
  const latest = useRef(game);
  const [fallback, setFallback] = useState(true);

  useEffect(() => {
    latest.current = game;
    scene.current?.update(game);
  }, [game]);

  useEffect(() => {
    let active = true;
    const element = canvas.current!;
    const stop = () => {
      scene.current?.dispose();
      scene.current = null;
    };
    const lost = () => {
      stop();
      setFallback(true);
    };
    element.addEventListener("webglcontextlost", lost);
    import("./snake-scene").then(({ mountScene }) => {
      if (!active) return;
      scene.current = mountScene(element, latest.current, reduced);
      setFallback(false);
    }).catch(() => {
      if (active) lost();
    });
    return () => {
      active = false;
      element.removeEventListener("webglcontextlost", lost);
      stop();
    };
  }, [reduced]);

  return (
    <>
      <canvas aria-hidden="true" ref={canvas} className={styles.scene} />
      {fallback && (
        <svg aria-hidden="true" className="absolute inset-0 size-full"
          viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`} preserveAspectRatio="none">
          {game.snake.map(({ x, y }, index) => (
            <rect key={index} x={x} y={y} width="1" height="1" rx=".32"
              fill={index === 0 ? "#78e5ff" : "#447aff"} stroke="#173baf" strokeWidth=".05" />
          ))}
          {game.food && <path d="M.5 -.2 1.1 .5 .5 1.2 -.1 .5Z" fill="#ffdc47"
            transform={`translate(${game.food.x} ${game.food.y})`} />}
        </svg>
      )}
    </>
  );
}

export function SnakeArena({ game, steer }: { game: GameState; steer: (d: Direction) => void }) {
  const start = useRef<Position | null>(null);
  const arena = useRef<HTMLDivElement>(null);
  const view = game.phase === "ready" ? { ...game, snake: sample, food: { x: 15, y: 8 } } : game;
  return (
    <div className={styles.stage}
      onPointerDown={(event) => {
        if (game.phase !== "playing" || !event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerCancel={() => { start.current = null; }}
      onPointerUp={(event) => {
        const head = game.snake[0];
        if (!start.current || !event.isPrimary || !head || game.phase !== "playing") return;
        const rect = arena.current!.getBoundingClientRect();
        const direction = touchDirection(start.current, { x: event.clientX, y: event.clientY }, {
          x: rect.left + rect.width * (head.x + .5) / GRID_SIZE,
          y: rect.top + rect.height * (head.y + .5) / GRID_SIZE,
        });
        start.current = null;
        if (direction) steer(direction);
      }}
    >
      <div className={styles.rim}>
        <div ref={arena} className={styles.board}>
          {view.food && <span className={styles.glow} style={{
            left: `${(view.food.x + .5) / GRID_SIZE * 100}%`,
            top: `${(view.food.y + .5) / GRID_SIZE * 100}%`,
          }} />}
          <ArenaArt game={view} />
        </div>
      </div>
    </div>
  );
}
