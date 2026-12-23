import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { SudokuClient } from "@/components/games/sudoku/sudoku-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/sudoku",
  title: "Sudoku",
  description:
    "Play classic 9×9 Sudoku in your browser. Fill each row, column and box with digits 1–9. "
    + "Three untimed puzzles with touch controls, keyboard play and undo.",
  openGraphDescription: "Three classic 9×9 puzzles, no timer. Play by touch or keyboard.",
});

export default function SudokuPage() {
  return <SudokuClient />;
}
