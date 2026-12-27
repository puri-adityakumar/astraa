import { availableGames } from "@/lib/games";
import { tools } from "@/lib/tools";

export interface ToolTile {
  name: string;
  path: string;
  note: string;
}

export interface GameShot {
  name: string;
  path: string;
  note: string;
  image: string;
  alt: string;
}

const TOOL_NOTES: Record<string, { name: string; note: string }> = {
  "/tools/password": { name: "Password", note: "not Password123" },
  "/tools/hash": { name: "Hash", note: "sha-256 and friends" },
  "/tools/epoch": { name: "Unix time", note: "0 = Jan 1970" },
  "/tools/text": { name: "Lorem Ipsum", note: "words for later" },
  "/tools/currency": { name: "Currency", note: "online rates" },
  "/tools/image": { name: "Image Resizer", note: "make it fit" },
  "/tools/units": { name: "Units", note: "10 km = 6.21 mi" },
  "/tools/calculator": { name: "Calculator", note: "2 + 2 = 4" },
  "/tools/markdown": { name: "Markdown", note: "drop in a .md" },
  "/tools/music": { name: "Lofi Studio", note: "timer + beats" },
  "/tools/base64": { name: "Base64", note: "aGVsbG8=" },
  "/tools/snippet-generator": { name: "Snippets", note: "code, dressed up" },
  "/tools/json": { name: "JSON", note: "up to 50 MB" },
  "/tools/sql": { name: "SQL", note: "one tidy query" },
  "/tools/regex": { name: "Regex", note: "/\\d+/g" },
};

/** Every tool on the site, with the short label the landing page shows under its tile. */
export function toolTiles(): ToolTile[] {
  return tools
    .filter((tool) => !tool.comingSoon)
    .map(({ name, path }) => ({ name, path, note: "", ...TOOL_NOTES[path] }));
}

const GAME_NOTES: Record<string, { note: string; alt: string }> = {
  "/arcade/snake": {
    note: "Collect diamonds. Avoid yourself.",
    alt: "A blue snake heading for a diamond on a night-lit board",
  },
  "/arcade/dino": {
    note: "Pip versus the survey markers.",
    alt: "Pip the dinosaur jumping in a desert at sunset",
  },
  "/arcade/pacman": {
    note: "Three beacons, then the exit.",
    alt: "A stone and hedge maze with golden beacons",
  },
  "/arcade/memory": {
    note: "Eight pairs. No timer.",
    alt: "A grid of moon cards by a lantern-lit pond, two turned over",
  },
  "/arcade/sudoku": {
    note: "Three puzzles, with Undo.",
    alt: "A Sudoku board under cherry blossom",
  },
  "/arcade/word-search": {
    note: "Five words. One helpful owl.",
    alt: "Letter tiles in a library with an owl keeping the word list",
  },
};

export function gameShots(): GameShot[] {
  return availableGames().map(({ name, path }) => ({
    name,
    path,
    image: `/assets/landing/${path.split("/").pop()}.webp`,
    note: GAME_NOTES[path]?.note ?? "",
    alt: GAME_NOTES[path]?.alt ?? name,
  }));
}

/** Commands offered under the landing prompt. Each one answers inline, with no network. */
export const PROMPT_EXAMPLES = [
  "/units 10 km to mi",
  "(18 * 24) / 3",
  "/base64 hello",
  "/regex /\\d+/g a1b22c333",
  "/hash hello",
  "/password --length 24",
] as const;

const NUMBER_WORDS = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
  "Nineteen", "Twenty",
];

/** Spells small counts for headlines ("Fourteen"), falling back to digits. */
export function countWord(count: number): string {
  return NUMBER_WORDS[count] ?? String(count);
}
