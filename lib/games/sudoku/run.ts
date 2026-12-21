import { MAX_MOVES } from "../leaderboard";
import { PUZZLES, editCell, findConflicts, isSolved, startRound, undoEdit } from "./sudoku-game";

type Round = ReturnType<typeof startRound>;

export function scoreRound(
  round: Round,
  entries: number,
  conflicts = findConflicts(round.cells),
): number {
  let blanks = 0;
  let filled = 0;
  round.clues.forEach((clue, index) => {
    if (clue) return;
    blanks++;
    if (round.cells[index] && !conflicts.has(index)) filled++;
  });
  if (filled < blanks) return Math.floor(500 * filled / blanks);
  return 500 + Math.max(0, 500 - 10 * (entries - blanks));
}

export function encodeEdit(index: number, value: number): string {
  return `${String(index).padStart(2, "0")}${value}`;
}

export function verifyRun(_seed: number, moves: string, elapsed: number): number | null {
  if (typeof moves !== "string" || !moves.length || moves.length > MAX_MOVES
    || !Number.isFinite(elapsed) || elapsed < 0 || /[^0-9-]/.test(moves)) return null;
  const puzzle = Number(moves[0]);
  if (!PUZZLES[puzzle]) return null;
  let round = startRound(puzzle);
  let entries = 0;
  let cursor = 1;
  while (cursor < moves.length) {
    const previous = round;
    if (moves[cursor] === "-") {
      round = undoEdit(round);
      cursor++;
    } else {
      const edit = moves.slice(cursor, cursor + 3);
      if (!/^\d{3}$/.test(edit)) return null;
      const digit = Number(edit[2]);
      round = editCell(round, Number(edit.slice(0, 2)), digit);
      if (digit) entries++;
      cursor += 3;
    }
    if (round === previous) return null;
    if (!round.cells.includes(0) && isSolved(round.cells, round.clues)) {
      return cursor === moves.length ? scoreRound(round, entries) : null;
    }
  }
  return null;
}
