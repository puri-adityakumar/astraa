import { describe, expect, it } from "vitest";

import { encodeEdit, scoreRound, verifyRun } from "./run";
import { editCell, startRound } from "./sudoku-game";

const SOLUTIONS = [
  "138527946542869137976143258657934821491286573823715469319652784284371695765498312",
  "426859317983217645715634829692571483378426591541398762859163274267945138134782956",
  "215648379639517842847923516368254197154879623972361485493786251586192734721435968",
];

function solve(puzzle: number): string {
  return startRound(puzzle).clues.map((digit, index) =>
    digit ? "" : encodeEdit(index, Number(SOLUTIONS[puzzle]?.[index])),
  ).join("");
}

describe("Sudoku replays", () => {
  it.each([0, 1, 2])("scores puzzle %i independently of time", (index) => {
    const moves = index + solve(index);
    expect(verifyRun(123, moves, 60000)).toBe(1000);
    expect(verifyRun(456, moves, 3600000)).toBe(1000);
  });

  it("counts extra entries even after an overwrite, erase or undo", () => {
    for (const extra of ["007", "007000", "007-", "001-"]) {
      expect(verifyRun(0, "0" + extra + solve(0), 60000)).toBe(990);
    }
    expect(verifyRun(0, "0" + "007-".repeat(51) + solve(0), 60000)).toBe(500);
  });

  it("only gives progress points for non-conflicting player digits", () => {
    const round = startRound();
    expect(scoreRound(round, 0)).toBe(0);
    expect(scoreRound(editCell(round, 0, 1), 1)).toBe(11);
    expect(scoreRound(editCell(round, 0, 7), 1)).toBe(0);
  });

  it("rejects invalid puzzle IDs, edits to clues, no-ops, bad undos and malformed logs", () => {
    for (const prefix of ["3", "-", "0051", "0811", "0000", "0-", "0001001", "00-1", "0a00"]) {
      expect(verifyRun(0, prefix + solve(0), 60000)).toBeNull();
    }
    expect(verifyRun(0, "0" + "007-".repeat(3000) + solve(0), 60000)).toBeNull();
  });

  it("rejects incomplete or conflicting boards and any play after a win", () => {
    const win = "0" + solve(0);
    const incomplete = win.slice(0, -3);
    for (const moves of ["", incomplete, win.slice(0, -1), win.slice(0, -1) + "5", win + "-"]) {
      expect(verifyRun(0, moves, 60000)).toBeNull();
    }
  });
});
