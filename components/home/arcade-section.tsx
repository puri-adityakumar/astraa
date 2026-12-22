import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { ditherEdgeUrl } from "@/lib/web/dither-wipe";
import { countWord, gameShots } from "@/lib/web/landing";
import { DitherReveal } from "./dither-reveal";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER } from "./styles";

const BAND = "bg-[#1b3098] dark:bg-[#15236b]";
const EDGE_ROWS = 24;
const EDGE_CELL = 6;

const TILT = [
  "lg:-rotate-3 lg:translate-y-6",
  "lg:rotate-[1.5deg]",
  "lg:rotate-3 lg:translate-y-10",
  "lg:rotate-2 lg:translate-y-4",
  "lg:-rotate-2 lg:translate-y-8",
  "lg:-rotate-[1.5deg]",
];

function DitherEdge({ side }: { side: "top" | "bottom" }) {
  return (
    <div
      aria-hidden="true"
      className={cn(BAND, "w-full")}
      style={{
        height: EDGE_ROWS * EDGE_CELL,
        maskImage: ditherEdgeUrl(EDGE_ROWS, EDGE_CELL, side === "top"),
        maskRepeat: "repeat-x",
      }}
    />
  );
}

export function ArcadeSection() {
  const shots = gameShots();

  return (
    <section aria-labelledby="arcade-heading" className="mt-28 sm:mt-40">
      <DitherEdge side="top" />
      <div className={BAND}>
        <div className={cn(GUTTER, "pb-16 pt-12 sm:pb-24 sm:pt-16")}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
            <SteppedHeading
              id="arcade-heading"
              size="large"
              lines={["For while the", "build is running."]}
              className="font-pixel font-normal tracking-[-0.06em] text-white"
            />
            <div>
              <p className="text-lg leading-7 text-[#c9d5ff]">
                {countWord(shots.length)} games and puzzles, drawn for Astraa.{" "}
                <strong className="font-semibold text-white">Keys or touch, no install.</strong>
              </p>
              <Link
                href="/arcade"
                className={cn(
                  "mt-3 inline-flex min-h-touch items-center gap-2 font-semibold text-[#ffda4b]",
                  "underline-offset-4 hover:underline focus-visible:outline",
                  "focus-visible:outline-[#ffda4b]",
                )}
              >
                Open the arcade
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
          <ul
            className={cn(
              "mt-14 grid grid-cols-2 gap-x-4 gap-y-9 sm:mt-20",
              "lg:grid-cols-3 lg:gap-x-9 lg:gap-y-14",
            )}
          >
            {shots.map(({ name, path, note, image, alt }, index) => (
              <li
                key={path}
                className={cn(
                  TILT[index % TILT.length],
                  "motion-safe:transition-transform motion-safe:duration-300",
                  "lg:hover:rotate-0 lg:focus-within:rotate-0",
                )}
              >
                <Link
                  href={path}
                  className={cn(
                    "group block rounded-xl focus-visible:outline focus-visible:outline-2",
                    "focus-visible:outline-offset-4 focus-visible:outline-[#ffda4b]",
                  )}
                >
                  <DitherReveal cell={6} delay={(index % 3) * 90} className="block">
                    <span
                      className={cn(
                        "block overflow-hidden rounded-xl border-2 border-[#0d1a5c]",
                        "shadow-[0_6px_0_#0d1a5c] group-hover:border-[#ffda4b]",
                      )}
                    >
                      <Image
                        src={image}
                        alt={alt}
                        width={960}
                        height={720}
                        sizes="(min-width: 1280px) 400px, (min-width: 1024px) 31vw, 46vw"
                        className="block w-full"
                      />
                    </span>
                  </DitherReveal>
                  <span className="mt-4 block text-base font-semibold text-white sm:text-lg">
                    {name}
                  </span>
                  <span className="block text-sm leading-5 text-[#c9d5ff]">{note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <DitherEdge side="bottom" />
    </section>
  );
}
