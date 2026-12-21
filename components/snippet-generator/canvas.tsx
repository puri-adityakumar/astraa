"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { fitCodeCanvas } from "@/lib/snippet-generator/code-composition";
import { BackgroundLayer } from "./background-layer";
import { Frame } from "./frame";
import { CodePreview } from "./code-preview";
import { ScreenshotPreview } from "./screenshot-preview";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import type { CodeEditing } from "./code-editor";
import type { HighlightResult } from "@/lib/snippet-generator/types";
import type { ExportSize } from "@/lib/snippet-generator/capture";

type Props = {
  layout: ExportSize;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  onCodeFit: (fits: boolean) => void;
  editing?: CodeEditing | undefined;
};

export const Canvas = forwardRef<HTMLDivElement, Props>(
  ({ layout, result, palette, onCodeFit, editing }, ref) => {
    const s = useSnippetGenerator();
    const { aspect, mode, padding, font: { size } } = s;
    const canvas = useRef<HTMLDivElement>(null);
    const composition = useRef<HTMLDivElement>(null);
    const screenshotFrame = useRef<HTMLDivElement>(null);
    const screenshotInset = Math.min(padding, layout.width / 6, layout.height / 6);
    useImperativeHandle(ref, () => canvas.current!, []);

    useLayoutEffect(() => {
      const node = canvas.current;
      const frame = composition.current;
      if (mode !== "code" || !node || !frame) return;
      const fit = () => {
        onCodeFit(fitCodeCanvas(node, frame, aspect, padding, size, true));
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(node);
      observer.observe(frame);
      return () => observer.disconnect();
    }, [aspect, mode, onCodeFit, padding, size, editing?.wrap]);

    useLayoutEffect(() => {
      const frame = screenshotFrame.current;
      if (mode !== "screenshot" || !frame) return;
      const fit = () => {
        const { width, height } = getComputedStyle(frame);
        const scale = Math.min(
          1,
          (layout.width - 2 * screenshotInset) / parseFloat(width),
          (layout.height - 2 * screenshotInset) / parseFloat(height),
        );
        frame.style.transform = scale < 1 ? `scale(${scale})` : "";
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(frame);
      return () => observer.disconnect();
    }, [layout.width, layout.height, mode, screenshotInset]);

    return (
      <div
        ref={canvas}
        data-snippet-canvas=""
        data-snippet-finish={s.frameFinish}
        className="relative mx-auto overflow-hidden forced-color-adjust-none"
        style={{ width: layout.width, height: layout.height }}
      >
        <BackgroundLayer bg={s.background} />
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={mode === "screenshot" ? { padding: screenshotInset } : undefined}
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
              finish={s.frameFinish} frameRef={screenshotFrame}>
              <ScreenshotPreview dataUrl={s.screenshotDataUrl} padding={padding} />
            </Frame>
          )}
        </div>
      </div>
    );
  },
);
Canvas.displayName = "Canvas";
