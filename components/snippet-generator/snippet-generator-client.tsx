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
  const { code, mode, language, theme, screenshotDataUrl } = useSnippetGenerator();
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

  const body = (
    <>
      <div className={cn(
        "flex flex-wrap items-center justify-between gap-2",
        compact ? "border-b border-term-surface2 pb-2 font-mono" : "border-b p-3 sm:px-4",
      )}>
        <ModeToggle compact={compact} />
        <CustomizeSheet
          {...customization}
          compact={compact}
          {...(compact ? {} : { className: "px-3 xl:hidden" })}
        />
      </div>
      <div className={cn("space-y-2", compact ? "pt-2 font-mono" : "p-3 sm:p-4")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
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
          ) : <span className="text-sm font-semibold">Screenshot</span>}
          <TopExport getNode={getCanvasNode} getExportSize={getExportSize} compact={compact} />
        </div>
        {isCode ? (
          <p id={helpId} className={cn("text-xs", compact ? "text-term-muted" : "text-muted-foreground")}>
            Edit directly in the image.
          </p>
        ) : <ScreenshotSource dataUrl={screenshotDataUrl} onChange={setScreenshot} />}
        <div className={cn(
          "overflow-hidden rounded-md border focus-within:ring-2 focus-within:ring-ring",
          compact && "border-term-surface2 focus-within:ring-term-accent",
        )}>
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
    <div className="mx-auto max-w-[1300px] space-y-6 pb-8 pt-[4.75rem] sm:space-y-8 lg:pt-20">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Code Snippet Generator
        </h1>
        <p className="text-base text-muted-foreground">Create a PNG from code or a screenshot.</p>
      </header>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="min-w-0">{body}</Card>
        <DesktopPanel {...customization} />
      </div>
    </div>
  );
}
