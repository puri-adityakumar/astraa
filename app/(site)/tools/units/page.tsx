import type { Metadata } from "next";
import { unitsMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { UnitConverterClient } from "@/components/units/unit-converter";

export const metadata: Metadata = unitsMetadata;

export default function UnitConverterPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <UnitConverterClient />
    </>
  );
}
