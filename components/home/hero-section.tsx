"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { useSearchModifier } from "@/hooks/use-search-modifier";
import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { LandingBackground } from "@/components/landing-background";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { StatsBar } from "./stats-bar";

const KEY_STYLE =
  "rounded border bg-card px-2 py-0.5 font-mono font-medium leading-4 dark:bg-muted";

export function HeroSection() {
  const modifier = useSearchModifier();
  const reducedMotion = useReducedMotion();

  return (
    <section
      className="web-hero relative -my-6 grid flex-1 grid-rows-[1fr_auto_1fr] sm:-my-8 lg:-my-12"
    >
      <LandingBackground />
      <div className="relative row-start-2 mx-auto w-full max-w-3xl px-4 pb-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          Stop Searching, Start Solving
          <br />
          <span className="text-primary">
            अस्त्र at your{" "}
            <span className="stroke relative isolate whitespace-nowrap">command</span>
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">
          Your all-in-one utility suite. A{" "}
          <span className="font-medium text-foreground">vast collection</span>{" "}
          of powerful tools{" "}
          <span className="font-medium text-foreground">compiled in one place</span>,{" "}
          <span className="font-medium text-foreground">running directly in your browser.</span>
        </p>
        <div className="mt-10 flex justify-center">
          <ShimmerButton
            asChild
            background="var(--explore-fill)"
            shimmerColor="#ffda4b"
            shimmerSize="2px"
            className={cn(
              "gap-2 px-10 py-4 font-medium leading-6 text-white",
              "border-[#142879] bg-[var(--explore-fill)] shadow-[0_4px_0_#111d50]",
              "focus-visible:outline",
              !reducedMotion && "hover:-translate-y-0.5 active:translate-y-0.5",
              "dark:border-[#4461de] dark:shadow-[0_4px_0_#11246f]",
              "[--explore-fill:#1b3098] dark:[--explore-fill:#233fbb]",
              "dark:hover:[--explore-fill:#2b48c4]",
            )}
          >
            <Link href="/explore">
              Explore
              <ArrowRight className="size-4 text-[#ffda4b]" aria-hidden="true" />
            </Link>
          </ShimmerButton>
        </div>
        <p className="mt-8 text-sm text-muted-foreground">
          Press <kbd className={KEY_STYLE}>{modifier}</kbd>
          {" + "}
          <kbd className={KEY_STYLE}>K</kbd>{" "}
          for quick access
        </p>
      </div>
      <div className="relative row-start-3">
        <StatsBar />
      </div>
    </section>
  );
}
