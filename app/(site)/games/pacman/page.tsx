import type { Metadata } from "next";
import { gameRobots } from "@/lib/games";
import { WayfinderClient } from "@/components/games/wayfinder-client";

export const metadata: Metadata = {
  title: "Wayfinder",
  description:
    "Unfold a field map, light three beacons, and find the exit in Wayfinder, "
    + "an original untimed Astraa maze game for keyboard or touch.",
  robots: gameRobots("/games/pacman"),
  openGraph: {
    title: "Wayfinder",
    description: "Light three beacons and find your way out of an original field-map maze.",
    url: "/games/pacman",
  },
  twitter: {
    card: "summary",
    title: "Wayfinder",
    description: "Light three beacons and find your way out of an original field-map maze.",
  },
  alternates: { canonical: "/games/pacman" },
};

export default function WayfinderPage() {
  return <WayfinderClient />;
}
