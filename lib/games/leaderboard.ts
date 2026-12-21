export const GAME_IDS = [
  "snake", "dino", "wayfinder", "memory", "sudoku", "word-search",
] as const;
export type GameId = typeof GAME_IDS[number];
export const MAX_MOVES = 12_000;
export const TOP = 9;
export const NAME_PATTERN = /^[a-zA-Z0-9_]{1,12}$/;
export type Leader = { name: string; score: number };
export type Ticket = { id: string; seed: number };

export function qualifies(leaders: Leader[], score: number, name?: string): boolean {
  const previous = leaders.find((entry) => entry.name === name);
  if (previous) return score > previous.score;
  return score > (leaders[TOP - 1]?.score ?? 0);
}
