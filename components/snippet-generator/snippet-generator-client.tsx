"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { WrapText } from "lucide-react";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/error-handler";
import { selectedExportSize } from "@/lib/snippet-generator/capture";
import { SNIPPET_FIT_MESSAGE } from "@/lib/snippet-generator/code-composition";
import { LANGUAGES } from "@/lib/snippet-generator/defaults";
import { currentHighlight } from "@/lib/snippet-generator/editor-source";
import { highlight } from "@/lib/snippet-generator/highlight";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Canvas } from "./canvas";
import { CanvasStatus } from "./canvas-status";
import { FittedCanvas } from "./fitted-canvas";
import { ModeToggle } from "./mode-toggle";
import { CustomizeSheet, DesktopPanel } from "./panel/panel";
import { ScreenshotSource } from "./screenshot-preview";
import { TopExport } from "./top-export";
import type { HighlightSnapshot } from "@/lib/snippet-generator/editor-source";

export type SnippetGeneratorVariant = "page" | "panel";

export function SnippetGeneratorClient({
  variant = "page",
}: { variant?: SnippetGeneratorVariant }) {
  const compact = variant === "panel";
  const canvasRef = useRef<HTMLDivElement>(null);
  const editorId = useId();
  const helpId = useId();
  const languageId = useId();
  const [wrap, setWrap] = useState(false);
  const [codeFits, setCodeFits] = useState(true);
  const [snapshot, setSnapshot] = useState<HighlightSnapshot | null>(null);
  const updateToolUsage = useToolSettings((s) => s.updateToolUsage);
  const { code, mode, language, theme, screenshotDataUrl, aspect } = useSnippetGenerator();
  const { setLanguage, setScreenshot } = useSnippetGenerator.getState();
  const isCode = mode === "code";

  useEffect(() => {
    updateToolUsage("/tools/snippet-generator");
  }, [updateToolUsage]);

  useEffect(() => {
    if (!isCode) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void highlight(code, language, theme).then((result) => {
        if (!cancelled) setSnapshot({ code, language, theme, result });
      }).catch((error: unknown) => {
        if (!cancelled) logError(error, { context: "snippet-generator/highlight" });
      });
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, language, theme, isCode]);

  const getCanvasNode = useCallback(() => canvasRef.current, []);
  const getExportSize = useCallback(
    () => compact ? selectedExportSize(useSnippetGenerator.getState().aspect, 1) : undefined,
    [compact],
  );
  const result = currentHighlight({ code, language, theme }, snapshot);
  const palette = snapshot?.result ?? null;
  const customization = { getCanvasNode, getExportSize };
  const aspectRatio = aspect.w / aspect.h;
  const stageWidth = !compact && isCode && aspectRatio >= 1.3
    ? `min(100%, max(36rem, calc((100svh - 20.5rem) * ${aspectRatio})))`
    : undefined;

  const body = (
    <>
      <div className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1.5",
        compact ? "border-b border-term-surface2 pb-2 font-mono" : "border-b px-2 py-2 sm:px-4",
      )}>
        <ModeToggle compact={compact} />
        <CustomizeSheet
          {...customization}
          compact={compact}
          className={compact ? "ml-auto" : "order-1 ml-auto px-2 md:ml-0 xl:hidden"}
        />
        <div className={cn(
          "order-2 flex basis-full flex-wrap items-center justify-between gap-1.5",
          !compact && "md:basis-auto md:flex-1 "
            + "[@media(min-width:720px)_and_(max-height:480px)]:flex-1 "
            + "[@media(min-width:720px)_and_(max-height:480px)]:basis-auto",
        )}>
          {isCode ? (
            <div className="flex flex-wrap items-center gap-1">
              <Label htmlFor={languageId} className="sr-only">Language</Label>
              <select
                id={languageId}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={cn(
                  "min-h-touch rounded-md border px-2 text-sm",
                  compact ? "border-term-surface2 bg-term-bg text-term-fg" : "bg-background",
                )}
              >
                {LANGUAGES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
              <Tooltip delayDuration={200}>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant={wrap ? "secondary" : "outline"}
                    aria-label="Wrap long lines"
                    aria-pressed={wrap}
                    aria-controls={editorId}
                    onClick={() => setWrap((value) => !value)}
                    className="min-h-touch min-w-touch"
                  >
                    <WrapText aria-hidden />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Wrap long lines</TooltipContent>
              </Tooltip>
            </div>
          ) : <span aria-hidden />}
          <TopExport getNode={getCanvasNode} getExportSize={getExportSize} compact={compact} />
        </div>
      </div>
      <div className={cn("space-y-1.5", compact ? "pt-2 font-mono" : "px-2 pb-2 pt-1.5 sm:px-4")}>
        {isCode ? (
          <p id={helpId} className={cn(
            "text-xs", compact ? "text-term-muted" : "text-muted-foreground",
          )}>
            Edit directly in the image.
          </p>
        ) : <ScreenshotSource dataUrl={screenshotDataUrl} onChange={setScreenshot} />}
        <div
          style={{ maxWidth: stageWidth }}
          className={cn(
            "mx-auto overflow-hidden rounded-md border focus-within:ring-2 focus-within:ring-ring",
            compact && "border-term-surface2 focus-within:ring-term-accent",
            stageWidth && "[@media(orientation:landscape)_and_(max-height:480px)]:!max-w-[min(100%,30rem)]",
          )}
        >
          {compact && !isCode ? (
            <FittedCanvas
              captureRef={canvasRef}
              result={result}
              palette={palette}
              onCodeFit={setCodeFits}
            />
          ) : (
            <Canvas
              ref={canvasRef}
              result={result}
              palette={palette}
              onCodeFit={setCodeFits}
              {...(isCode ? { editing: { id: editorId, descriptionId: helpId, wrap } } : {})}
            />
          )}
        </div>
        <p
          role="status"
          className={cn("text-xs empty:sr-only", compact ? "text-term-muted" : "text-muted-foreground")}
        >
          {isCode && !codeFits ? `Code won’t fit legibly. Scroll to edit. ${SNIPPET_FIT_MESSAGE}` : null}
        </p>
        <details className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}>
          <summary className="min-h-touch cursor-pointer rounded py-3">Image details</summary>
          <CanvasStatus compact={compact} />
        </details>
      </div>
    </>
  );

  if (compact) return <div className="min-w-0">{body}</div>;

  return (
    <div className="mx-auto max-w-[1300px] space-y-4 pb-8 pt-[4.75rem] sm:space-y-5 lg:pt-20
      [@media(orientation:landscape)_and_(max-height:480px)]:space-y-2
      [@media(orientation:landscape)_and_(max-height:480px)]:pt-12">
      <ToolWorkspaceHeading title="Code Snippet Generator">
        Edit code and export PNGs.
      </ToolWorkspaceHeading>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="min-w-0">{body}</Card>
        <DesktopPanel {...customization} />
      </div>
    </div>
  );
}
