import type { Metadata } from "next";
import { socialImage } from "@/lib/social-preview";
import { gameRobots } from "@/lib/games";
import { SnakeClient } from "@/components/games/snake-client";

export const metadata: Metadata = {
  title: "Snake",
  description:
    "Play Snake in your browser with arrow keys or touch controls. " +
    "Eat diamonds to grow, avoid collisions, and see how much of the board you can fill.",
  robots: gameRobots("/arcade/snake"),
  openGraph: {
    images: [socialImage],
    title: "Snake",
    description: "Steer, collect diamonds, and fill the board. Play with keyboard or touch.",
    url: "/arcade/snake",
  },
  alternates: { canonical: "/arcade/snake" },
};

export default function SnakePage() {
  return <SnakeClient />;
}
