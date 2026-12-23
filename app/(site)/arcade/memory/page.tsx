import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { MemoryClient } from "@/components/games/memory-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/memory",
  title: { absolute: "Memory | astraa" },
  description:
    "Flip cards and find all eight pairs in as few moves as you can. Play Astraa’s "
    + "free Memory game with a keyboard or by touch, without a timer or a download.",
  openGraphDescription:
    "Match eight pairs in as few moves as you can. No timer, just you and the deck.",
  twitterDescription: "Find all eight pairs in Astraa’s untimed card-matching game.",
});

export default function MemoryPage() {
  return <MemoryClient />;
}
