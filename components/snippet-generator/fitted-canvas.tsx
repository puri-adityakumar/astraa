"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { cn } from "@/lib/utils";
import { fittedDisplaySize } from "@/lib/snippet-generator/capture";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { Canvas } from "./canvas";
import type { CodeEditing } from "./code-editor";
import type { HighlightResult } from "@/lib/snippet-generator/types";

type Props = {
  compact: boolean;
  captureRef: RefObject<HTMLDivElement | null>;
  layoutWidthRef: RefObject<number>;
  result: HighlightResult | null;
  palette: HighlightResult | null;
  onCodeFit: (fits: boolean) => void;
  editing?: CodeEditing | undefined;
  reserveEditor: boolean;
};

export function FittedCanvas({
  compact, captureRef, layoutWidthRef, result, palette, onCodeFit, editing, reserveEditor,
}: Props) {
  const aspect = useSnippetGenerator((s) => s.aspect);
  const host = useRef<HTMLDivElement>(null);
  const reference = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 0, height: 0, sideEditor: false });
  const isCode = Boolean(editing);
  const ratio = aspect.w / aspect.h;
  const legacyWidth = !compact && isCode && ratio >= 1.3
    ? `min(100%, max(36rem, calc((100svh - 19rem) * ${ratio})))` : undefined;

  useLayoutEffect(() => {
    const node = host.current;
    const widthReference = reference.current;
    if (!node || !widthReference) return;
    const workspace = node.closest("[data-snippet-workspace]");
    const panel = compact ? node.closest("[data-term-panel]") : null;
    const panelSlot = panel?.parentElement;
    const transcript = panel?.closest("main");
    const visual = window.visualViewport;
    const measure = () => {
      const width = widthReference.getBoundingClientRect().width - 2;
      const top = node.getBoundingClientRect().top;
      const viewportBottom = visual ? visual.offsetTop + visual.height : window.innerHeight;
      const transcriptBox = transcript?.getBoundingClientRect();
      const panelBox = panel?.getBoundingClientRect();
      if (transcript && panelSlot) {
        panelSlot.style.setProperty("--snippet-transcript-height", `${transcript.clientHeight}px`);
      }
      const bottom = transcriptBox ? Math.min(viewportBottom, transcriptBox.bottom) : viewportBottom;
      const layoutTop = transcriptBox && panelBox
        ? transcriptBox.top + top - panelBox.top
        : top + window.scrollY;
      const reserve = window.innerHeight <= 499 ? 12 : 62;
      const height = Math.max(1, Math.floor(bottom - layoutTop - reserve));
      const sideEditor = window.innerWidth >= 400 && window.innerHeight <= 499;
      layoutWidthRef.current = width;
      setArea((current) =>
        current.width === width && current.height === height && current.sideEditor === sideEditor
          ? current : { width, height, sideEditor });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(widthReference);
    if (workspace) observer.observe(workspace);
    if (transcript) observer.observe(transcript);
    window.addEventListener("resize", measure);
    visual?.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      panelSlot?.style.removeProperty("--snippet-transcript-height");
      window.removeEventListener("resize", measure);
      visual?.removeEventListener("resize", measure);
    };
  }, [compact, layoutWidthRef]);

  const logicalWidth = compact && !isCode ? aspect.w : area.width;
  const logicalHeight = compact && !isCode ? aspect.h : logicalWidth / ratio;
  const displayWidth = reserveEditor && area.sideEditor
    ? Math.max(0, area.width - 186) : area.width;
  const fit = fittedDisplaySize(displayWidth, area.height, { w: logicalWidth, h: logicalHeight });
  const layout = isCode
    ? { width: fit.width, height: fit.height }
    : { width: logicalWidth, height: logicalHeight };

  return (
    <div ref={host} className="relative w-full [overflow-anchor:none]" data-snippet-stage>
      <div
        ref={reference}
        aria-hidden
        style={{ maxWidth: legacyWidth }}
        className={cn(
          "pointer-events-none invisible absolute inset-x-0 h-0 w-full border-x",
          legacyWidth &&
            "[@media(orientation:landscape)_and_(max-height:480px)]:!max-w-[min(100%,19rem)]",
        )}
      />
      <div
        className={cn(
          "mx-auto rounded-md border focus-within:ring-2 focus-within:ring-ring",
          compact && "border-term-surface2 focus-within:ring-term-accent",
        )}
        style={{ width: fit.width + 2, height: fit.height + 2 }}
      >
        {fit.scale > 0 && (
          <div className="overflow-hidden rounded-[inherit]" style={{ height: fit.height }}>
            <div style={!isCode && fit.scale < 1
              ? { width: logicalWidth, transform: `scale(${fit.scale})`, transformOrigin: "top left" }
              : undefined}>
              <Canvas
                ref={captureRef}
                layout={layout}
                result={result}
                palette={palette}
                onCodeFit={onCodeFit}
                editing={editing}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
