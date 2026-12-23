import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/page-metadata";
import { ToolsClient } from "@/components/tools/tools-client";

export const metadata: Metadata = createPageMetadata({
  path: "/tools",
  title: "Tools",
  description:
    "Explore free browser tools for calculations, passwords, hashing, editing Markdown, and "
    + "resizing images. Currency conversion uses online rates.",
  keywords: ["utility tools", "developer tools", "online tools", "free tools"],
  openGraphDescription: "Free utility tools for developers and creators.",
  twitterDescription: "Free utility tools for developers.",
});

export default function ToolsPage() {
  return <ToolsClient />;
}
