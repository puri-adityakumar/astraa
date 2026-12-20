import { describe, expect, it } from "vitest";

import { MAX_TICKS, NAME_PATTERN, touchDirection, verifyRun } from "./run";
import { GAME_SPEED } from "./snake-game";

const path = "RRRRRDDDDDDDDDD";
const time = path.length * GAME_SPEED;

describe("Snake ranked replays", () => {
  it("calculates points from the moves including the terminal tick", () => {
    expect(verifyRun(42, path, time)).toBe(1);
    expect(verifyRun(42, path, time + 5000)).toBe(1);
  });

  it("rejects early, reversed, unfinished, extended, invalid or unscored runs", () => {
    expect(verifyRun(42, path, time - 1)).toBeNull();
    for (const invalid of ["L" + path, path.slice(0, -1), path + "D", "?" + path,
      "R".repeat(10), "R".repeat(MAX_TICKS + 1)]) {
      expect(verifyRun(42, invalid, Infinity)).toBeNull();
    }
  });

  it("allows short arcade names without markup or spaces", () => {
    expect(NAME_PATTERN.test("Jo_123")).toBe(true);
    for (const name of ["", "Two words", "<script>", "a".repeat(13)]) {
      expect(NAME_PATTERN.test(name)).toBe(false);
    }
  });
});

describe("touch steering", () => {
  const head = { x: 100, y: 50 };
  it("uses the head for taps and ignores small finger drift", () => {
    expect(touchDirection(head, head, head)).toBeNull();
    const tap = { x: 98, y: 120 };
    expect(touchDirection(tap, { x: 105, y: 120 }, head)).toBe("DOWN");
    expect(touchDirection(head, { x: 96, y: 40 }, head)).toBe("UP");
  });

  it("uses the swipe axis regardless of the head position", () => {
    const start = { x: 10, y: 5 };
    expect(touchDirection(start, { x: 22, y: 5 }, head)).toBe("RIGHT");
    expect(touchDirection(start, { x: -32, y: 30 }, head)).toBe("LEFT");
  });
});
