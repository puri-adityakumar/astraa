import { describe, expect, it } from "vitest";
import { createGame, GRID_SIZE, snakeGameReducer, spawnFood } from "./snake-game";
import type { Direction, GameState, Position } from "./types";

const board = Array.from({ length: GRID_SIZE ** 2 }, (_, index) => ({
  x: index % GRID_SIZE,
  y: Math.floor(index / GRID_SIZE),
}));

const start = () => snakeGameReducer(createGame(), { type: "start" });
const step = (game: GameState, random = 0) =>
  snakeGameReducer(game, { type: "tick", timerVersion: game.timerVersion, random });
const turn = (game: GameState, direction: Direction) =>
  snakeGameReducer(game, { type: "turn", direction });

describe("snake food", () => {
  it("only spawns on cells outside the snake", () => {
    const snake = board.slice(0, -1);
    expect(spawnFood(snake, 0)).toEqual({ x: 19, y: 19 });
    expect(spawnFood(snake, 0.9999)).toEqual({ x: 19, y: 19 });
  });

  it("returns null instead of looping when the board is full", () => {
    expect(spawnFood(board, 0)).toBeNull();
  });
});

describe("snake game", () => {
  it("waits for Start and begins with one segment moving right", () => {
    const ready = createGame();
    expect(step(ready)).toBe(ready);
    expect(turn(ready, "UP")).toBe(ready);
    const playing = step(start());
    expect(playing.snake).toEqual([{ x: 11, y: 10 }]);
    expect(playing.phase).toBe("playing");
    expect(playing.score).toBe(0);
  });

  it("takes only the first perpendicular turn until the next step", () => {
    const playing = start();
    expect(turn(playing, "LEFT")).toBe(playing);
    expect(turn(playing, "RIGHT")).toBe(playing);
    const queued = turn(playing, "DOWN");
    expect(turn(queued, "UP")).toBe(queued);
    expect(turn(queued, "LEFT")).toBe(queued);
    const down = step(queued);
    expect(down.snake[0]).toEqual({ x: 10, y: 11 });
    expect(down.pendingTurn).toBeNull();
    expect(turn(down, "UP")).toBe(down);
    expect(step(turn(down, "LEFT")).snake[0]).toEqual({ x: 9, y: 11 });
  });

  it.each<[Direction, Position]>([
    ["UP", { x: 10, y: 0 }],
    ["DOWN", { x: 10, y: 19 }],
    ["LEFT", { x: 0, y: 10 }],
    ["RIGHT", { x: 19, y: 10 }],
  ])("loses at the %s boundary without leaving the grid", (direction, head) => {
    const playing = { ...start(), snake: [head], direction };
    const result = step(playing);
    expect(result).toMatchObject({ phase: "wall", snake: [head], score: 0 });
    expect(step(result)).toBe(result);
  });

  const loop: GameState = {
    ...start(),
    snake: [{ x: 3, y: 3 }, { x: 3, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 }],
    direction: "DOWN",
    score: 4,
  };

  it("reports a self collision with the score intact", () => {
    expect(step(turn(loop, "LEFT"))).toMatchObject({ phase: "self", score: 4, snake: loop.snake });
  });

  it("allows entering the cell the tail vacates on a non-eating tick", () => {
    const shortLoop = { ...loop, snake: loop.snake.slice(0, -1) };
    const moved = step(turn(shortLoop, "LEFT"));
    expect(moved.phase).toBe("playing");
    expect(moved.snake[0]).toEqual({ x: 2, y: 3 });
    expect(moved.snake).toHaveLength(4);
  });

  it("grows by one, scores once and replaces food outside the body", () => {
    const grown = step({ ...start(), food: { x: 11, y: 10 } });
    expect(grown).toMatchObject({
      phase: "playing",
      score: 1,
      snake: [{ x: 11, y: 10 }, { x: 10, y: 10 }],
      food: { x: 0, y: 0 },
    });
    expect(step(grown)).toMatchObject({ score: 1, food: grown.food });
    expect(step(grown).snake).toHaveLength(2);
  });

  it("scores the final open cell as a win with no leftover food", () => {
    const path = board.map(({ x, y }) => ({ x: y % 2 === 0 ? GRID_SIZE - 1 - x : x, y }));
    const won = step({
      ...start(),
      snake: path.slice(0, -1).reverse(),
      food: { x: 19, y: 19 },
      score: 398,
    });
    expect(won).toMatchObject({ phase: "won", score: 399, food: null });
    expect(won.snake).toHaveLength(GRID_SIZE ** 2);
    expect(step(won)).toBe(won);
  });

  it("pauses without moving and discards the old turn and timer after Resume", () => {
    const playing = turn(start(), "UP");
    const paused = snakeGameReducer(playing, { type: "pause" });
    expect(paused).toMatchObject({ phase: "paused", pendingTurn: null, snake: playing.snake });
    expect(step(paused)).toBe(paused);
    expect(turn(paused, "DOWN")).toBe(paused);

    const resumed = snakeGameReducer(paused, { type: "resume" });
    const staleTick = { type: "tick", timerVersion: playing.timerVersion, random: 0 } as const;
    expect(snakeGameReducer(resumed, staleTick)).toBe(resumed);
    expect(step(resumed).snake[0]).toEqual({ x: 11, y: 10 });
  });

  it.each(["playing", "paused", "wall", "self", "won"] as const)(
    "starts a clean run from %s and rejects the prior tick",
    (phase) => {
      const old: GameState = { ...loop, phase, pendingTurn: "LEFT" };
      const replay = snakeGameReducer(old, { type: "start" });
      expect(replay).toEqual({
        ...createGame(),
        phase: "playing",
        timerVersion: old.timerVersion + 1,
      });
      const lateTick = { type: "tick", timerVersion: old.timerVersion, random: 0 } as const;
      expect(snakeGameReducer(replay, lateTick)).toBe(replay);
    },
  );
});
