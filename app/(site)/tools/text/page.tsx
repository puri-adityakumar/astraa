import type { Metadata } from "next";
import { textMetadata } from "@/lib/site-metadata";
import { TextGeneratorClient } from "@/components/text/text-generator-client";

export const metadata: Metadata = textMetadata;

export default function TextGeneratorPage() {
  return <TextGeneratorClient />;
}
