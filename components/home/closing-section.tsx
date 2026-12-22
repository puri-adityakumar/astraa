"use client";

import { ArrowRight, Terminal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { markShelves } from "@/lib/web/astra-mark";
import { switchToTerminalFlavour } from "@/components/try-terminal";
import { AstraMark, markLayout } from "./astra-mark";
import { FoldoutTile } from "./foldout-tile";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER, PRIMARY_ACTION, SECONDARY_ACTION } from "./styles";
import { box, placeSettledTiles, runTileScene, type TileSceneOptions } from "./tile-scene";

const TILES = [
  { path: "/tools/password", angle: -14, at: "left-[50%] w-12 sm:w-20" },
  { path: "/tools/sql", angle: 20, at: "left-[66%] w-10 sm:w-16" },
  { path: "/arcade/memory", angle: -30, at: "left-[81%] w-11 sm:w-[4.5rem]" },
  { path: "/tools/music", angle: 12, at: "left-[58%] w-11 sm:w-[4.5rem]" },
  { path: "/tools/image", angle: 34, at: "left-[42%] w-10 sm:w-16" },
  { path: "/tools/markdown", angle: -8, at: "left-[73%] w-12 sm:w-20" },
];

function ClosingScene() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const scene = sceneRef.current;
    const layer = layerRef.current;
    if (!scene || !layer) return;

    const options: TileSceneOptions = {
      layer,
      scene,
      floats: false,
      solids: (toScene) => {
        const canvas = scene.querySelector("[data-astra-mark]");
        if (!canvas) return [];
        const mark = toScene(canvas);
        const { mask, cell } = markLayout(canvas.parentElement?.clientWidth ?? mark.width);
        const ground = { x: 0, y: mark.y + mark.height, width: scene.offsetWidth, height: 0 };
        const letters = markShelves(mask).map(({ x, y, width, height }) => ({
          x: mark.x + x * cell,
          y: mark.y + y * cell,
          width: width * cell,
          height: height * cell,
        }));
        return [...box(ground, -4000), ...letters];
      },
      decide: ({ top, height }) => (
        window.innerHeight - top > height * 0.55 ? "fall" : null
      ),
    };

    if (!reducedMotion) return runTileScene(options);
    const settleTiles = () => placeSettledTiles(options);
    const size = new ResizeObserver(settleTiles);
    size.observe(scene);
    return () => size.disconnect();
  }, [reducedMotion]);

  return (
    <div ref={sceneRef} className="relative overflow-clip pt-40 sm:pt-52">
      <AstraMark className={GUTTER} />
      <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
        {TILES.map(({ path, angle, at }) => (
          <span
            key={path}
            data-tile
            data-angle={angle}
            className={cn("invisible absolute -top-24 will-change-transform", at)}
          >
            <FoldoutTile path={path} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function ClosingSection() {
  return (
    <section aria-labelledby="closing-heading" className="pt-32 sm:pt-48">
      <div className={GUTTER}>
        <SteppedHeading
          id="closing-heading"
          size="giant"
          lines={["Now close the", "other tabs."]}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/explore" className={PRIMARY_ACTION}>
            Explore the toolkit
            <ArrowRight aria-hidden="true" className="size-4 text-[#ffda4b]" />
          </Link>
          <button type="button" onClick={switchToTerminalFlavour} className={SECONDARY_ACTION}>
            <Terminal aria-hidden="true" className="size-4" />
            Open the Terminal
          </button>
        </div>
      </div>
      <ClosingScene />
    </section>
  );
}
