"use client";

import { ArrowUpRight, Github } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL } from "@/lib/web/github";
import { countWord, toolTiles } from "@/lib/web/landing";
import { switchToTerminalFlavour } from "@/components/try-terminal";
import { HeroVisual } from "./hero-visual";
import { StatsBar } from "./stats-bar";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER, PRIMARY_ACTION } from "./styles";
import styles from "./hero-section.module.css";

const COMPACT_ACTION = cn(
  "group inline-flex min-h-touch items-center justify-center gap-1.5 rounded-md",
  "text-sm font-semibold hover:bg-primary/10 focus-visible:outline sm:gap-2",
  "motion-safe:transition-colors",
);
const PIXEL_ICON = cn(
  "size-5 fill-current text-primary motion-safe:transition-transform",
  "motion-safe:group-hover:-rotate-6",
);

export function HeroSection() {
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
            <Link
              href="/explore"
              className={cn(PRIMARY_ACTION, styles.toolkit, "group relative gap-3 py-4")}
            >
              Explore the toolkit
              <svg
                aria-hidden="true"
                viewBox="0 0 10 8"
                className={cn(
                  "h-4 w-5 fill-[#ffda4b] motion-safe:transition-transform",
                  "motion-safe:group-hover:translate-x-1",
                )}
              >
                <path d="M5 0h1v1h1v1h1v1h2v2H8v1H7v1H6v1H5V6h1V5H0V3h6V2H5Z" />
              </svg>
            </Link>
            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center">
              <button type="button" onClick={switchToTerminalFlavour} className={COMPACT_ACTION}>
                <svg aria-hidden="true" viewBox="0 0 20 20" className={PIXEL_ICON}>
                  <path d="M1 4h3v2h2v2h2v4H6v2H4v2H1v-3h2v-2h2V9H3V7H1zm8 10h10v2H9z" />
                </svg>
                Terminal
              </button>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <Link href="/arcade" className={COMPACT_ACTION}>
                <svg aria-hidden="true" viewBox="0 0 20 20" className={PIXEL_ICON}>
                  <path
                    fillRule="evenodd"
                    d="M4 2h2v2H4zm10 0h2v2h-2zM6 4h8v2h3v2h2v7h-2v-3h-2v4H5v-4H3v3H1V8h2V6h3z
                      m0 4v3h2V8zm6 0v3h2V8zM3 16h2v2H3zm12 0h2v2h-2z"
                  />
                </svg>
                Arcade
              </Link>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={COMPACT_ACTION}
              >
                <Github aria-hidden="true" className={cn(PIXEL_ICON, "size-[18px] fill-none")} />
                GitHub
                <ArrowUpRight
                  aria-hidden="true"
                  className="hidden size-3 text-muted-foreground sm:block"
                />
              </a>
            </div>
          </div>
          <StatsBar className="mt-3 max-w-[27rem]" />
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}
