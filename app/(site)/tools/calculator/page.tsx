import type { Metadata } from "next";
import { calculatorMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { CalculatorClient } from "@/components/calculator/calculator-client";

export const metadata: Metadata = calculatorMetadata;

export default function CalculatorPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <CalculatorClient />
    </>
  );
}
