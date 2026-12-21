import type { Metadata } from "next";

import { ContributeSection } from "@/components/home/contribute-section";

export const metadata: Metadata = {
  title: "Contribute",
  description: "Help improve Astraa, report an issue, or explore the contribution guidelines.",
  alternates: { canonical: "/contribute" },
};

export default function ContributePage() {
  return <ContributeSection />;
}
