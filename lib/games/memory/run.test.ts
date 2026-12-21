import { describe, expect, it } from "vitest";
import { MAX_MOVES } from "../leaderboard";
import { deal, points, verifyRun } from "./run";

const perfect = "6e9acd0f38142b57";

describe("Memory replay", () => {
  it("deals the same deck to the player and the verifier for any unsigned seed", () => {
    for (const seed of [0, 42, 2 ** 32 - 1]) {
      const game = deal(seed);
      expect(points(game)).toBe(0);
      const moves = game.cards.sort((a, b) => a.value.localeCompare(b.value))
        .map((card) => card.id.toString(16)).join("");
      expect(verifyRun(seed, moves, 4000)).toBe(1000);
    }
    expect(verifyRun(0, perfect, 4000)).toBeNull();
  });

  it("rewards fewer turns, never faster play", () => {
    expect(verifyRun(42, perfect, 4000)).toBe(1000);
    expect(verifyRun(42, perfect, 90_000)).toBe(1000);
    expect(verifyRun(42, "01" + perfect, 5000)).toBe(977);
    expect(verifyRun(42, "0101" + perfect, 6000)).toBe(960);
  });

  it("requires enough elapsed time for each mandatory reveal", () => {
    expect(verifyRun(42, perfect, 3999)).toBeNull();
    expect(verifyRun(42, "01" + perfect, 4999)).toBeNull();
    expect(verifyRun(42, perfect, NaN)).toBeNull();
  });

  it("rejects unfinished, malformed, impossible or overlong games", () => {
    for (const moves of [
      "", "01".repeat(8), "00" + perfect, "6e" + perfect, perfect + "01",
      perfect + "a", "0z" + perfect, "01".repeat(MAX_MOVES / 2) + perfect,
    ]) {
      expect(verifyRun(42, moves, 10_000_000)).toBeNull();
    }
  });
});
