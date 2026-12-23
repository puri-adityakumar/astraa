"use client";

import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Gamepad2 } from "lucide-react";

import { useSnakeGame } from "@/lib/games/snake/useSnakeGame";
import type { Direction } from "@/lib/games/snake/types";
import { Arcade } from "./arcade";
import { SnakeArena } from "./snake-arena";
import { paintSnakeSky } from "./snake-sky";
import styles from "./arcade.module.css";

const KEYS: Record<string, Direction> = {
  arrowup: "UP", w: "UP", arrowdown: "DOWN", s: "DOWN",
  arrowleft: "LEFT", a: "LEFT", arrowright: "RIGHT", d: "RIGHT",
};
const PAD = [
  ["LEFT", ArrowLeft], ["UP", ArrowUp], ["DOWN", ArrowDown], ["RIGHT", ArrowRight],
] as const;

export function SnakeClient() {
  const { game, dispatch, moves } = useSnakeGame();
  const { phase, score } = game;
  const [pad, setPad] = useState(false);
  const steer = (direction: Direction) => dispatch({ type: "turn", direction });
  const reason = phase === "self" ? "Hit your tail" : phase === "wall" ? "Hit a wall" : "Perfect run";

  return (
    <Arcade game="snake" title="Snake" score={score} moves={moves} playing={phase === "playing"}
      finished={phase === "won" || phase === "wall" || phase === "self"}
      paintBackdrop={paintSnakeSky}
      guide="Collect diamonds. Avoid walls and your tail."
      endTitle={phase === "won" ? "Board cleared!" : "Game over"}
      result={`${score} ${score === 1 ? "point" : "points"} · ${reason}`}
      onStart={(_, ticket) => dispatch({ type: "start", ticket })}
      onPause={() => dispatch({ type: "pause" })}
      onResume={() => dispatch({ type: "resume" })}
      onKeyDown={(event) => {
        const direction = KEYS[event.key.toLowerCase()];
        if (!direction) return;
        event.preventDefault();
        if (!event.repeat) steer(direction);
      }}
      tools={
        <button className={styles.icon} aria-pressed={pad} title="Direction pad"
          aria-label="Direction pad" onClick={() => setPad(!pad)}>
          <Gamepad2 size={21} />
        </button>
      }
      pad={pad && (
        <div className={styles.pad} role="group" aria-label="Direction controls">
          {PAD.map(([direction, Icon]) => (
            <button className={styles.icon} key={direction} aria-label={`Steer ${direction}`}
              onClick={() => steer(direction)}><Icon size={20} /></button>
          ))}
        </div>
      )}>
      {() => (
        <>
          <SnakeArena game={game} steer={steer} />
          <p role="status" className="sr-only">{phase}. Score: {score}.</p>
          <p className="sr-only">
            Steer with arrows, WASD, taps or swipes. Space pauses. Enable the direction pad for buttons.
          </p>
        </>
      )}
    </Arcade>
  );
}
