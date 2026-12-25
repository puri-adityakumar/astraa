import type { Metadata } from "next";

import { createPageMetadata } from "@/lib/page-metadata";
import { ContributeSection } from "@/components/home/contribute-section";
import { FounderNote } from "@/components/home/founder-note";

export const metadata: Metadata = createPageMetadata({
  path: "/contribute",
  title: "Contribute",
  description: "Help improve Astraa, report an issue, or explore the contribution guidelines.",
});

export default function ContributePage() {
  return (
    <div className="mx-auto max-w-7xl pb-8 pt-20">
      <ContributeSection heading="h1" />
      <FounderNote className="pt-28" />
    </div>
  );
}
