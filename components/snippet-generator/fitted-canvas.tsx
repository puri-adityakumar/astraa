// components/snippet-generator/fitted-canvas.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Canvas } from "./canvas";
import { fittedDisplaySize } from "@/lib/snippet-generator/capture";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import type { HighlightResult } from "@/lib/snippet-generator/types";

const DISPLAY_MAX_HEIGHT = 560;

type Props = {
  captureRef: RefObject<HTMLDivElement | null>;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  onCodeFit: (fits: boolean) => void;
};

/**
 * Terminal panel composition: the snippet is laid out at its canonical
 * selected size (aspect.w × aspect.h) and the finished composition is scaled
 * to fit the host column. The scaled wrapper only affects the display —
 * exports target the composition's own size, never this transformed bounds.
 */
export function FittedCanvas({ captureRef, result, palette, onCodeFit }: Props) {
  const aspect = useSnippetGenerator((s) => s.aspect);
  const hostRef = useRef<HTMLDivElement>(null);
  const [hostWidth, setHostWidth] = useState(0);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const measure = () => setHostWidth(el.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fit = fittedDisplaySize(hostWidth, DISPLAY_MAX_HEIGHT, aspect);

  return (
    <div ref={hostRef} className="relative w-full" style={{ height: fit.height }}>
      <div
        style={{
          width: fit.width,
          height: fit.height,
          margin: "0 auto",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: aspect.w,
            height: aspect.h,
            transform: `scale(${fit.scale})`,
            transformOrigin: "top left",
          }}
        >
          <Canvas
            ref={captureRef}
            canonical
            result={result}
            palette={palette}
            onCodeFit={onCodeFit}
          />
        </div>
      </div>
    </div>
  );
}
