"use client";

import { useEffect, useRef, useState } from "react";
import { flip, newRound, resolveTurn } from "./memory-game";
import type { GameState } from "./types";

export function useMemoryGame() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const pending = gameState?.flippedCards;

  const flipCard = (id: number) => {
    setGameState((prev) => prev ? flip(prev, id) : prev);
  };

  useEffect(() => {
    if (!pending) return;
    const [first, second] = pending;
    if (!first || !second) return;
    const timeout = setTimeout(() => {
      setGameState((prev) => prev ? resolveTurn(prev, pending) : prev);
    }, first.value === second.value ? 500 : 1000);
    timeoutRef.current = timeout;
    return () => {
      clearTimeout(timeout);
      if (timeoutRef.current === timeout) timeoutRef.current = null;
    };
  }, [pending]);

  const resetGame = () => {
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    setGameState(newRound());
  };

  return { gameState, flipCard, resetGame };
}
