import type { Metadata } from "next";
import { availableGames, indexableGames } from "@/lib/games";
import { GamesClient } from "@/components/games/games-client";

const hasShippedGames = availableGames().length > 0;
const description = hasShippedGames
  ? "Play free browser games on Astraa with keyboard or touch. No downloads required."
  : "Astraa’s collection of browser games is in the works.";

export const metadata: Metadata = {
  title: "Games",
  description,
  keywords: ["browser games", "online games", "free games"],
  openGraph: {
    title: "Games",
    description,
    url: "/games",
    images: ["/assets/astraa_banner.jpg"],
  },
  twitter: {
    card: "summary",
    title: "Games",
    description,
  },
  alternates: { canonical: "/games" },
  ...(indexableGames().length > 0 ? {} : { robots: { index: false, follow: true } }),
};

export default function GamesPage() {
  return <GamesClient />;
}
