import type { Metadata } from "next";
import { regexMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { RegexPageClient } from "@/components/regex-tester/regex-page-client";

export const metadata: Metadata = regexMetadata;

export default function RegexTesterPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <RegexPageClient />
    </>
  );
}
