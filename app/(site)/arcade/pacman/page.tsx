import type { Metadata } from "next";
import { createGameMetadata } from "../game-metadata";
import { WayfinderClient } from "@/components/games/wayfinder-client";

export const metadata: Metadata = createGameMetadata({
  path: "/arcade/pacman",
  title: "Wayfinder",
  description:
    "Unfold a field map, light three beacons, and find the exit in Wayfinder, "
    + "an original untimed Astraa maze game for keyboard or touch.",
  openGraphDescription: "Light three beacons and find your way out of an original field-map maze.",
});

export default function WayfinderPage() {
  return <WayfinderClient />;
}
