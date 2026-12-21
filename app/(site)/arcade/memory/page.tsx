import type { Metadata } from "next";
import { gameRobots } from "@/lib/games";
import { MemoryClient } from "@/components/games/memory-client";

export const metadata: Metadata = {
  title: { absolute: "Memory | astraa" },
  description:
    "Flip cards and find all eight pairs in as few moves as you can. Play Astraa’s "
    + "free Memory game with a keyboard or by touch, without a timer or a download.",
  robots: gameRobots("/arcade/memory"),
  openGraph: {
    title: "Memory | astraa",
    description: "Match eight pairs in as few moves as you can. No timer, just you and the deck.",
    url: "/arcade/memory",
  },
  twitter: {
    card: "summary",
    title: "Memory | astraa",
    description: "Find all eight pairs in Astraa’s untimed card-matching game.",
  },
  alternates: { canonical: "/arcade/memory" },
};

export default function MemoryPage() {
  return <MemoryClient />;
}
