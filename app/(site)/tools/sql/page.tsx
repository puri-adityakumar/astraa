import type { Metadata } from "next";
import { sqlMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { SqlFormatterClient } from "@/components/sql/sql-formatter-client";

export const metadata: Metadata = sqlMetadata;

export default function SqlFormatterPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <SqlFormatterClient />
    </>
  );
}
