"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/animations/hooks";
import {
  SCREEN_HEIGHT, SCREEN_WIDTH, bandLevels, ditherBattery, posterBattery, screenHue, screenPalette,
  stepBattery,
} from "@/lib/music/battery";
import { cn } from "@/lib/utils";
import type { Battery } from "@/lib/music/battery";
import type { Rgb } from "@/lib/web/dither";

const FALLBACK_BACKGROUND: Rgb = [5, 7, 13];
const FALLBACK_ACCENT: Rgb = [109, 140, 255];
const COLOR_REFRESH_SECONDS = 1;

/** Resolves any CSS colour (rgb, hex, oklch, vars already computed) to RGB via a 1px canvas. */
function cssRgb(probe: CanvasRenderingContext2D, color: string, fallback: Rgb): Rgb {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
  return a > 0 ? [r, g, b] : fallback;
}

/**
 * Dithered take on Windows Media Player's "Battery" visualization. Colours come from the
 * canvas's own CSS `background-color` (screen) and `color` (accent).
 */
export function BatteryScreen({
  analyser, active, className,
}: {
  analyser: AnalyserNode | null;
  active: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const batteryRef = useRef<Battery | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const battery = (batteryRef.current ??= posterBattery());
    const image = context.createImageData(SCREEN_WIDTH, SCREEN_HEIGHT);
    const readColors = (): [Rgb, Rgb] => {
      if (!probe) return [FALLBACK_BACKGROUND, FALLBACK_ACCENT];
      const style = getComputedStyle(canvas);
      return [
        cssRgb(probe, style.backgroundColor, FALLBACK_BACKGROUND),
        cssRgb(probe, style.color, FALLBACK_ACCENT),
      ];
    };
    let [background, accent] = readColors();
    const paint = (treble: number) => {
      const palette = screenPalette(background, accent, screenHue(battery.time, treble));
      ditherBattery(battery, palette, image.data);
      context.putImageData(image, 0, 0);
    };

    if (!active || !analyser || reducedMotion) {
      paint(0);
      const themes = new MutationObserver(() => {
        [background, accent] = readColors();
        paint(0);
      });
      themes.observe(document.documentElement, {
        attributes: true, attributeFilter: ["class", "style", "data-theme"],
      });
      return () => themes.disconnect();
    }

    const wave = new Float32Array(analyser.fftSize);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    let visible = true;
    let last = performance.now();
    let sinceColors = 0;
    let frame = 0;
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    onScreen.observe(canvas);
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible) return;
      analyser.getFloatTimeDomainData(wave);
      analyser.getByteFrequencyData(bins);
      const levels = bandLevels(bins, analyser.context.sampleRate, analyser.fftSize);
      stepBattery(battery, wave, levels, dt);
      sinceColors += dt;
      if (sinceColors > COLOR_REFRESH_SECONDS) {
        sinceColors = 0;
        [background, accent] = readColors();
      }
      paint(levels.treble);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      onScreen.disconnect();
    };
  }, [active, analyser, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={SCREEN_WIDTH}
      height={SCREEN_HEIGHT}
      aria-hidden="true"
      className={cn("absolute inset-0 size-full object-cover [image-rendering:pixelated]", className)}
    />
  );
}
