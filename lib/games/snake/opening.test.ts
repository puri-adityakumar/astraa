import { describe, expect, it } from "vitest";

import { advance, beginRun, verifyRun } from "./run";
import { snakeGameReducer, stepDelay } from "./snake-game";

describe("Snake opening and pace", () => {
  it("starts with a head and five body segments, including after restart", () => {
    const game = beginRun();
    expect(game.snake).toEqual([10, 9, 8, 7, 6, 5].map((x) => ({ x, y: 10 })));
    const moved = advance(game, 1, game.timerVersion);
    expect(moved.snake).toHaveLength(6);
    expect(moved.snake[0]).toEqual({ x: 11, y: 10 });
    const restarted = beginRun(moved);
    expect(restarted.snake).toEqual(game.snake);
    expect(advance(restarted, 1, moved.timerVersion)).toBe(restarted);
  });

  it("counts the starting body for collisions", () => {
    let game = beginRun();
    for (const direction of ["UP", "LEFT", "DOWN"] as const) {
      game = snakeGameReducer(game, { type: "turn", direction });
      game = advance(game, 1, game.timerVersion);
    }
    expect(game.phase).toBe("self");
  });

  it("allows over four seconds to the first wall and speeds up gradually", () => {
    expect(stepDelay(0) * 10).toBeGreaterThan(4000);
    expect(stepDelay(5)).toBeLessThan(stepDelay(0));
    expect(stepDelay(20)).toBeLessThan(stepDelay(5));
    for (let score = 1; score <= 394; score++) {
      const difference = stepDelay(score - 1) - stepDelay(score);
      expect(difference).toBeGreaterThanOrEqual(0);
      expect(difference).toBeLessThanOrEqual(30);
      expect(stepDelay(score)).toBeGreaterThanOrEqual(120);
    }
  });

  it("verifies a second pickup using the faster interval for the remaining steps", () => {
    const moves = "RRRRRDDDDDDDDDD";
    const elapsed = stepDelay(0) * 11 + stepDelay(2) * 4;
    expect(verifyRun(744, moves, elapsed)).toBe(2);
    expect(verifyRun(744, moves, elapsed - 1)).toBeNull();
  });
});
