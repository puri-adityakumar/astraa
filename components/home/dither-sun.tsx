"use client";

import { useEffect, useRef } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { DARK_SUN_PALETTE, LIGHT_SUN_PALETTE, renderSun } from "@/lib/web/dither-sun";
import { isDarkTheme, usePixelLoop } from "./use-pixel-loop";

const CELL_PX = 4;
const REST = { x: -0.75, y: -0.6 };

function lightToward(canvas: HTMLElement, mouse: { x: number; y: number }) {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const x = (mouse.x - left - width / 2) / (width / 2);
  const y = (mouse.y - top - height / 2) / (height / 2);
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
}

/** A dithered sun whose lit side follows the mouse. */
export function DitherSun({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<ImageData | null>(null);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const light = useRef(REST);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (pointerType === "mouse") mouse.current = { x: clientX, y: clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  usePixelLoop(canvasRef, (time) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const size = Math.max(1, Math.round(canvas.clientWidth / CELL_PX));
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const aim = mouse.current ? lightToward(canvas, mouse.current) : REST;
    light.current = {
      x: light.current.x + (aim.x - light.current.x) * 0.12,
      y: light.current.y + (aim.y - light.current.y) * 0.12,
    };
    if (imageRef.current?.width !== size) imageRef.current = context.createImageData(size, size);
    const image = imageRef.current;
    renderSun(image.data, size, isDarkTheme() ? DARK_SUN_PALETTE : LIGHT_SUN_PALETTE, {
      ...light.current,
      time,
    });
    context.putImageData(image, 0, 0);
  }, { fps: 20, still: reducedMotion });

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none aspect-square [image-rendering:pixelated]", className)}
    />
  );
}
