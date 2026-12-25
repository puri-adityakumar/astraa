import type { Metadata } from "next";
import { passwordMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { PasswordGeneratorClient } from "@/components/password/password-generator";

export const metadata: Metadata = passwordMetadata;

export default function PasswordGeneratorPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <PasswordGeneratorClient />
    </>
  );
}
