"use client";

import { useEffect, useReducer } from "react";
import { createGame, GAME_SPEED, snakeGameReducer, type GameAction } from "./snake-game";
import { advance, MAX_TICKS, type Ticket } from "./run";

const initial = { game: createGame(), moves: "", ticket: null as Ticket | null };
type Action = Exclude<GameAction, { type: "tick" | "start" }>
  | { type: "tick"; timerVersion: number }
  | { type: "start"; ticket: Ticket };

function reduce(run: typeof initial, action: Action): typeof initial {
  if (action.type === "tick") {
    const game = advance(run.game, run.ticket?.seed ?? 0, action.timerVersion);
    if (game === run.game) return run;
    const direction = run.game.pendingTurn ?? run.game.direction;
    if (run.moves.length > MAX_TICKS) return { ...run, game };
    return { ...run, game, moves: run.moves + direction.charAt(0) };
  }
  const game = snakeGameReducer(run.game, action);
  if (action.type === "start") return { game, moves: "", ticket: action.ticket };
  return { ...run, game };
}

export function useSnakeGame() {
  const [run, dispatch] = useReducer(reduce, initial);
  const { game } = run;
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
      else dispatch({ type: "tick", timerVersion });
    }, GAME_SPEED);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
    };
  }, [phase, timerVersion]);

  return { ...run, dispatch };
}
