// app/(site)/tools/json/page.tsx
import type { Metadata } from "next";
import { jsonMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { JsonEditorClient } from "@/components/json/json-editor-client";

export const metadata: Metadata = jsonMetadata;

export default function JsonEditorPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <JsonEditorClient />
    </>
  );
}
