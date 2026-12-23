import type { Metadata } from "next";
import { regexMetadata } from "@/lib/site-metadata";
import { RegexPageClient } from "@/components/regex-tester/regex-page-client";

export const metadata: Metadata = regexMetadata;

export default function RegexTesterPage() {
  return <RegexPageClient />;
}
