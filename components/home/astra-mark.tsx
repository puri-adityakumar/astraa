"use client";

import { useEffect, useRef } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import {
  ASTRA_MASK,
  DARK_MARK_PALETTE,
  LIGHT_MARK_PALETTE,
  fitMark,
  markCanvasSize,
  renderMark,
  shrinkMask,
  type PixelMask,
} from "@/lib/web/astra-mark";
import { isDarkTheme, usePixelLoop } from "./use-pixel-loop";

const SWEEP_SECONDS = 6;

const masks = new Map<number, PixelMask>();

function maskFor(factor: number): PixelMask {
  const mask = masks.get(factor) ?? shrinkMask(ASTRA_MASK, factor);
  masks.set(factor, mask);
  return mask;
}

/** The mark's bitmap and whole-pixel cell size for a given available width. */
export function markLayout(width: number): { mask: PixelMask; cell: number } {
  const { factor, cell } = fitMark(width);
  return { mask: maskFor(factor), cell };
}

/** अस्त्र as a giant dithered bitmap that lights up under the mouse. */
export function AstraMark({ className }: { className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{ clientX: number; clientY: number } | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (event: PointerEvent) => {
      pointer.current = event.pointerType === "mouse" ? event : null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  usePixelLoop(frameRef, (seconds) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const available = frameRef.current?.clientWidth;
    if (!canvas || !context || !available) return;
    const { mask, cell } = markLayout(available);
    const { width, height } = markCanvasSize(mask);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.style.width = `${width * cell}px`;
    canvas.style.height = `${height * cell}px`;
    const box = canvas.getBoundingClientRect();
    const image = context.createImageData(width, height);
    renderMark(image.data, mask, isDarkTheme() ? DARK_MARK_PALETTE : LIGHT_MARK_PALETTE, {
      sweep: reducedMotion ? -1 : ((seconds % SWEEP_SECONDS) / SWEEP_SECONDS) * 2.4 - 0.4,
      pointer: pointer.current && {
        x: (pointer.current.clientX - box.left) / cell,
        y: (pointer.current.clientY - box.top) / cell,
      },
    });
    context.putImageData(image, 0, 0);
  }, { fps: 16, still: reducedMotion });

  return (
    <div ref={frameRef} className={className}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="अस्त्र"
        data-astra-mark
        className={cn("mx-auto block [image-rendering:pixelated]")}
      />
    </div>
  );
}
