import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { gameRobots } from "@/lib/games";
import { WayfinderClient } from "@/components/games/wayfinder-client";

export const metadata: Metadata = {
  title: "Wayfinder",
  description:
    "Unfold a field map, light three beacons, and find the exit in Wayfinder, "
    + "an original untimed Astraa maze game for keyboard or touch.",
  robots: gameRobots("/arcade/pacman"),
  openGraph: {
    images: [socialImage],
    title: "Wayfinder",
    description: "Light three beacons and find your way out of an original field-map maze.",
    url: "/arcade/pacman",
  },
  twitter: {
    ...twitterCard,
    title: "Wayfinder",
    description: "Light three beacons and find your way out of an original field-map maze.",
  },
  alternates: { canonical: "/arcade/pacman" },
};

export default function WayfinderPage() {
  return <WayfinderClient />;
}
