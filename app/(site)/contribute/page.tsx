import type { Metadata } from "next";

import { ContributeSection } from "@/components/home/contribute-section";
import { FounderNote } from "@/components/home/founder-note";

export const metadata: Metadata = {
  title: "Contribute",
  description: "Help improve Astraa, report an issue, or explore the contribution guidelines.",
  alternates: { canonical: "/contribute" },
};

export default function ContributePage() {
  return (
    <div className="mx-auto max-w-7xl pb-8 pt-20">
      <ContributeSection />
      <FounderNote className="pt-28" />
    </div>
  );
}
