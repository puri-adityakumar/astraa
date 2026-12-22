import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import { foldoutHref } from "@/lib/web/foldout";

interface FoldoutTileProps {
  path: string;
  className?: string;
  style?: CSSProperties;
}

/** A tool or game illustration on a rounded app-icon tile. Decorative. */
export function FoldoutTile({ path, className, style }: FoldoutTileProps) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        "grid aspect-square place-items-center rounded-[24%] border",
        "border-[#b9c6ee] bg-white shadow-[0_3px_0_#c6d3f4]",
        "dark:border-[#2b3a70] dark:bg-[#10162b] dark:shadow-[0_3px_0_#070b18]",
        className,
      )}
    >
      <svg
        viewBox="0 0 72 64"
        fill="none"
        stroke="#152457"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-[66%]"
      >
        <use href={foldoutHref(path) ?? ""} />
      </svg>
    </span>
  );
}
