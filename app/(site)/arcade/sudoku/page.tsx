import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { gameRobots } from "@/lib/games";
import { SudokuClient } from "@/components/games/sudoku/sudoku-client";

export const metadata: Metadata = {
  title: "Sudoku",
  description:
    "Play classic 9×9 Sudoku in your browser. Fill each row, column and box with digits 1–9. "
    + "Three untimed puzzles with touch controls, keyboard play and undo.",
  robots: gameRobots("/arcade/sudoku"),
  openGraph: {
    images: [socialImage],
    title: "Sudoku",
    description: "Three classic 9×9 puzzles, no timer. Play by touch or keyboard.",
    url: "/arcade/sudoku",
  },
  twitter: {
    ...twitterCard,
    title: "Sudoku",
    description: "Three classic 9×9 puzzles, no timer. Play by touch or keyboard.",
  },
  alternates: { canonical: "/arcade/sudoku" },
};

export default function SudokuPage() {
  return <SudokuClient />;
}
