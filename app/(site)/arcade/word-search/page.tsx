import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { WordSearchClient } from "@/components/games/word-search-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/word-search",
  title: "Word Search",
  description:
    "Find five themed words in each six-by-six grid. Play Astraa’s free, untimed "
    + "Word Search with a mouse, keyboard, or touch.",
  openGraphDescription:
    "Find five hidden words on each themed board. No timer, just you and the grid.",
  twitterDescription: "Find five themed words in Astraa’s untimed Word Search.",
});

export default function WordSearchPage() {
  return <WordSearchClient />;
}
