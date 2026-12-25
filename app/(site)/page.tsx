import type { Metadata } from "next";

import { GeistPixelSquare } from "@/lib/fonts/geist-pixel";
import { homeMetadata } from "@/lib/site-metadata";
import { cn } from "@/lib/utils";
import { PageStructuredData } from "@/components/page-structured-data";
import { LaunchWelcome } from "@/components/welcome/launch-welcome";
import {
  ArcadeSection,
  ClosingSection,
  ContributeSection,
  FounderNote,
  HeroSection,
  PromptSection,
  ToolsSection,
} from "@/components/home";
import { GUTTER } from "@/components/home/styles";
import { Growth } from "@/components/home/growth";
import { GrowthProvider } from "@/components/home/growth-provider";

export const metadata: Metadata = homeMetadata;

export default function Home() {
  return (
    <div className={cn(GeistPixelSquare.variable, "overflow-x-clip")}>
      <PageStructuredData metadata={metadata} />
      <GrowthProvider>
        <LaunchWelcome />
        <div data-tile-scene className="relative">
          <HeroSection />
          <ToolsSection />
        </div>
        <PromptSection />
        <ArcadeSection />
        <FounderNote className={cn(GUTTER, "pt-28 sm:pt-40")} />
        <div className={cn(GUTTER, "pt-32 sm:pt-48")}>
          <ContributeSection />
        </div>
        <Growth />
      </GrowthProvider>
      <ClosingSection />
    </div>
  );
}
