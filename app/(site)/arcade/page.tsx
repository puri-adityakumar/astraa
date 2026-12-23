import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { availableGames, indexableGames } from "@/lib/games";
import { GamesClient } from "@/components/games/games-client";

const hasShippedGames = availableGames().length > 0;
const description = hasShippedGames
  ? "Play free games and puzzles in the Astraa Arcade with keyboard or touch. No downloads required."
  : "The Astraa Arcade is in the works.";

export const metadata: Metadata = createPageMetadata({
  path: "/arcade",
  title: "Arcade",
  description,
  keywords: ["Astraa Arcade", "browser games", "online games", "free games"],
  ...(indexableGames().length > 0 ? {} : { robots: { index: false, follow: true } }),
});

export default function GamesPage() {
  return <GamesClient />;
}
