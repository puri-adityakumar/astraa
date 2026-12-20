"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fitCodeCanvas } from "@/lib/snippet-generator/code-composition";
import { BackgroundLayer } from "./background-layer";
import { Frame } from "./frame";
import { CodePreview } from "./code-preview";
import { ScreenshotPreview } from "./screenshot-preview";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import type { CodeEditing } from "./code-editor";
import type { HighlightResult } from "@/lib/snippet-generator/types";

type Props = {
  canonical?: boolean;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  onCodeFit: (fits: boolean) => void;
  editing?: CodeEditing;
};

export const Canvas = forwardRef<HTMLDivElement, Props>(
  ({ canonical, result, palette, onCodeFit, editing }, ref) => {
    const s = useSnippetGenerator();
    const { aspect, mode, padding, font: { size } } = s;
    const canvas = useRef<HTMLDivElement>(null);
    const composition = useRef<HTMLDivElement>(null);
    const [fits, setFits] = useState(true);
    useImperativeHandle(ref, () => canvas.current!, []);

    useLayoutEffect(() => {
      const node = canvas.current;
      const frame = composition.current;
      if (mode !== "code" || !node || !frame) return;
      const fit = () => {
        const fitsNow = fitCodeCanvas(node, frame, aspect, padding, size);
        if (fitsNow) node.scrollTo(0, 0);
        setFits(fitsNow);
        onCodeFit(fitsNow);
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(node);
      observer.observe(frame);
      return () => observer.disconnect();
    }, [aspect, mode, onCodeFit, padding, size, editing?.wrap]);

    return (
      <div
        ref={canvas}
        data-snippet-canvas=""
        data-snippet-finish={s.frameFinish}
        className={cn(
          "relative mx-auto w-full forced-color-adjust-none",
          mode === "code" && !fits ? "overflow-auto" : "overflow-hidden",
          !canonical && "max-w-[1200px]",
        )}
        style={canonical
          ? { width: aspect.w, height: aspect.h }
          : { aspectRatio: `${aspect.w} / ${aspect.h}` }}
      >
        <BackgroundLayer bg={s.background} />
        <div
          className={cn(
            "absolute flex",
            mode === "code" && !fits ? "inset-0 items-start" : "inset-0 items-center justify-center",
          )}
          style={mode === "screenshot" ? { padding } : undefined}
        >
          {mode === "code" ? (
            <div
              ref={composition}
              data-snippet-composition=""
              className="w-max flex-none p-[var(--snippet-padding)] transition-none"
            >
              <Frame
                chrome={s.windowChrome}
                filename={s.filename}
                dropShadow={s.dropShadow}
                finish={s.frameFinish}
                naturalWidth
              >
                <CodePreview
                  code={s.code}
                  result={result}
                  palette={palette}
                  fontFamily={s.font.family}
                  fontSize={size}
                  lineNumbers={s.lineNumbers}
                  editing={editing}
                />
              </Frame>
            </div>
          ) : (
            <Frame chrome={s.windowChrome} filename={s.filename} dropShadow={s.dropShadow}
              finish={s.frameFinish}>
              <ScreenshotPreview dataUrl={s.screenshotDataUrl} padding={padding} />
            </Frame>
          )}
        </div>
      </div>
    );
  },
);
Canvas.displayName = "Canvas";
