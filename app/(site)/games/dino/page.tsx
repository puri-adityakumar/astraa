import type { Metadata } from "next";
import { gameRobots } from "@/lib/games";
import { DinoClient } from "@/components/games/dino-client";

export const metadata: Metadata = {
  title: "Dino Jump",
  description:
    "Guide Pip over survey markers in Dino Jump, Astraa’s local browser runner. "
    + "Play with touch or keyboard and see how far you can get.",
  robots: gameRobots("/games/dino"),
  openGraph: {
    title: "Dino Jump",
    description: "Hop over survey markers in Astraa’s local browser runner.",
    url: "/games/dino",
  },
  alternates: { canonical: "/games/dino" },
};

export default function DinoPage() {
  return <DinoClient />;
}
