export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export const SIZE = DIGITS.length;
export const BOX_SIZE = 3;
const POSITIONS = Array.from({ length: SIZE * SIZE }, (_, index) => index);

export const PUZZLES = [
  "000007046540060100070140050057934020090080070020715460010052080004070095760400000",
  "020009307000000045705034800602001003308406501500300702009160204260000000104700050",
  "005600070600010802007020016060200197050879020972001080490080200506090004020005900",
] as const;

type Change = { index: number; previous: number };

type Round = {
  puzzleIndex: number;
  clues: readonly number[];
  cells: readonly number[];
  history: readonly Change[];
};

export function rowOf(index: number): number {
  return Math.floor(index / SIZE);
}

export function columnOf(index: number): number {
  return index % SIZE;
}

export function boxOf(index: number): number {
  return Math.floor(rowOf(index) / BOX_SIZE) * BOX_SIZE + Math.floor(columnOf(index) / BOX_SIZE);
}

const UNITS = [rowOf, columnOf, boxOf].flatMap((unitOf) =>
  DIGITS.map((digit) => POSITIONS.filter((index) => unitOf(index) === digit - 1)),
);

export function findConflicts(cells: readonly number[]): ReadonlySet<number> {
  const conflicts = new Set<number>();
  for (const unit of UNITS) {
    const first = new Map<number, number>();
    for (const index of unit) {
      const digit = cells[index];
      if (!digit) continue;
      const other = first.get(digit);
      if (other === undefined) {
        first.set(digit, index);
      } else {
        conflicts.add(other);
        conflicts.add(index);
      }
    }
  }
  return conflicts;
}

export function isSolved(cells: readonly number[], clues: readonly number[]): boolean {
  return cells.length === POSITIONS.length
    && clues.length === POSITIONS.length
    && POSITIONS.every((index) => {
      const digit = cells[index];
      const clue = clues[index];
      return digit !== undefined && Number.isInteger(digit) && digit >= 1 && digit <= SIZE
        && (clue === 0 || clue === digit);
    }) && findConflicts(cells).size === 0;
}

export function startRound(puzzleIndex = 0): Round {
  const puzzle = PUZZLES[puzzleIndex];
  const clues = Array.from(puzzle ?? PUZZLES[0], Number);
  return { puzzleIndex: puzzle ? puzzleIndex : 0, clues, cells: clues, history: [] };
}

export function editCell(round: Round, index: number, value: number): Round {
  if (!Number.isInteger(index) || round.clues[index] !== 0
    || !Number.isInteger(value) || value < 0 || value > SIZE) return round;

  const previous = round.cells[index];
  if (previous === undefined || previous === value) return round;

  const cells = round.cells.slice();
  cells[index] = value;
  return { ...round, cells, history: [...round.history, { index, previous }] };
}

export function undoEdit(round: Round): Round {
  const change = round.history.at(-1);
  if (!change) return round;
  const cells = round.cells.slice();
  cells[change.index] = change.previous;
  return { ...round, cells, history: round.history.slice(0, -1) };
}

export function navigationTarget(
  index: number,
  key: string,
  wholeGrid = false,
): number | undefined {
  const rowStart = rowOf(index) * SIZE;
  switch (key) {
    case "ArrowLeft": return Math.max(rowStart, index - 1);
    case "ArrowRight": return Math.min(rowStart + SIZE - 1, index + 1);
    case "ArrowUp": return index >= SIZE ? index - SIZE : index;
    case "ArrowDown": return index < SIZE * (SIZE - 1) ? index + SIZE : index;
    case "Home": return wholeGrid ? 0 : rowStart;
    case "End": return wholeGrid ? SIZE * SIZE - 1 : rowStart + SIZE - 1;
    default: return undefined;
  }
}
