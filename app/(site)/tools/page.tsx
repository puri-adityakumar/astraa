import type { Metadata } from "next";
import { socialImage, twitterCard } from "@/lib/social-preview";
import { ToolsClient } from "@/components/tools/tools-client";

export const metadata: Metadata = {
  title: "Tools",
  description:
    "Explore free browser tools for calculations, passwords, hashing, editing Markdown, and "
    + "resizing images. Currency conversion uses online rates.",
  keywords: ["utility tools", "developer tools", "online tools", "free tools"],
  openGraph: {
    images: [socialImage],
    title: "Tools",
    description: "Free utility tools for developers and creators.",
    url: "/tools",
  },
  twitter: {
    ...twitterCard,
    title: "Tools",
    description: "Free utility tools for developers.",
  },
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return <ToolsClient />;
}
