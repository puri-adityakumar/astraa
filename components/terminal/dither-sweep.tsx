"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { DITHER_SWEEP_MS, ditherSweepFrame } from "@/lib/terminal/dither";

const CELL_PX = 4;

interface DitherSweepProps {
  onDone: () => void;
}

/**
 * One-shot left-to-right dither sweep painted in the current accent colour.
 * Fills its positioned parent; the parent should clip with overflow-hidden.
 */
export function DitherSweep({ onDone }: DitherSweepProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finish = useEffectEvent(onDone);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      finish();
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    const cols = Math.ceil(canvas.clientWidth / CELL_PX);
    const rows = Math.ceil(canvas.clientHeight / CELL_PX);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    // The text-term-accent class resolves the scheme accent that is active right now.
    context.fillStyle = getComputedStyle(canvas).color;
    const edge = (cell: number) => Math.round(cell * CELL_PX * ratio);

    let start: number | null = null;
    let frame = 0;
    const draw = (now: number) => {
      start ??= now;
      const progress = (now - start) / DITHER_SWEEP_MS;
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (progress >= 1) {
        finish();
        return;
      }
      ditherSweepFrame(cols, rows, progress).forEach((row, y) => {
        row.forEach((lit, x) => {
          if (lit) context.fillRect(edge(x), edge(y), edge(x + 1) - edge(x), edge(y + 1) - edge(y));
        });
      });
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-term-accent"
    />
  );
}
