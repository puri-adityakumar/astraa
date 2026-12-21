import { PUZZLES, selectWord } from "./word-search";
import type { FoundWord } from "./word-search";

export const FULL_REWARD = 200;
export const MIN_REWARD = 100;
export const MISS_COST = 25;
const ATTEMPTS_PER_WORD = 1 + (FULL_REWARD - MIN_REWARD) / MISS_COST;
const MAX_REPLAY = 1 + PUZZLES[0].words.length * ATTEMPTS_PER_WORD * 2;

export interface Run {
  board: number;
  found: readonly FoundWord[];
  score: number;
  reward: number;
  moves: string;
}

export function beginRun(board: number): Run {
  return {
    board,
    found: [],
    score: 0,
    reward: FULL_REWARD,
    moves: String(board),
  };
}

export function attempt(run: Run, first: number, last: number): { run: Run; feedback: string } {
  const result = selectWord(PUZZLES[run.board]!, run.found, first, last);
  const moves = run.moves + first.toString(36) + last.toString(36);
  if (result.kind === "found") {
    return {
      run: {
        ...run,
        moves,
        found: [...run.found, result.match],
        score: run.score + run.reward,
        reward: FULL_REWARD,
      },
      feedback: `${result.match.word} +${run.reward}`,
    };
  }
  const feedback = {
    "not-straight": "Use a straight line",
    "not-a-word": "Not on the list",
    "already-found": "Already found",
  }[result.kind];
  return {
    run: run.reward === MIN_REWARD ? run : { ...run, moves, reward: run.reward - MISS_COST },
    feedback,
  };
}

export function verifyRun(_seed: number, moves: string, elapsed: number): number | null {
  if (
    !Number.isFinite(elapsed) || elapsed < 0 ||
    moves.length > MAX_REPLAY || moves.length % 2 !== 1 || !/^[0-5][0-9a-z]+$/.test(moves)
  ) return null;

  let run = beginRun(Number(moves[0]));
  const total = PUZZLES[run.board]!.words.length;
  for (let i = 1; i < moves.length; i += 2) {
    if (run.found.length === total || moves[i] === moves[i + 1]) return null;
    const first = parseInt(moves[i]!, 36);
    const last = parseInt(moves[i + 1]!, 36);
    const next = attempt(run, first, last).run;
    if (next === run) return null;
    run = next;
  }
  return run.found.length === total ? run.score : null;
}
