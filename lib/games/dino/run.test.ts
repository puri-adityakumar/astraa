import { describe, expect, it } from "vitest";
import { createDinoGame, jumpDino, startDinoGame } from "./game";
import { advance, recordJump, verifyRun } from "./run";

describe("Dino Jump replay", () => {
  it("counts surviving ticks, but charges the entire fatal step", () => {
    expect(verifyRun(1, "j", 1133)).toBeNull();
    expect(verifyRun(1, "j", 1134)).toBe(67);
    expect(verifyRun(1, "j1n", 2000)).toBe(117);
    expect(verifyRun(1, "j1n", 1966)).toBeNull();
  });

  it("reproduces a long seeded run from accepted jumps alone, including pause time", () => {
    const seed = 0xff608dac;
    let game = startDinoGame(createDinoGame());
    let moves = "j";
    let previousJump = 0;
    while (game.phase === "running" && game.score < 2200) {
      if (game.score < 2000 && game.obstacles.some(({ x }) => x >= 138 && x < 144)) {
        moves = recordJump(moves, game.score - previousJump);
        previousJump = game.score;
        game = jumpDino(game);
      }
      game = advance(game, seed);
    }
    expect(game.score).toBeGreaterThan(2000);
    expect(verifyRun(seed, moves, 60_000)).toBe(game.score);
    expect(verifyRun(seed + 1, moves, 60_000)).toBeNull();
    expect(verifyRun(seed, moves, 30_000)).toBeNull();
  });

  it("rejects malformed logs, extra jumps in midair or after contact and invalid clocks", () => {
    const invalid = ["", "j1", "j1N", "j!!", "j0000", "j1n01", "j1w", "j" + "00".repeat(6000)];
    for (const moves of invalid) {
      expect(verifyRun(2, moves, 20_000)).toBeNull();
    }
    expect(verifyRun(2, "j", Infinity)).toBeNull();
    expect(verifyRun(2, "j", NaN)).toBeNull();
  });
});
