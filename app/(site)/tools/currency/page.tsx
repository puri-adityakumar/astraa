import type { Metadata } from "next";
import { currencyMetadata } from "@/lib/site-metadata";
import { PageStructuredData } from "@/components/page-structured-data";
import { CurrencyConverterClient } from "@/components/currency/currency-converter";

export const metadata: Metadata = currencyMetadata;

export default function CurrencyConverterPage() {
  return (
    <>
      <PageStructuredData metadata={metadata} />
      <CurrencyConverterClient />
    </>
  );
}
