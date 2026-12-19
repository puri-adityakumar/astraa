import type { Metadata } from "next";
import { regexMetadata } from "@/lib/site-metadata";
import { RegexTesterClient } from "@/components/regex-tester/regex-tester-client";

export const metadata: Metadata = regexMetadata;

export default function RegexTesterPage() {
  return <RegexTesterClient />;
}
