import { describe, expect, it } from "vitest";
import { checkDinoCollision } from "./useDinoGame";
import {
  advanceDinoGame,
  COURSE,
  createDinoGame,
  jumpDino,
  pauseDinoGame,
  startDinoGame,
} from "./game";
import type { GameState, Obstacle } from "./types";

const obstacle: Obstacle = { x: 60, y: 0, width: 20, height: 50, type: "cactus" };

describe("dino collisions", () => {
  it("collides with a ground obstacle while standing", () => {
    expect(checkDinoCollision(0, obstacle)).toBe(true);
  });

  it("clears the obstacle when jumping above its top", () => {
    expect(checkDinoCollision(50, obstacle)).toBe(false);
    expect(checkDinoCollision(60, obstacle)).toBe(false);
  });

  it("uses the obstacle's vertical position", () => {
    expect(checkDinoCollision(0, { ...obstacle, y: 80 })).toBe(false);
    expect(checkDinoCollision(90, { ...obstacle, y: 80 })).toBe(true);
  });

  it("does not collide with obstacles outside the dinosaur's horizontal range", () => {
    expect(checkDinoCollision(0, { ...obstacle, x: 90 })).toBe(false);
    expect(checkDinoCollision(0, { ...obstacle, x: 10 })).toBe(false);
  });

  it("allows edge contact but not horizontal or vertical overlap", () => {
    expect(checkDinoCollision(0, { ...obstacle, x: COURSE.dinoX + COURSE.dinoWidth })).toBe(false);
    expect(checkDinoCollision(0, { ...obstacle, x: COURSE.dinoX - obstacle.width })).toBe(false);
    const overlap = { ...obstacle, x: COURSE.dinoX + COURSE.dinoWidth - 1 };
    expect(checkDinoCollision(0, overlap)).toBe(true);
    expect(checkDinoCollision(obstacle.height - 1, obstacle)).toBe(true);
  });
});

function ticks(state: GameState, count: number): GameState {
  for (let i = 0; i < count; i++) state = advanceDinoGame(state, 0, 1);
  return state;
}

describe("Dino Jump run", () => {
  it("stays ready until started, pauses exactly, and resumes without resetting", () => {
    const ready = createDinoGame();
    expect(ticks(ready, 100)).toBe(ready);
    expect(jumpDino(ready)).toBe(ready);
    const midair = ticks(jumpDino(startDinoGame(ready)), 3);
    const paused = pauseDinoGame(midair);
    expect(paused.phase).toBe("paused");
    expect(ticks(paused, 100)).toBe(paused);
    expect(startDinoGame(paused)).toEqual(midair);
  });

  it("scores a clear, prevents double jumps and permits a new jump at landing", () => {
    const approach = ticks(startDinoGame(createDinoGame()), 59);
    const jumping = jumpDino(approach);
    expect(jumpDino(jumping)).toBe(jumping);
    const airborne = ticks(jumping, 15);
    expect(airborne.dinoY).toBeGreaterThan(obstacle.height);
    expect(jumpDino(airborne)).toBe(airborne);
    const after = ticks(airborne, 25);
    expect(after).toMatchObject({ phase: "running", dinoY: 0, dinoVelocity: 0, score: 99 });
    expect(jumpDino(after).dinoVelocity).toBe(COURSE.jumpForce);
  });

  it("freezes on contact, records the best and resets the course on replay", () => {
    const missed = ticks(startDinoGame(createDinoGame()), 100);
    expect(missed).toMatchObject({ phase: "over", score: 67, highScore: 67 });
    expect(ticks(missed, 100)).toBe(missed);
    expect(jumpDino(missed)).toBe(missed);
    expect(startDinoGame(missed)).toEqual({
      ...createDinoGame(missed.highScore),
      phase: "running",
    });
    expect(ticks(startDinoGame(createDinoGame(80)), 100).highScore).toBe(80);
  });

  it("keeps world spacing independent of rendering size and retains both obstacles", () => {
    const start = startDinoGame(createDinoGame());
    const next = ticks(start, 39);
    expect(next.obstacles[1]).toMatchObject({ x: 556, type: "bird" });
    expect(next.obstacles[1]!.x - next.obstacles[0]!.x).toBe(COURSE.minGap);
    expect(next.nextObstacleIn).toBe(COURSE.minGap - 4);
    const widest = advanceDinoGame(ticks(start, 38), 1, 0);
    expect(widest.obstacles[1]?.type).toBe("cactus");
    expect(widest.nextObstacleIn).toBe(COURSE.maxGap - 4);
  });
});
