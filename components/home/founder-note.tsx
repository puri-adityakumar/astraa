"use client";

import { useInView, useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { ContributorAvatar } from "@/components/contributor-avatar";
import { FoldoutTile } from "./foldout-tile";

const OVERSHOOT = "cubic-bezier(0.34, 1.56, 0.64, 1)";

interface InlineTilesProps {
  paths: string[];
  shown: boolean;
}

function InlineTiles({ paths, shown }: InlineTilesProps) {
  return (
    <span aria-hidden="true" className="mx-[0.12em] inline-flex gap-[0.1em] align-[-0.12em]">
      {paths.map((path, index) => (
        <FoldoutTile
          key={path}
          path={path}
          style={{ transitionDelay: `${index * 110}ms`, transitionTimingFunction: OVERSHOOT }}
          className={cn(
            "w-[0.95em]",
            "motion-safe:transition-[transform,opacity] motion-safe:duration-500",
            index % 2 ? "rotate-6" : "-rotate-6",
            !shown && "translate-y-3 rotate-45 scale-50 opacity-0",
          )}
        />
      ))}
    </span>
  );
}

const BRIGHT = "font-semibold text-foreground";

/** The founder's own words, set large. */
export function FounderNote({ className }: { className?: string }) {
  const [ref, inView] = useInView();
  const reducedMotion = useReducedMotion();
  const shown = inView || reducedMotion;

  return (
    <figure ref={ref} className={className}>
      <blockquote
        className={cn(
          "text-[clamp(1.75rem,4.3vw,3.75rem)] font-semibold leading-[1.14] tracking-[-0.04em]",
          "text-muted-foreground/75",
        )}
      >
        &ldquo;This was <strong className={BRIGHT}>my first idea</strong> when I started coding.{" "}
        <InlineTiles paths={["/tools/regex", "/tools/json"]} shown={shown} /> I wanted to build
        this, but back then I{" "}
        <strong className={BRIGHT}>didn&apos;t have the skills</strong>.{" "}
        <strong className={BRIGHT}>Now I do</strong>, so{" "}
        <strong className={BRIGHT}>I made it</strong>{" "}
        <span className="whitespace-nowrap">
          <strong className={BRIGHT}>happen</strong>.&rdquo;{" "}
          <InlineTiles
            paths={["/tools/calculator", "/tools/units", "/arcade/snake"]}
            shown={shown}
          />
        </span>
      </blockquote>
      <figcaption className="mt-8">
        <a
          href="https://github.com/puri-adityakumar"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Aditya, founder, on GitHub"
          className={cn(
            "group inline-flex min-h-touch items-center gap-3 rounded-lg pr-2",
            "focus-visible:outline",
          )}
        >
          <ContributorAvatar
            imageUrl="https://github.com/puri-adityakumar.png"
            name="Aditya"
            className="size-11 border border-border"
          />
          <span className="leading-tight">
            <span className="block font-semibold text-foreground group-hover:underline">
              Aditya
            </span>
            <span className="block text-sm text-muted-foreground">Founder, astraa</span>
          </span>
        </a>
      </figcaption>
    </figure>
  );
}
