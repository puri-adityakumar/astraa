"use client";

import { useEffect, useRef } from "react";

import {
  DARK_DITHER_PALETTE,
  LIGHT_DITHER_PALETTE,
  renderBayerDither,
} from "@/lib/web/dither";
import { cn } from "@/lib/utils";

const CELL_SIZE_PX = 2;
const RESIZE_DEBOUNCE_MS = 120;

export function WebDitherBackground(): React.JSX.Element {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    // Render offscreen into a PNG background-image instead of mounting a live
    // <canvas> at a negative z-index, which Safari/WebKit can composite over
    // un-transformed flow cards when body uses overflow-x: clip.
    const offscreen = document.createElement("canvas");
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    let currentUrl: string | undefined;
    let lastDraw: { width: number; height: number; isDark: boolean } | undefined;
    let stopped = false;

    const draw = (): void => {
      const width = Math.max(1, Math.ceil(window.innerWidth / CELL_SIZE_PX));
      const height = Math.max(1, Math.ceil(window.innerHeight / CELL_SIZE_PX));
      const isDark = document.documentElement.classList.contains("dark");
      if (lastDraw?.width === width && lastDraw.height === height && lastDraw.isDark === isDark) {
        return;
      }
      const drawState = { width, height, isDark };
      lastDraw = drawState;
      offscreen.width = width;
      offscreen.height = height;

      const imageData = ctx.createImageData(width, height);
      renderBayerDither(
        imageData.data,
        width,
        height,
        isDark ? DARK_DITHER_PALETTE : LIGHT_DITHER_PALETTE,
      );
      ctx.putImageData(imageData, 0, 0);
      offscreen.toBlob((blob) => {
        if (stopped || lastDraw !== drawState) return;
        const previousUrl = currentUrl;
        currentUrl = blob ? URL.createObjectURL(blob) : undefined;
        const image = currentUrl ?? offscreen.toDataURL("image/png");
        layer.style.backgroundImage = `url("${image}")`;
        if (previousUrl) URL.revokeObjectURL(previousUrl);
      });
    };

    draw();

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = (): void => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(draw, RESIZE_DEBOUNCE_MS);
    };

    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      stopped = true;
      layer.style.removeProperty("background-image");
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      if (resizeTimer) clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 z-0 bg-no-repeat",
        "[background-size:100%_100%] [image-rendering:pixelated]",
      )}
    />
  );
}
