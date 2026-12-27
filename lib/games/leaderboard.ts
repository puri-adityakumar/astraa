export const GAME_IDS = [
  "snake", "dino", "wayfinder", "memory", "sudoku", "word-search",
] as const;
export type GameId = typeof GAME_IDS[number];
export const MAX_MOVES = 12_000;
export const TOP = 9;
export const NAME_PATTERN = /^[a-zA-Z0-9_]{1,12}$/;
export const PLATFORMS = ["x", "instagram"] as const;
export type Platform = typeof PLATFORMS[number];
export type Social = { platform: Platform; handle: string; photo?: string | undefined };
export type Leader = { name: string; score: number; social?: Social | undefined };
export type Ticket = { id: string; seed: number };

export function normalizeHandle(platform: Platform, input: string): string | null {
  const handle = input.trim().replace(/^@/, "");
  const pattern = platform === "x"
    ? /^[a-zA-Z0-9_]{1,15}$/
    : /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-zA-Z0-9_.]{1,30}$/;
  return pattern.test(handle) ? handle.toLowerCase() : null;
}

export function qualifies(leaders: Leader[], score: number, name?: string): boolean {
  const previous = leaders.find((entry) => entry.name === name);
  if (previous) return score > previous.score;
  return score > (leaders[TOP - 1]?.score ?? 0);
}
