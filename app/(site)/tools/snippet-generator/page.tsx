// app/(site)/tools/snippet-generator/page.tsx
import type { Metadata } from "next";
import { snippetGeneratorMetadata } from "@/lib/site-metadata";
import { SnippetGeneratorClient } from "@/components/snippet-generator/snippet-generator-client";

export const metadata: Metadata = snippetGeneratorMetadata;

export default function SnippetGeneratorPage() {
  return <SnippetGeneratorClient />;
}
