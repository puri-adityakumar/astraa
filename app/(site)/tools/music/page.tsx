import type { Metadata } from "next";
import { musicMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { LofiStudioClient } from "@/components/music/lofi-studio-client";

export const metadata: Metadata = musicMetadata;

export default function LofiPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <LofiStudioClient />
    </>
  );
}
