import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { DinoClient } from "@/components/games/dino-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/dino",
  title: "Dino Jump",
  description:
    "Guide Pip over survey markers in Dino Jump, Astraa’s local browser runner. "
    + "Play with touch or keyboard and see how far you can get.",
  openGraphDescription: "Hop over survey markers in Astraa’s local browser runner.",
  twitterDescription: false,
});

export default function DinoPage() {
  return <DinoClient />;
}
