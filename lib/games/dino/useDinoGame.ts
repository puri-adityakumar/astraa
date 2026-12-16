"use client";

import { useCallback, useEffect, useState } from "react";
import { advanceDinoGame, createDinoGame, jumpDino, pauseDinoGame, startDinoGame } from "./game";

export { checkDinoCollision } from "./game";

const STEP = 1000 / 60;
const MAX_STEPS = 5;

export function useDinoGame() {
  const [gameState, setGameState] = useState(() => createDinoGame());
  const startGame = useCallback(() => setGameState(startDinoGame), []);
  const jump = useCallback(() => setGameState(jumpDino), []);
  const pause = useCallback(() => setGameState(pauseDinoGame), []);
  const running = gameState.phase === "running";

  useEffect(() => {
    if (!running) return;

    let frame: number;
    let last: number | undefined;
    let accumulated = 0;
    const tick = (time: number) => {
      accumulated += Math.min(time - (last ?? time), MAX_STEPS * STEP);
      last = time;
      while (accumulated >= STEP) {
        const spacingRoll = Math.random();
        const obstacleRoll = Math.random();
        setGameState((state) => advanceDinoGame(state, spacingRoll, obstacleRoll));
        accumulated -= STEP;
      }
      frame = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      if (document.hidden) pause();
    };

    frame = requestAnimationFrame(tick);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, pause]);

  return { gameState, startGame, jump, pause };
}
