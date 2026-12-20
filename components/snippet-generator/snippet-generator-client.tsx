"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { WrapText } from "lucide-react";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/error-handler";
import { selectedExportSize } from "@/lib/snippet-generator/capture";
import { currentStylePreset, LANGUAGES } from "@/lib/snippet-generator/defaults";
import { currentHighlight } from "@/lib/snippet-generator/editor-source";
import { highlight } from "@/lib/snippet-generator/highlight";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CanvasStatus } from "./canvas-status";
import { CodeEditor } from "./code-editor";
import { FittedCanvas } from "./fitted-canvas";
import { ModeToggle } from "./mode-toggle";
import { AdjustControl, StylesControl } from "./panel/panel";
import { ScreenshotSource } from "./screenshot-preview";
import { TopExport } from "./top-export";
import type { HighlightSnapshot } from "@/lib/snippet-generator/editor-source";

export type SnippetGeneratorVariant = "page" | "panel";

export function SnippetGeneratorClient({
  variant = "page",
}: { variant?: SnippetGeneratorVariant }) {
  const compact = variant === "panel";
  const canvasRef = useRef<HTMLDivElement>(null);
  const layoutWidth = useRef(0);
  const editorId = useId();
  const helpId = useId();
  const languageId = useId();
  const expandedId = useId();
  const expandedHelpId = useId();
  const [wrap, setWrap] = useState(false);
  const [codeFits, setCodeFits] = useState(true);
  const [snapshot, setSnapshot] = useState<HighlightSnapshot | null>(null);
  const [failedRequest, setFailedRequest] = useState<string | null>(null);
  const updateToolUsage = useToolSettings((s) => s.updateToolUsage);
  const { code, mode, language, theme, screenshotDataUrl, aspect } = useSnippetGenerator();
  const styleName = useSnippetGenerator((s) => currentStylePreset(s)?.name ?? "Custom");
  const { setLanguage, setScreenshot } = useSnippetGenerator.getState();
  const isCode = mode === "code";
  const highlightRequest = `${language}:${theme}:${code}`;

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
        if (!cancelled) {
          setFailedRequest(highlightRequest);
          logError(error, { context: "snippet-generator/highlight" });
        }
      });
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, language, theme, isCode, highlightRequest]);

  const getCanvasNode = useCallback(() => canvasRef.current, []);
  const getLayoutWidth = useCallback(() => layoutWidth.current, []);
  const getExportSize = useCallback(
    () => compact ? selectedExportSize(useSnippetGenerator.getState().aspect, 1) : undefined,
    [compact],
  );
  const result = currentHighlight({ code, language, theme }, snapshot);
  const palette = snapshot?.result ?? null;
  const showExpandedEditor = isCode && (!codeFits || aspect.h > aspect.w);

  const body = (
    <>
      <div className={cn(
        "relative flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b px-2 py-2",
        "max-[359px]:px-1",
        "[@media(min-width:700px)_and_(orientation:landscape)_and_(max-height:480px)]:gap-x-1",
        compact ? "border-term-surface2 bg-term-surface/30 font-mono" : "bg-muted/25 sm:px-3",
      )}>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <ModeToggle compact={compact} />
          {isCode && <StylesControl compact={compact} />}
          <AdjustControl compact={compact} isCode={isCode} />
        </div>
        <div className={cn(
          "ml-auto flex min-w-0 flex-1 basis-full items-center justify-between gap-1",
          "min-[720px]:basis-auto",
          "[@media(min-width:700px)_and_(orientation:landscape)_and_(max-height:480px)]:basis-auto",
          !isCode && "flex-wrap",
        )}>
          {isCode ? (
            <div className="flex min-w-0 items-center gap-1">
              <Label htmlFor={languageId} className="sr-only">Language</Label>
              <select
                id={languageId}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={cn(
                  "min-h-touch min-w-0 rounded-md border px-2 text-sm",
                  "max-[359px]:max-w-[5.625rem] max-[359px]:px-1 max-[359px]:text-xs",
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
          ) : <ScreenshotSource dataUrl={screenshotDataUrl} onChange={setScreenshot} />}
          <TopExport getNode={getCanvasNode} getExportSize={getExportSize} compact={compact}
            getLayoutWidth={getLayoutWidth}
            preparing={isCode && result === null && failedRequest !== highlightRequest} />
        </div>
      </div>
      <div className={cn(
        "space-y-1.5 px-2 pb-2 pt-1.5",
        "[@media(orientation:landscape)_and_(max-height:480px)]:pt-0.5",
        compact ? "font-mono" : "sm:px-4",
      )}>
        {isCode && (
          <div className="relative flex items-center justify-between gap-2">
            <p id={helpId} className={cn(
              "text-xs", compact ? "text-term-muted" : "text-muted-foreground",
              "[@media(orientation:landscape)_and_(max-height:480px)]:sr-only",
            )}>
              Click or tap inside the image to edit.
            </p>
            {showExpandedEditor && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className={cn(
                    "ml-auto min-h-touch w-[5.5rem] shrink-0 !text-xs",
                    "[@media(min-width:400px)_and_(max-height:499px)]:absolute",
                    "[@media(min-width:400px)_and_(max-height:499px)]:right-1",
                    "[@media(min-width:400px)_and_(max-height:499px)]:top-2",
                    "[@media(min-width:400px)_and_(max-height:499px)]:z-10",
                  )}>
                    Edit code
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogTitle>Edit snippet code</DialogTitle>
                  <DialogDescription>
                    <span id={expandedHelpId}>
                      Changes update the image. Close to return to the full frame.
                    </span>
                  </DialogDescription>
                  <CodeEditor id={expandedId} descriptionId={expandedHelpId} wrap={wrap} expanded />
                </DialogContent>
              </Dialog>
            )}
          </div>
        )}
        <FittedCanvas
          compact={compact}
          captureRef={canvasRef}
          layoutWidthRef={layoutWidth}
          result={result}
          palette={palette}
          onCodeFit={setCodeFits}
          editing={isCode ? { id: editorId, descriptionId: helpId, wrap } : undefined}
          reserveEditor={showExpandedEditor}
        />
        <div className={cn("flex flex-wrap items-baseline justify-between gap-x-2 text-xs",
          compact ? "text-term-muted" : "text-muted-foreground")}>
          <details>
            <summary className="min-h-touch cursor-pointer rounded py-3">Image details</summary>
            <CanvasStatus compact={compact} />
          </details>
          {isCode && <span className="min-[640px]:hidden">Style: {styleName}</span>}
        </div>
      </div>
    </>
  );

  if (compact) {
    return <div data-snippet-workspace
      className="min-w-0 rounded-lg border border-term-surface2 [overflow-anchor:none]">
      {body}
    </div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-3 pb-8 pt-[4.75rem] sm:space-y-4 lg:pt-20
      [@media(orientation:landscape)_and_(max-height:480px)]:space-y-1
      [@media(orientation:landscape)_and_(max-height:480px)]:pt-12">
      <ToolWorkspaceHeading title="Code Snippet Generator">
        Edit and export a PNG.
      </ToolWorkspaceHeading>
      <Card data-snippet-workspace className="min-w-0 [overflow-anchor:none]">{body}</Card>
    </div>
  );
}
