import { MAX_MOVES } from "@/lib/games/leaderboard";
import { seededRoll } from "@/lib/games/random";
import { advanceDinoGame, createDinoGame, jumpDino, startDinoGame } from "./game";
import type { GameState } from "./types";

export const TICKS_PER_SECOND = 60;
const MAX_TICKS = TICKS_PER_SECOND * 3600;

export function advance(game: GameState, seed: number): GameState {
  const index = game.score * 2;
  return advanceDinoGame(game, seededRoll(seed, index), seededRoll(seed, index + 1));
}

export function recordJump(moves: string, ticksSinceJump: number): string {
  if (moves.length > MAX_MOVES) return moves;
  return moves + ticksSinceJump.toString(36).padStart(2, "0");
}

export function verifyRun(seed: number, moves: string, elapsed: number): number | null {
  if (!Number.isFinite(elapsed) || elapsed < 0 ||
    moves.length > MAX_MOVES || !/^j(?:[0-9a-z]{2})*$/.test(moves)) return null;
  const limit = Math.min(MAX_TICKS, Math.floor(elapsed * TICKS_PER_SECOND / 1000));
  let game = startDinoGame(createDinoGame());
  let tick = 0;
  for (let i = 1; i < moves.length; i += 2) {
    tick += parseInt(moves.slice(i, i + 2), 36);
    if (tick >= limit) return null;
    while (game.score < tick && game.phase === "running") game = advance(game, seed);
    const jumped = jumpDino(game);
    if (jumped === game) return null;
    game = jumped;
  }
  while (game.score < limit && game.phase === "running") game = advance(game, seed);
  return game.phase === "over" ? game.score : null;
}
