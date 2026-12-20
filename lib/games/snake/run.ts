import { createGame, snakeGameReducer, stepDelay } from "./snake-game";
import type { Direction, GameState, Position } from "./types";

export const MAX_TICKS = 12_000;
export const TOP = 9;
export const NAME_PATTERN = /^[a-zA-Z0-9_]{1,12}$/;
export type Leader = { name: string; score: number };
export type Ticket = { id: string; seed: number };

const DIRECTIONS: Record<string, Direction> = { U: "UP", D: "DOWN", L: "LEFT", R: "RIGHT" };

export function beginRun(previous: GameState = createGame()): GameState {
  const game = snakeGameReducer(previous, { type: "start" });
  const head = game.snake[0]!;
  return {
    ...game,
    snake: Array.from({ length: 6 }, (_, i) => ({ x: head.x - i, y: head.y })),
  };
}

export function steerFromVector(dx: number, dy: number): Direction | null {
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "LEFT" : "RIGHT";
  return dy < 0 ? "UP" : "DOWN";
}

export function touchDirection(start: Position, end: Position, head: Position): Direction | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.hypot(dx, dy) >= 12
    ? steerFromVector(dx, dy)
    : steerFromVector(end.x - head.x, end.y - head.y);
}

export function advance(game: GameState, seed: number, timerVersion: number): GameState {
  let x = (seed + Math.imul(game.score, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  const random = ((x ^ (x >>> 15)) >>> 0) / 2 ** 32;
  return snakeGameReducer(game, { type: "tick", timerVersion, random });
}

export function verifyRun(seed: number, moves: string, elapsed: number): number | null {
  if (moves.length > MAX_TICKS) return null;
  let game = beginRun();
  for (const move of moves) {
    elapsed -= stepDelay(game.score);
    if (elapsed < 0) return null;
    const direction = DIRECTIONS[move];
    if (!direction || game.phase !== "playing") return null;
    game = snakeGameReducer(game, { type: "turn", direction });
    if ((game.pendingTurn ?? game.direction) !== direction) return null;
    game = advance(game, seed, game.timerVersion);
  }
  return game.phase === "playing" || !game.score ? null : game.score;
}
