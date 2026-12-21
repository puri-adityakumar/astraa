import type { Metadata } from "next";
import { base64Metadata } from "@/lib/site-metadata";
import { Base64Client } from "@/components/base64/base64-client";

export const metadata: Metadata = base64Metadata;

export default function Base64Page() {
  return <Base64Client />;
}
