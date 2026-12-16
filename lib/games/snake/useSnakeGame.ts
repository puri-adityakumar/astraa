"use client";

import { useEffect, useReducer } from "react";
import { createGame, GAME_SPEED, snakeGameReducer } from "./snake-game";

export function useSnakeGame() {
  const [game, dispatch] = useReducer(snakeGameReducer, undefined, createGame);
  const { phase, timerVersion } = game;

  useEffect(() => {
    if (phase !== "playing") return;

    const pause = () => dispatch({ type: "pause" });
    const handleVisibility = () => {
      if (document.hidden) pause();
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    const timer = window.setInterval(() => {
      if (document.hidden) pause();
      else dispatch({ type: "tick", timerVersion, random: Math.random() });
    }, GAME_SPEED);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
    };
  }, [phase, timerVersion]);

  return { game, dispatch };
}
