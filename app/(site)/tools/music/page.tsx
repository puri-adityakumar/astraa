import type { Metadata } from "next";
import { musicMetadata } from "@/lib/site-metadata";
import { LofiStudioClient } from "@/components/music/lofi-studio-client";

export const metadata: Metadata = musicMetadata;

export default function LofiPage() {
  return <LofiStudioClient />;
}
