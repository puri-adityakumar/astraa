import type { Metadata } from "next";
import { toolsMetadata } from "@/lib/site-metadata";
import { ToolsClient } from "@/components/tools/tools-client";

export const metadata: Metadata = toolsMetadata;

export default function ToolsPage() {
  return <ToolsClient />;
}
