import { describe, expect, it } from "vitest";

import { BOARD_SIZE, PUZZLES, moveCell, selectWord, traceLine } from "./word-search";
import type { FoundWord } from "./word-search";

describe("straight lines", () => {
  it.each([
    [7, 10, [7, 8, 9, 10]],
    [10, 7, [10, 9, 8, 7]],
    [2, 20, [2, 8, 14, 20]],
    [20, 2, [20, 14, 8, 2]],
    [0, 21, [0, 7, 14, 21]],
    [21, 0, [21, 14, 7, 0]],
    [5, 20, [5, 10, 15, 20]],
    [20, 5, [20, 15, 10, 5]],
  ])("traces %i to %i in selection order", (start, end, expected) => {
    expect(traceLine(start, end)).toEqual(expected);
  });

  it.each([[5, 6], [0, 8], [0, 0], [-1, 0], [35, 36], [1.5, 3], [NaN, 5]])(
    "rejects invalid endpoints %s to %s", (start, end) => {
      expect(traceLine(start, end)).toBeNull();
      expect(selectWord(PUZZLES[0], [], start, end)).toEqual({ kind: "not-straight" });
    },
  );

  it("does not skip intervening letters or count a partial word", () => {
    expect(selectWord(PUZZLES[0], [], 24, 26)).toEqual({ kind: "not-a-word" });
    expect(selectWord(PUZZLES[0], [], 24, 28)).toEqual({ kind: "not-a-word" });
    expect(selectWord(PUZZLES[0], [], 0, 3)).toEqual({ kind: "not-a-word" });
  });
});

describe("curated puzzles", () => {
  it.each(PUZZLES)("$theme accepts every occurrence and can always be completed", (puzzle) => {
    expect(puzzle.rows).toHaveLength(BOARD_SIZE);
    puzzle.rows.forEach((row) => expect(row).toMatch(/^[A-Z]{6}$/));
    expect(new Set(puzzle.words).size).toBe(5);
    const solved: FoundWord[] = [];
    const axes = new Set<number>();

    for (const word of puzzle.words) {
      expect(word).toMatch(/^[A-Z]{4,6}$/);
      let firstMatch: FoundWord | undefined;
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const coordinates = [...word].map((_, i) => [x + dx * i, y + dy * i] as const);
              if (coordinates.map(([cx, cy]) => puzzle.rows[cy]?.[cx]).join("") !== word) continue;

              const cells = coordinates.map(([cx, cy]) => cy * BOARD_SIZE + cx);
              const first = cells[0]!;
              const last = cells[cells.length - 1]!;
              const match = { word, cells };
              expect(selectWord(puzzle, solved, first, last)).toEqual({ kind: "found", match });
              expect(selectWord(puzzle, solved, last, first)).toEqual({
                kind: "found", match: { word, cells: cells.toReversed() },
              });
              expect(selectWord(puzzle, [...solved, match], first, last))
                .toEqual({ kind: "already-found" });
              axes.add(Math.abs(dx) + Math.abs(dy) * 2);
              firstMatch ??= match;
            }
          }
        }
      }
      expect(firstMatch, `missing ${word}`).toBeDefined();
      if (firstMatch) solved.push(firstMatch);
    }

    expect(solved.map(({ word }) => word)).toEqual(puzzle.words);
    const markings = solved.flatMap(({ cells }) => cells);
    expect(new Set(markings).size).toBeLessThan(markings.length);
    expect(axes.size).toBe(3);
  });

  it("counts a target once across different occurrences and directions (fixture)", () => {
    const puzzle = { theme: "Fixture", rows: ["FERNAA", "AANREF"], words: ["FERN"] };
    const previous = [{ word: "FERN", cells: [0, 1, 2, 3] }];
    expect(selectWord(puzzle, [], 11, 8)).toEqual({
      kind: "found", match: { word: "FERN", cells: [11, 10, 9, 8] },
    });
    expect(selectWord(puzzle, previous, 8, 11)).toEqual({ kind: "already-found" });
  });

  it("uses six different themes and layouts", () => {
    expect(new Set(PUZZLES.map(({ theme }) => theme)).size).toBe(6);
    expect(new Set(PUZZLES.map(({ rows }) => rows.join(""))).size).toBe(6);
  });
});

describe("keyboard navigation", () => {
  it.each([
    [0, "ArrowUp", 0], [0, "ArrowLeft", 0], [5, "ArrowRight", 5], [35, "ArrowDown", 35],
    [14, "ArrowUp", 8], [14, "ArrowLeft", 13], [14, "ArrowDown", 20], [14, "ArrowRight", 15],
    [14, "Tab", undefined],
  ])("moves from %i with %s without wrapping", (from, key, destination) => {
    expect(moveCell(from, key)).toBe(destination);
  });
});
