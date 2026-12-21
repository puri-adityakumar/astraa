import { describe, expect, it } from "vitest";

import { verifyRun } from "./run";
import { MAPS } from "./wayfinder-game";

const CUTBANK = "SSSSEESSWWEEEENNNNNNEESSEENNEEWWSSWWNNWWSSWWNN";
const PATHS = [
  CUTBANK,
  "WSSEESSWSSWWWEEENNENNWWWSSWWWSSWWNNWWNNEEENNWWWEEESSWWWSSEESSWW",
  "ENNEWWNNNNEESSEESSEESSEEENNNNWNNEE",
];

describe("Wayfinder replay", () => {
  it.each(MAPS.map(({ name, par }, index) => ({ name, index, par })))(
    "awards the same maximum at par on $name regardless of time",
    ({ index, par }) => {
      expect(PATHS[index]).toHaveLength(par);
      const replay = `${index}${PATHS[index]}`;
      expect(verifyRun(0, replay, 0)).toBe(1000);
      expect(verifyRun(123, replay, 86_400_000)).toBe(1000);
    },
  );

  it("rewards a shorter route over one with detours", () => {
    expect(verifyRun(0, `0EW${CUTBANK}`, 10)).toBe(958);
    expect(verifyRun(0, `0EWEW${CUTBANK}`, 10)).toBe(920);
  });

  it("accepts a legal route at the replay limit", () => {
    const moves = `1${"WE".repeat(5968)}${PATHS[1]}`;
    expect(moves).toHaveLength(12_000);
    expect(verifyRun(0, moves, 10)).toBe(5);
  });

  it.each([
    "", "0", "0SS", ` ${CUTBANK}`, `3${CUTBANK}`, `1${CUTBANK}`, `0X${CUTBANK}`,
    `0N${CUTBANK}`, `0EEW${CUTBANK}`, `0${CUTBANK.slice(0, -1)}`, `0${CUTBANK}W`,
    `0${"EW".repeat(6000)}${CUTBANK}`,
  ])("rejects invalid, blocked, incomplete, extended or excessive trails", (moves) => {
    expect(verifyRun(0, moves, 1000)).toBeNull();
  });
});
