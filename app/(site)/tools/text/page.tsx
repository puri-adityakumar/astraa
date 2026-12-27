import type { Metadata } from "next";
import { textMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { TextGeneratorClient } from "@/components/text/text-generator-client";

export const metadata: Metadata = textMetadata;

export default function TextGeneratorPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <TextGeneratorClient />
    </>
  );
}
