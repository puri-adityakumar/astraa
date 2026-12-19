import type { Metadata } from "next";
import { currencyMetadata } from "@/lib/site-metadata";
import { CurrencyConverterClient } from "@/components/currency/currency-converter";

export const metadata: Metadata = currencyMetadata;

export default function CurrencyConverterPage() {
  return <CurrencyConverterClient />;
}
