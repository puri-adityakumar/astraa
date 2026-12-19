import { ASTRAA_DITHER_WORDMARK } from "@/lib/terminal/dither";
import { cn } from "@/lib/utils";

interface DitherWordmarkProps {
  className?: string;
}

const CELL_PX = 4;

/**
 * Deterministic ordered-dither "astraa" wordmark for the terminal entry screen.
 * Colours flow from --term-fg and --term-accent via currentColor so every dark
 * and light scheme renders accurately on the first paint.
 */
export function DitherWordmark({ className }: DitherWordmarkProps) {
  const { width, height, fgPath, accentPath } = ASTRAA_DITHER_WORDMARK;

  return (
    <svg
      aria-hidden="true"
      width={width * CELL_PX}
      height={height * CELL_PX}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={cn("block h-auto max-w-full select-none", className)}
    >
      <path d={accentPath} fill="currentColor" className="text-term-accent" />
      <path d={fgPath} fill="currentColor" className="text-term-fg" />
    </svg>
  );
}
