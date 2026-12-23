import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { SnakeClient } from "@/components/games/snake-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/snake",
  title: "Snake",
  description:
    "Play Snake in your browser with arrow keys or touch controls. " +
    "Eat diamonds to grow, avoid collisions, and see how much of the board you can fill.",
  openGraphDescription: "Steer, collect diamonds, and fill the board. Play with keyboard or touch.",
  twitterDescription: false,
});

export default function SnakePage() {
  return <SnakeClient />;
}
