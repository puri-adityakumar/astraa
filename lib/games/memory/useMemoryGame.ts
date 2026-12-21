"use client";

import { useEffect, useState } from "react";
import { MAX_MOVES } from "../leaderboard";
import { flip, resolveTurn } from "./memory-game";
import { deal, revealDelay } from "./run";
import type { GameState } from "./types";

type Round = {
  id: number;
  game: GameState;
  replay: string;
  paused: boolean;
};

export function useMemoryGame() {
  const [round, setRound] = useState<Round | null>(null);
  const game = round?.game;
  const playing = !!round && !round.paused && !round.game.isGameOver;

  function flipCard(id: number) {
    setRound((prev) => {
      if (!prev || prev.paused) return prev;
      const next = flip(prev.game, id);
      if (next === prev.game) return prev;
      const replay = prev.replay.length <= MAX_MOVES
        ? prev.replay + id.toString(16)
        : prev.replay;
      return { ...prev, game: next, replay };
    });
  }

  useEffect(() => {
    if (!playing || !game || game.flippedCards.length !== 2) return;
    const timeout = setTimeout(() => {
      setRound((prev) => prev?.game === game && !prev.paused
        ? { ...prev, game: resolveTurn(game, game.flippedCards) }
        : prev);
    }, revealDelay(game.lastTurn));
    return () => clearTimeout(timeout);
  }, [playing, game]);

  function startGame(seed: number) {
    const next = deal(seed);
    setRound((prev) => ({ id: (prev?.id ?? 0) + 1, game: next, replay: "", paused: false }));
  }

  function setPaused(paused: boolean) {
    setRound((prev) => prev ? { ...prev, paused } : prev);
  }

  return {
    game, playing, replay: round?.replay ?? "", roundId: round?.id, flipCard, startGame, setPaused,
  };
}
