import Link from "next/link";

import { cn } from "@/lib/utils";
import { countWord, toolTiles } from "@/lib/web/landing";
import { FoldoutTile } from "./foldout-tile";
import { SteppedHeading } from "./stepped-heading";
import { GUTTER } from "./styles";

/** Uneven heights and sizes so the row reads as scattered tiles, not a grid. */
const SCATTER = [
  { drop: "lg:mt-0", size: "w-20", tilt: "-rotate-3" },
  { drop: "lg:mt-9", size: "w-16", tilt: "rotate-2" },
  { drop: "lg:-mt-3", size: "w-[4.5rem]", tilt: "rotate-6" },
  { drop: "lg:mt-7", size: "w-20", tilt: "-rotate-6" },
  { drop: "lg:mt-1", size: "w-16", tilt: "-rotate-2" },
  { drop: "lg:mt-10", size: "w-[4.5rem]", tilt: "rotate-3" },
  { drop: "lg:mt-4", size: "w-20", tilt: "-rotate-3" },
];

export function ToolsSection() {
  const tiles = toolTiles();

  return (
    <section aria-labelledby="tools-heading" className={cn(GUTTER, "relative pt-28 sm:pt-40")}>
      <SteppedHeading
        id="tools-heading"
        size="giant"
        lines={[`${countWord(tiles.length)} tools.`, "Zero sign-ups."]}
        solid
      />
      <div data-tile-floor className="mt-8 border-t border-border sm:mt-10" />
      <ul className="grid grid-cols-3 gap-x-3 gap-y-10 pt-14 sm:grid-cols-5 lg:grid-cols-7">
        {tiles.map(({ name, path, note }, index) => {
          const { drop, size, tilt } = SCATTER[(index + Math.floor(index / 7) * 3) % 7]!;
          return (
            <li key={path} className={drop}>
              <Link
                href={path}
                className="group inline-flex flex-col rounded-lg focus-visible:outline"
              >
                <FoldoutTile
                  path={path}
                  className={cn(
                    size,
                    tilt,
                    "motion-safe:transition-transform motion-safe:duration-300",
                    "motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:rotate-0",
                    "motion-safe:group-focus-visible:-translate-y-1.5",
                  )}
                />
                <span className="mt-4 text-sm font-semibold text-foreground sm:text-base">
                  {name}
                </span>
                <span className="font-mono text-xs leading-5 text-muted-foreground">{note}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
