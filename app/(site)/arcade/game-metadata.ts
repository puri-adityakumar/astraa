import type { Metadata } from "next";
import { gameRobots } from "@/lib/games";
import { createPageMetadata } from "@/lib/page-metadata";

type GameMetadataOptions = Omit<Parameters<typeof createPageMetadata>[0], "robots">;

export function createGameMetadata(options: GameMetadataOptions): Metadata {
  return createPageMetadata({ ...options, robots: gameRobots(options.path) });
}
