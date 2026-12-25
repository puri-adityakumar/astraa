import type { Metadata } from "next";
import { hashMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { HashGeneratorClient } from "@/components/hash/hash-generator";

export const metadata: Metadata = hashMetadata;

export default function HashGeneratorPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <HashGeneratorClient />
    </>
  );
}
