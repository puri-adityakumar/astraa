import { Brain, Compass, Gamepad2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type Game = {
  name: string
  description: string
  path: string
  icon: LucideIcon
  comingSoon?: boolean
  noindex?: boolean
}

export const games: Game[] = [
  // Arcade Games
  {
    name: "Snake",
    description: "Steer with arrow keys or touch, collect diamonds, and try to fill the board.",
    path: "/arcade/snake",
    icon: Gamepad2,
    noindex: true,
  },
  {
    name: "Dino Jump",
    description: "Astraa’s local runner: hop Pip over survey markers.",
    path: "/arcade/dino",
    icon: Gamepad2,
    noindex: true,
  },
  {
    name: "Wayfinder",
    description: "Light three beacons, open the exit, and chart a new maze. No timer.",
    path: "/arcade/pacman",
    icon: Compass,
    noindex: true,
  },

  // Puzzle Games
  {
    name: "Memory",
    description: "Find eight pairs in as few moves as you can. No timer.",
    path: "/arcade/memory",
    icon: Brain,
    noindex: true,
  },
  {
    name: "Sudoku",
    description: "Solve three classic 9×9 puzzles with Undo and a larger-cell view. No timer.",
    path: "/arcade/sudoku",
    icon: Brain,
    noindex: true,
  },
  {
    name: "Word Search",
    description: "Find five hidden words in each of six untimed grids. Tap, drag, or use keys.",
    path: "/arcade/word-search",
    icon: Brain,
    noindex: true,
  }
]

/** Registry entries that are playable today, in registry order. */
export function availableGames(list: readonly Game[] = games): Game[] {
  return list.filter((game) => !game.comingSoon);
}

export function indexableGames(list: readonly Game[] = games): Game[] {
  return availableGames(list).filter((game) => !game.noindex);
}

export function gameRobots(path: string): { index: boolean; follow: true } {
  return { index: indexableGames().some((game) => game.path === path), follow: true };
}
