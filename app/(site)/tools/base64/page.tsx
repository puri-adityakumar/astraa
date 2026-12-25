import type { Metadata } from "next";
import { base64Metadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { Base64PageClient } from "@/components/base64/base64-page-client";

export const metadata: Metadata = base64Metadata;

export default function Base64Page() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <Base64PageClient />
    </>
  );
}
