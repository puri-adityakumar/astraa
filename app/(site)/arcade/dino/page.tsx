import type { Metadata } from "next";
import { socialImage } from "@/lib/social-preview";
import { gameRobots } from "@/lib/games";
import { DinoClient } from "@/components/games/dino-client";

export const metadata: Metadata = {
  title: "Dino Jump",
  description:
    "Guide Pip over survey markers in Dino Jump, Astraa’s local browser runner. "
    + "Play with touch or keyboard and see how far you can get.",
  robots: gameRobots("/arcade/dino"),
  openGraph: {
    images: [socialImage],
    title: "Dino Jump",
    description: "Hop over survey markers in Astraa’s local browser runner.",
    url: "/arcade/dino",
  },
  alternates: { canonical: "/arcade/dino" },
};

export default function DinoPage() {
  return <DinoClient />;
}
