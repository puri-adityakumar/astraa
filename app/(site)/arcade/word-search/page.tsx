import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { gameRobots } from "@/lib/games";

import { WordSearchClient } from "@/components/games/word-search-client";

export const metadata: Metadata = {
  title: "Word Search",
  description:
    "Find five themed words in each six-by-six grid. Play Astraa’s free, untimed "
    + "Word Search with a mouse, keyboard, or touch.",
  robots: gameRobots("/arcade/word-search"),
  openGraph: {
    images: [socialImage],
    title: "Word Search",
    description: "Find five hidden words on each themed board. No timer, just you and the grid.",
    url: "/arcade/word-search",
  },
  twitter: {
    ...twitterCard,
    title: "Word Search",
    description: "Find five themed words in Astraa’s untimed Word Search.",
  },
  alternates: { canonical: "/arcade/word-search" },
};

export default function WordSearchPage() {
  return <WordSearchClient />;
}
