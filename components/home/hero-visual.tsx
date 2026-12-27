"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { DitherReveal } from "./dither-reveal";
import { DitherSun } from "./dither-sun";
import { FoldoutTile } from "./foldout-tile";
import { box, runTileScene } from "./tile-scene";

const TILES = [
  { path: "/tools/json", angle: -12, at: "left-[6%] top-[4%] w-20 lg:w-28" },
  { path: "/tools/password", angle: 10, at: "left-[30%] top-[17%] w-12 lg:w-16" },
  { path: "/tools/calculator", angle: 14, at: "left-[86%] top-[2%] w-14 lg:w-20" },
  { path: "/tools/regex", angle: -9, at: "left-[-3%] top-[45%] w-11 lg:w-14" },
  { path: "/tools/units", angle: -16, at: "left-[84%] top-[70%] w-16 lg:w-24" },
  { path: "/arcade/dino", angle: 8, at: "left-[3%] top-[79%] w-14 lg:w-20" },
  { path: "/tools/currency", angle: 12, at: "left-[44%] top-[88%] w-12 lg:w-16" },
];

/** Share of the hero scrolled away before its tiles let go. */
const RELEASE_AT = 0.16;
const RETURN_AT = 0.02;

function HeroTiles() {
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const layer = layerRef.current;
    const scene = layer?.closest<HTMLElement>("[data-tile-scene]");
    if (!layer || !scene || reducedMotion) return;
    return runTileScene({
      layer,
      scene,
      floats: true,
      solids: (toScene) => {
        const floor = scene.querySelector("[data-tile-floor]");
        const lines = Array.from(scene.querySelectorAll('[data-solid="true"]'), (line) => {
          const { x, y, width, height } = toScene(line);
          // Capitals start 11% into the line box and stand on a baseline 76% down.
          return { x, y: y + height * 0.11, width, height: height * 0.65 };
        });
        return [...(floor ? box(toScene(floor), -4000) : []), ...lines];
      },
      decide: ({ top }) => {
        const scrolled = -top / window.innerHeight;
        if (scrolled > RELEASE_AT) return "fall";
        return scrolled < RETURN_AT ? "home" : null;
      },
    });
  }, [reducedMotion]);

  return (
    <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {TILES.map(({ path, angle, at }) => (
        <span
          key={path}
          data-tile
          data-angle={angle}
          className={cn("absolute will-change-transform", at)}
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <FoldoutTile path={path} />
        </span>
      ))}
    </div>
  );
}

/** Real product screens over a dithered sun, with tool tiles floating around them. */
export function HeroVisual() {
  return (
    <div className="relative h-[25rem] sm:h-[34rem] lg:h-[41rem]">
      <DitherSun
        className={cn(
          "absolute left-1/2 top-1/2 w-[34rem] -translate-x-1/2 -translate-y-1/2",
          "sm:w-[48rem] lg:w-[42rem] xl:w-[58rem]",
        )}
      />
      <div
        className={cn(
          "absolute left-[4%] top-[27%] w-[34rem] origin-top-left rotate-[-5deg]",
          "sm:w-[46rem] lg:left-[2%] lg:top-[29%] lg:w-[54rem]",
        )}
      >
        <DitherReveal cell={6} delay={180} className="block">
          <span
            className={cn(
              "block overflow-hidden rounded-xl border border-border bg-background",
              "shadow-[0_30px_80px_-20px_rgb(21_36_87/0.45)] dark:shadow-[0_30px_90px_#000]",
            )}
          >
            <Image
              src="/assets/landing/json-light.webp"
              fetchPriority="high"
              alt="The JSON editor with a live tree preview"
              width={1600}
              height={1025}
              sizes="(min-width: 1024px) 864px, (min-width: 640px) 736px, 544px"
              className="block w-full dark:hidden"
            />
            <Image
              src="/assets/landing/json-dark.webp"
              fetchPriority="high"
              alt="The JSON editor with a live tree preview"
              width={1600}
              height={1025}
              sizes="(min-width: 1024px) 864px, (min-width: 640px) 736px, 544px"
              className="hidden w-full dark:block"
            />
          </span>
        </DitherReveal>
      </div>
      <div
        className={cn(
          "absolute left-[49%] top-[4%] w-[10.5rem] rotate-[6deg] sm:left-[52%] sm:w-[14rem]",
          "lg:left-[50%] lg:top-[5%] lg:w-[16.75rem]",
        )}
      >
        <DitherReveal cell={6} delay={320} className="block">
          <span
            className={cn(
              "block overflow-hidden rounded-[2rem] border-[5px] border-[#1b2440] bg-background",
              "shadow-[0_24px_70px_-12px_rgb(21_36_87/0.55)] lg:rounded-[2.5rem] lg:border-[7px]",
              "dark:border-[#23262f] dark:shadow-[0_24px_80px_#000]",
            )}
          >
            <Image
              src="/assets/landing/lofi-light.webp"
              alt="Lofi Focus Studio on a phone, with its focus timer and pixel visualizer"
              width={840}
              height={1800}
              sizes="(min-width: 1024px) 268px, (min-width: 640px) 224px, 168px"
              className="block w-full dark:hidden"
            />
            <Image
              src="/assets/landing/lofi-dark.webp"
              alt="Lofi Focus Studio on a phone, with its focus timer and pixel visualizer"
              width={840}
              height={1800}
              sizes="(min-width: 1024px) 268px, (min-width: 640px) 224px, 168px"
              className="hidden w-full dark:block"
            />
          </span>
        </DitherReveal>
      </div>
      <HeroTiles />
    </div>
  );
}
