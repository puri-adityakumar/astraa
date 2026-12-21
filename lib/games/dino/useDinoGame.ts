"use client";

import { useCallback, useEffect, useState } from "react";
import { createDinoGame, jumpDino, pauseDinoGame, startDinoGame } from "./game";
import { advance, recordJump, TICKS_PER_SECOND } from "./run";

export { checkDinoCollision } from "./game";

const STEP = 1000 / TICKS_PER_SECOND;
const MAX_STEPS = 5;
const initial = { gameState: createDinoGame(), moves: "j", lastJump: 0, seed: 0 };

export function useDinoGame() {
  const [run, setRun] = useState(initial);
  const startGame = useCallback((seed: number) => {
    setRun(({ gameState }) => ({
      ...initial, seed, gameState: startDinoGame(createDinoGame(gameState.highScore)),
    }));
  }, []);
  const resume = useCallback(() => {
    setRun((r) => ({ ...r, gameState: startDinoGame(r.gameState) }));
  }, []);
  const jump = useCallback(() => {
    setRun((r) => {
      const gameState = jumpDino(r.gameState);
      if (gameState === r.gameState) return r;
      const moves = recordJump(r.moves, gameState.score - r.lastJump);
      return { ...r, gameState, moves, lastJump: gameState.score };
    });
  }, []);
  const pause = useCallback(() => {
    setRun((r) => ({ ...r, gameState: pauseDinoGame(r.gameState) }));
  }, []);
  const step = useCallback((count: number) => {
    setRun((r) => {
      let gameState = r.gameState;
      for (let n = 0; n < count; n++) gameState = advance(gameState, r.seed);
      return { ...r, gameState };
    });
  }, []);

  return { gameState: run.gameState, moves: run.moves, startGame, resume, jump, pause, step };
}

export function useDinoClock(active: boolean, step: (count: number) => void): void {
  useEffect(() => {
    if (!active) return;

    let frame: number;
    let last: number | undefined;
    let accumulated = 0;
    const tick = (time: number) => {
      accumulated += Math.min(time - (last ?? time), MAX_STEPS * STEP);
      last = time;
      const count = Math.floor(accumulated / STEP);
      if (count > 0) {
        step(count);
        accumulated -= count * STEP;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, step]);
}
