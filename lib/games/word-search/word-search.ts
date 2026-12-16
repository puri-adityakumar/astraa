export const BOARD_SIZE = 6;

interface Puzzle {
  readonly theme: string;
  readonly rows: readonly string[];
  readonly words: readonly string[];
}

export const PUZZLES = [
  {
    theme: "Field notes",
    rows: ["DSEPXK", "UESNUO", "EDEOIP", "EGDRMP", "FERNLV", "AIBPKZ"],
    words: ["FERN", "MOSS", "PINE", "REED", "SEDGE"],
  },
  {
    theme: "Night sky",
    rows: ["IDMCDL", "EVKONZ", "DSSMOG", "FWTEVN", "GZATAW", "TORBIT"],
    words: ["COMET", "MOON", "NOVA", "ORBIT", "STAR"],
  },
  {
    theme: "Tide pool",
    rows: ["EDITLK", "MKELPW", "GLEACT", "EHVRGF", "SMAOBO", "UBOCGF"],
    words: ["CORAL", "CRAB", "KELP", "SHELL", "TIDE"],
  },
  {
    theme: "Ridgeline",
    rows: ["ZEGDIR", "TWPITK", "SAGOAS", "EWAELE", "REPHUS", "CGKMSF"],
    words: ["CREST", "PEAK", "RIDGE", "SLOPE", "TALUS"],
  },
  {
    theme: "Workshop",
    rows: ["GUVISE", "ADPDPH", "UHRVLA", "GELIFG", "EHTALF", "GWVKGL"],
    words: ["DRILL", "FILE", "GAUGE", "LATHE", "VISE"],
  },
  {
    theme: "Weather map",
    rows: ["CLOUDF", "PMLNRO", "EVIOAL", "XWSMIL", "ITFANB", "BFHFVI"],
    words: ["CLOUD", "FROST", "HAIL", "RAIN", "WIND"],
  },
] as const satisfies readonly Puzzle[];

export interface FoundWord {
  readonly word: string;
  readonly cells: readonly number[];
}

type Selection =
  | { kind: "not-straight" | "not-a-word" | "already-found" }
  | { kind: "found"; match: FoundWord };

const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

export function traceLine(start: number, end: number): number[] | null {
  if (
    ![start, end].every((cell) => Number.isInteger(cell) && cell >= 0 && cell < CELL_COUNT)
    || start === end
  ) return null;

  const dx = end % BOARD_SIZE - start % BOARD_SIZE;
  const dy = Math.floor(end / BOARD_SIZE) - Math.floor(start / BOARD_SIZE);
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;

  const step = Math.sign(dx) + Math.sign(dy) * BOARD_SIZE;
  return Array.from({ length: Math.max(Math.abs(dx), Math.abs(dy)) + 1 },
    (_, i) => start + i * step);
}

export function selectWord(
  puzzle: Puzzle,
  found: readonly FoundWord[],
  start: number,
  end: number,
): Selection {
  const cells = traceLine(start, end);
  if (!cells) return { kind: "not-straight" };

  const letters = cells.map((cell) =>
    puzzle.rows[Math.floor(cell / BOARD_SIZE)]?.[cell % BOARD_SIZE] ?? "").join("");
  const reverse = [...letters].reverse().join("");
  const word = puzzle.words.find((target) => target === letters || target === reverse);
  if (!word) return { kind: "not-a-word" };
  if (found.some((match) => match.word === word)) return { kind: "already-found" };
  return { kind: "found", match: { word, cells } };
}

export function moveCell(cell: number, key: string): number | undefined {
  switch (key) {
    case "ArrowLeft": return cell % BOARD_SIZE === 0 ? cell : cell - 1;
    case "ArrowRight": return cell % BOARD_SIZE === BOARD_SIZE - 1 ? cell : cell + 1;
    case "ArrowUp": return cell < BOARD_SIZE ? cell : cell - BOARD_SIZE;
    case "ArrowDown": return cell >= CELL_COUNT - BOARD_SIZE ? cell : cell + BOARD_SIZE;
    default: return undefined;
  }
}
