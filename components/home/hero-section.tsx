"use client";

import { ArrowRight, Gamepad2, Github, Terminal } from "lucide-react";
import Link from "next/link";

import { useSearchModifier } from "@/hooks/use-search-modifier";
import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { countWord, toolTiles } from "@/lib/web/landing";
import { switchToTerminalFlavour } from "@/components/try-terminal";
import { HeroVisual } from "./hero-visual";
import { StatsBar } from "./stats-bar";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER, PRIMARY_ACTION, SECONDARY_ACTION } from "./styles";

const COMPACT_ACTION = cn(SECONDARY_ACTION, "px-1");
const KEY_STYLE = "rounded border bg-card px-1.5 py-0.5 font-mono text-xs leading-4 dark:bg-muted";

export function HeroSection() {
  const modifier = useSearchModifier();

  return (
    <section aria-labelledby="hero-heading" className="relative z-10">
      <div
        className={cn(
          GUTTER,
          "grid gap-10 pb-10 pt-10 sm:pt-14",
          "lg:min-h-[min(calc(100svh-4rem),54rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]",
          "lg:items-center lg:gap-6 lg:pt-6",
        )}
      >
        <div className="relative z-10">
          <SteppedHeading
            as="h1"
            id="hero-heading"
            size="hero"
            lines={["The tools you", "keep googling."]}
            stepClassName="ml-[0.4em] sm:ml-[0.7em]"
          />
          <p className="mt-7 max-w-[27rem] text-lg leading-7 text-muted-foreground">
            Format some JSON, convert a currency, shrink an image, fix a regex.{" "}
            <strong className="font-semibold text-foreground">
              {countWord(toolTiles().length)} free tools in one tab, no sign-up.
            </strong>{" "}
            Most of what you type never leaves your browser.
          </p>
          <div className="mt-8 grid max-w-[27rem] gap-3">
            <Link href="/explore" className={PRIMARY_ACTION}>
              Explore the toolkit
              <ArrowRight aria-hidden="true" className="size-4 text-[#ffda4b]" />
            </Link>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <button type="button" onClick={switchToTerminalFlavour} className={COMPACT_ACTION}>
                <Terminal aria-hidden="true" className="size-4" />
                Terminal
              </button>
              <Link href="/arcade" className={COMPACT_ACTION}>
                <Gamepad2 aria-hidden="true" className="size-4" />
                Arcade
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={COMPACT_ACTION}
              >
                <Github aria-hidden="true" className="size-4" />
                Source
              </a>
            </div>
          </div>
          <p className="mt-7 hidden text-sm text-muted-foreground md:block">
            In a hurry? <kbd className={KEY_STYLE}>{modifier}</kbd>{" "}
            <kbd className={KEY_STYLE}>K</kbd> finds any of them.
          </p>
          <StatsBar className="mt-5" />
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}
