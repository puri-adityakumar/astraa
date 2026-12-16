import { describe, expect, it } from "vitest";

import {
  DIGITS,
  PUZZLES,
  editCell,
  findConflicts,
  isSolved,
  navigationTarget,
  startRound,
  undoEdit,
} from "./sudoku-game";

const FIRST_SOLUTION = Array.from(
  "138527946542869137976143258657934821491286573823715469319652784284371695765498312",
  Number,
);

function solveUpToTwo(clues: readonly number[]): number[][] {
  const grid = clues.slice();
  const solutions: number[][] = [];
  function search(index: number): void {
    if (solutions.length === 2) return;
    if (index === 81) {
      solutions.push(grid.slice());
      return;
    }
    if (grid[index] !== 0) {
      search(index + 1);
      return;
    }

    const row = Math.floor(index / 9);
    const column = index % 9;
    const boxStart = 27 * Math.floor(row / 3) + 3 * Math.floor(column / 3);
    for (const digit of DIGITS) {
      const available = DIGITS.every((_, i) => grid[row * 9 + i] !== digit
        && grid[column + 9 * i] !== digit
        && grid[boxStart + 9 * Math.floor(i / 3) + i % 3] !== digit);
      if (!available) continue;
      grid[index] = digit;
      search(index + 1);
      grid[index] = 0;
    }
  }
  search(0);
  return solutions;
}

describe("original Sudoku set", () => {
  it.each(PUZZLES.map((puzzle, index) => [index, puzzle] as const))(
    "puzzle %i has 81 cells, consistent clues and exactly one solution",
    (index, puzzle) => {
      expect(puzzle).toMatch(/^[0-9]{81}$/);
      const { clues, cells } = startRound(index);
      expect(cells).toEqual(Array.from(puzzle, Number));
      expect(clues.filter(Boolean)).toHaveLength(index === 1 ? 36 : 37);
      expect(findConflicts(clues).size).toBe(0);
      expect(isSolved(cells, clues)).toBe(false);

      const solutions = solveUpToTwo(clues);
      expect(solutions).toHaveLength(1);
      const [solution = []] = solutions;
      expect(isSolved(solution, clues)).toBe(true);
      clues.forEach((clue, i) => {
        if (clue !== 0) expect(solution[i]).toBe(clue);
      });
      if (index === 0) expect(solution).toEqual(FIRST_SOLUTION);
    },
  );

  it("uses different clue positions and solutions across the replay set", () => {
    const masks = PUZZLES.map((puzzle) => puzzle.replace(/[1-9]/g, "#"));
    expect(new Set(masks).size).toBe(PUZZLES.length);
    const solutions = PUZZLES.map((_, index) => solveUpToTwo(startRound(index).clues)[0]?.join(""));
    expect(new Set(solutions).size).toBe(PUZZLES.length);
    expect(solveUpToTwo(FIRST_SOLUTION.map((digit) => digit <= 2 ? 0 : digit))).toHaveLength(2);
  });
});

describe("moves and completion", () => {
  it.each([
    ["row", 2, 7],
    ["column", 1, 64],
    ["box", 0, 20],
  ])("marks both ends of a repeated digit in a %s", (_, a, b) => {
    const cells = Array<number>(81).fill(0);
    cells[a] = 9;
    cells[b] = 9;
    cells[80] = 8;
    expect(findConflicts(cells)).toEqual(new Set([a, b]));
  });

  it("rejects edits to clues, invalid indices/values, and no-op edits", () => {
    const round = startRound();
    expect(editCell(round, 5, 0)).toBe(round);
    expect(editCell(round, 5, 9)).toBe(round);
    expect(editCell(round, 0, 0)).toBe(round);
    for (const index of [-1, 81, 0.5, NaN]) expect(editCell(round, index, 1)).toBe(round);
    for (const value of [-1, 10, 1.5, NaN, Infinity]) expect(editCell(round, 0, value)).toBe(round);
  });

  it("can place conflicting values, erase and undo in reverse order without mutating clues", () => {
    const fresh = startRound();
    const first = editCell(fresh, 0, 7);
    expect(findConflicts(first.cells)).toEqual(new Set([0, 5, 19, 72]));
    const second = editCell(first, 0, 1);
    expect(findConflicts(second.cells).size).toBe(0);
    const erased = editCell(second, 0, 0);
    expect(erased.cells[0]).toBe(0);
    expect(undoEdit(erased)).toEqual(second);
    expect(undoEdit(second)).toEqual(first);
    expect(undoEdit(first)).toEqual(fresh);
    expect(undoEdit(fresh)).toBe(fresh);
    expect(fresh.clues[0]).toBe(0);
  });

  it("rejects wrong boards, bad shapes and a valid grid that rewrites clues", () => {
    const { clues } = startRound();
    for (const invalidValue of [0, 1.5, 10, -1, NaN, 3]) {
      const cells = FIRST_SOLUTION.slice();
      cells[0] = invalidValue;
      expect(isSolved(cells, clues)).toBe(false);
    }
    expect(isSolved(FIRST_SOLUTION.slice(1), clues)).toBe(false);
    expect(isSolved([...FIRST_SOLUTION, 9], clues)).toBe(false);
    expect(isSolved(FIRST_SOLUTION, [])).toBe(false);
    const unrelatedSolution = FIRST_SOLUTION.map((digit) =>
      digit === 1 ? 2 : digit === 2 ? 1 : digit,
    );
    expect(findConflicts(unrelatedSolution).size).toBe(0);
    expect(isSolved(unrelatedSolution, clues)).toBe(false);
    expect(isSolved(FIRST_SOLUTION, clues)).toBe(true);
  });

  it("resets to the unmodified clues and an empty undo history", () => {
    const played = editCell(startRound(2), 0, 2);
    const restarted = startRound(played.puzzleIndex);
    expect(restarted.cells).toEqual(restarted.clues);
    expect(restarted.cells).not.toEqual(played.cells);
    expect(restarted.history).toEqual([]);
    expect(startRound(999)).toEqual(startRound());
  });
});

describe("keyboard navigation", () => {
  it.each([
    [0, "ArrowUp", 0],
    [0, "ArrowLeft", 0],
    [8, "ArrowRight", 8],
    [9, "ArrowLeft", 9],
    [80, "ArrowDown", 80],
    [2, "ArrowRight", 3],
    [18, "ArrowDown", 27],
    [28, "ArrowUp", 19],
    [30, "Home", 27],
    [30, "End", 35],
  ])("from %i with %s moves to %i without wrapping", (index, key, expected) => {
    expect(navigationTarget(index, key)).toBe(expected);
  });

  it("supports jumping to the first or last cell, but not unrelated keys", () => {
    expect(navigationTarget(30, "Home", true)).toBe(0);
    expect(navigationTarget(30, "End", true)).toBe(80);
    expect(navigationTarget(30, "Tab")).toBeUndefined();
  });
});
