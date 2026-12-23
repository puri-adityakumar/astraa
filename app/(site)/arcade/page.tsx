import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { availableGames, indexableGames } from "@/lib/games";
import { GamesClient } from "@/components/games/games-client";

const hasShippedGames = availableGames().length > 0;
const description = hasShippedGames
  ? "Play free games and puzzles in the Astraa Arcade with keyboard or touch. No downloads required."
  : "The Astraa Arcade is in the works.";

export const metadata: Metadata = {
  title: "Arcade",
  description,
  keywords: ["Astraa Arcade", "browser games", "online games", "free games"],
  openGraph: {
    images: [socialImage],
    title: "Arcade",
    description,
    url: "/arcade",
  },
  twitter: {
    ...twitterCard,
    title: "Arcade",
    description,
  },
  alternates: { canonical: "/arcade" },
  ...(indexableGames().length > 0 ? {} : { robots: { index: false, follow: true } }),
};

export default function GamesPage() {
  return <GamesClient />;
}
