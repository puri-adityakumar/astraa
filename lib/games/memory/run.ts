import { MAX_MOVES } from "../leaderboard";
import { seededRoll } from "../random";
import { flip, newRound, resolveTurn, shuffleCards } from "./memory-game";
import { CARD_COUNT } from "./types";
import type { GameState } from "./types";

export function deal(seed: number): GameState {
  let index = 0;
  return newRound(shuffleCards(() => seededRoll(seed, ++index)));
}

export function revealDelay(turn: GameState["lastTurn"]): number {
  return turn === "match" ? 500 : 1000;
}

export function points(game: GameState): number {
  const bonus = game.isGameOver ? Math.floor(200 * game.matches / game.moves) : 0;
  return 100 * game.matches + bonus;
}

export function verifyRun(seed: number, moves: string, elapsed: number): number | null {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed >= 2 ** 32 ||
      !Number.isFinite(elapsed) || typeof moves !== "string" ||
      moves.length < CARD_COUNT || moves.length > MAX_MOVES ||
      moves.length % 2 || /[^0-9a-f]/.test(moves)) return null;

  let game = deal(seed);
  for (const move of moves) {
    const next = flip(game, parseInt(move, 16));
    if (next === game) return null;
    game = next;
    if (game.flippedCards.length === 2) {
      elapsed -= revealDelay(game.lastTurn);
      if (elapsed < 0) return null;
      game = resolveTurn(game, game.flippedCards);
    }
  }
  return game.isGameOver ? points(game) : null;
}
