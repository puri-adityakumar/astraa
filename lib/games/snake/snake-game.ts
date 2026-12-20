import type { Direction, Food, GameState, Position, Snake } from "./types";

export const GRID_SIZE = 20;
export const GAME_SPEED = 420;

export function stepDelay(score: number): number {
  const fastest = 120;
  return fastest + Math.round((GAME_SPEED - fastest) * .9 ** Math.max(0, score - 1));
}

const STEPS: Record<Direction, Position> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export type GameAction =
  | { type: "start" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "turn"; direction: Direction }
  | { type: "tick"; timerVersion: number; random: number };

export function createGame(): GameState {
  return {
    snake: [{ x: 10, y: 10 }],
    food: { x: 15, y: 15 },
    direction: "RIGHT",
    pendingTurn: null,
    phase: "ready",
    score: 0,
    timerVersion: 0,
  };
}

export function spawnFood(snake: Snake, random: number): Food | null {
  const occupied = new Set(snake.map(({ x, y }) => y * GRID_SIZE + x));
  const available: Food[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.has(y * GRID_SIZE + x)) available.push({ x, y });
    }
  }
  return available[Math.floor(random * available.length)] ?? null;
}

function stepGame(game: GameState, random: number): GameState {
  const currentHead = game.snake[0];
  if (!currentHead) return game;

  const direction = game.pendingTurn ?? game.direction;
  const step = STEPS[direction];
  const head = { x: currentHead.x + step.x, y: currentHead.y + step.y };
  if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
    return { ...game, phase: "wall", pendingTurn: null };
  }

  const ateFood = head.x === game.food?.x && head.y === game.food.y;
  const body = ateFood ? game.snake : game.snake.slice(0, -1);
  if (body.some(({ x, y }) => x === head.x && y === head.y)) {
    return { ...game, phase: "self", pendingTurn: null };
  }

  const snake = [head, ...body];
  const food = ateFood ? spawnFood(snake, random) : game.food;
  return {
    ...game,
    snake,
    food,
    direction,
    pendingTurn: null,
    phase: food === null ? "won" : "playing",
    score: game.score + Number(ateFood),
  };
}

export function snakeGameReducer(game: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start":
      return { ...createGame(), phase: "playing", timerVersion: game.timerVersion + 1 };
    case "pause":
      return game.phase === "playing"
        ? { ...game, phase: "paused", pendingTurn: null, timerVersion: game.timerVersion + 1 }
        : game;
    case "resume":
      return game.phase === "paused" ? { ...game, phase: "playing" } : game;
    case "turn": {
      if (game.phase !== "playing" || game.pendingTurn) return game;
      const current = STEPS[game.direction];
      const next = STEPS[action.direction];
      if (current.x * next.x + current.y * next.y !== 0) return game;
      return { ...game, pendingTurn: action.direction };
    }
    case "tick":
      return game.phase === "playing" && game.timerVersion === action.timerVersion
        ? stepGame(game, action.random)
        : game;
  }
}
