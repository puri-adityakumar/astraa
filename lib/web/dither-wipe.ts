import { cellsToSvgPath } from "@/lib/terminal/dither";
import { BAYER_8X8 } from "./dither";

/** The Bayer matrix repeats every 8 cells, so masks move in jumps of 8 to stay on the grid. */
const TILE_CELLS = 8;
const RAMP_CELLS = 32;
const SOLID_CELLS = 640;

export interface WipeTravel {
  /** Mask offsets in px, from fully hidden to fully shown. */
  from: number;
  to: number;
  steps: number;
}

/**
 * One 8-cell-wide column of an ordered-dither ramp that is solid at the top and
 * empty at the bottom; repeated sideways it dissolves any edge into pixels.
 */
export function ditherRamp(rows: number): boolean[][] {
  return Array.from({ length: Math.max(0, rows) }, (_, y) => {
    const density = 1 - (y + 0.5) / rows;
    return Array.from({ length: TILE_CELLS }, (_, x) => {
      const threshold = ((BAYER_8X8[y % TILE_CELLS]?.[x] ?? 0) + 0.5) / 64;
      return threshold < density;
    });
  });
}

function svgUrl(rows: number, cell: number, body: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_CELLS * cell}" ` +
    `height="${rows * cell}" viewBox="0 0 ${TILE_CELLS} ${rows}" ` +
    `shape-rendering="crispEdges">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** CSS mask image for a section edge: solid at the top (or bottom when flipped). */
export function ditherEdgeUrl(rows: number, cell: number, flipped = false): string {
  const ramp = ditherRamp(rows);
  const path = cellsToSvgPath(flipped ? ramp.reverse() : ramp);
  return svgUrl(rows, cell, `<path d="${path}"/>`);
}

/** CSS mask image for a top-to-bottom reveal: a tall solid block with a dithered lower edge. */
export function ditherWipeUrl(cell: number): string {
  return svgUrl(
    SOLID_CELLS + RAMP_CELLS,
    cell,
    `<path d="M0 0h${TILE_CELLS}v${SOLID_CELLS}h-${TILE_CELLS}z"/>` +
      `<path transform="translate(0 ${SOLID_CELLS})" d="${cellsToSvgPath(ditherRamp(RAMP_CELLS))}"/>`,
  );
}

/** How far the wipe mask travels to uncover an element of the given height. */
export function ditherWipeTravel(height: number, cell: number): WipeTravel {
  const jump = TILE_CELLS * cell;
  const steps = Math.max(1, Math.ceil((height + RAMP_CELLS * cell) / jump));
  const from = -(SOLID_CELLS + RAMP_CELLS) * cell;
  return { from, to: from + steps * jump, steps };
}
