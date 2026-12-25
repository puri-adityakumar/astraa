import type { Metadata } from "next";
import { imageMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { ImageResizerClient } from "@/components/image/image-resizer";

export const metadata: Metadata = imageMetadata;

export default function ImageResizerPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <ImageResizerClient />
    </>
  );
}
