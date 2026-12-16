"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown, WrapText } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Canvas } from "./canvas";
import { CanvasStatus } from "./canvas-status";
import { CodeEditor } from "./code-editor";
import { FittedCanvas } from "./fitted-canvas";
import { ModeToggle } from "./mode-toggle";
import { CustomizeSheet, DesktopPanel } from "./panel/panel";
import { ScreenshotSource } from "./screenshot-preview";
import { TopExport } from "./top-export";
import type { HighlightSnapshot } from "@/lib/snippet-generator/editor-source";

export type SnippetGeneratorVariant = "page" | "panel";

interface SnippetGeneratorClientProps {
  variant?: SnippetGeneratorVariant;
}

export function SnippetGeneratorClient({
  variant = "page",
}: SnippetGeneratorClientProps) {
  const compact = variant === "panel";
  const canvasRef = useRef<HTMLDivElement>(null);
  const editorId = useId();
  const helpId = useId();
  const languageId = useId();
  const previewId = useId();
  const [wrap, setWrap] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [codeFits, setCodeFits] = useState(true);
  const [snapshot, setSnapshot] = useState<HighlightSnapshot | null>(null);
  const updateToolUsage = useToolSettings((s) => s.updateToolUsage);
  const { code, mode, language, theme, font, screenshotDataUrl } = useSnippetGenerator();
  const { setCode, setLanguage, setScreenshot } = useSnippetGenerator.getState();

  useEffect(() => {
    updateToolUsage("/tools/snippet-generator");
  }, [updateToolUsage]);

  useEffect(() => {
    if (mode !== "code") return;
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
  }, [code, language, theme, mode]);

  const getCanvasNode = useCallback(() => canvasRef.current, []);
  const getExportSize = useCallback(
    () => compact ? selectedExportSize(useSnippetGenerator.getState().aspect, 1) : undefined,
    [compact],
  );
  const result = currentHighlight({ code, language, theme }, snapshot);
  const palette = snapshot?.result ?? null;
  const customization = { getCanvasNode, getExportSize };
  const fitNotice = (
    <p
      role="status"
      className={cn(
        "text-xs [&:not(:empty)]:mt-2",
        compact ? "text-term-muted" : "text-muted-foreground",
      )}
    >
      {mode === "code" && !codeFits ? `Code won’t fit legibly. ${SNIPPET_FIT_MESSAGE}` : null}
    </p>
  );
  const exportAction = (
    <TopExport getNode={getCanvasNode} getExportSize={getExportSize} compact={compact} />
  );
  const wrapAction = (
    <Button
      type="button"
      variant={wrap ? "secondary" : "outline"}
      size="sm"
      aria-pressed={wrap}
      aria-controls={editorId}
      onClick={() => setWrap((value) => !value)}
      className={cn("gap-1.5 px-2 text-xs", compact && "font-mono")}
    >
      <WrapText className="size-3.5" aria-hidden />
      Wrap lines
    </Button>
  );
  const languageControl = (
    <div className="flex flex-wrap items-center gap-2">
      <Label htmlFor={languageId} className="text-xs">Language</Label>
      <select
        id={languageId}
        value={language}
        onChange={(event) => setLanguage(event.currentTarget.value)}
        className={cn(
          "min-h-touch rounded-md border border-input bg-background px-2 text-sm",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          compact && "font-mono text-xs",
        )}
      >
        {LANGUAGES.map((item) => (
          <option key={item.id} value={item.id}>{item.name}</option>
        ))}
      </select>
    </div>
  );
  const source = mode === "code" ? (
    <section aria-label="Code source" className="min-w-0">
      <div className={cn(
        "mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1",
        compact && "font-mono",
      )}>
        <Label htmlFor={editorId} className={compact ? "text-xs" : "text-sm font-semibold"}>
          Code editor
        </Label>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {languageControl}
          {wrapAction}
        </div>
      </div>
      <CodeEditor
        id={editorId}
        descriptionId={helpId}
        code={code}
        result={result}
        palette={palette}
        font={font}
        wrap={wrap}
        compact={compact}
        onChange={setCode}
      />
      <p id={helpId} className={cn("mt-2 text-xs text-muted-foreground", compact && "font-mono")}>
        {compact
          ? "Paste or type · Wrap affects editor only"
          : "Paste or type your code. Wrapping the editor won’t change your image."}
      </p>
    </section>
  ) : (
    <section aria-label="Screenshot source">
      <ScreenshotSource dataUrl={screenshotDataUrl} onChange={setScreenshot} />
    </section>
  );

  if (compact) {
    const previewVisible = mode === "screenshot" || showPreview;
    return (
      <div className="relative min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <ModeToggle compact />
          <div className="flex flex-wrap items-center gap-2">
            <CustomizeSheet {...customization} compact />
            {exportAction}
          </div>
        </div>
        {source}
        {mode === "code" && (
          <Button
            type="button"
            variant="ghost"
            aria-expanded={showPreview}
            aria-controls={previewId}
            onClick={() => setShowPreview((visible) => !visible)}
            className={cn(
              "mt-2 flex w-full justify-start gap-2 rounded-none border-t px-0 font-mono text-xs",
              "border-term-surface2 text-term-fg hover:bg-transparent hover:text-term-accent",
            )}
          >
            <ChevronDown
              className={cn("size-3.5", !showPreview && "-rotate-90")}
              aria-hidden
            />
            Image preview
          </Button>
        )}
        <section
          id={previewId}
          aria-label="Image preview"
          aria-hidden={!previewVisible}
          className={previewVisible
            ? "mt-2"
            : "pointer-events-none absolute inset-x-0 top-0 h-0 overflow-hidden opacity-0"}
        >
          <FittedCanvas
            captureRef={canvasRef}
            result={result}
            palette={palette}
            onCodeFit={setCodeFits}
          />
          {previewVisible && <CanvasStatus compact />}
        </section>
        {fitNotice}
      </div>
    );
  }

  return (
    <div className="container max-w-[1400px] pb-12 pt-24">
      <header className="mb-6 border-b pb-5">
        <h1 className="text-fluid-xl font-semibold">Code Snippet Generator</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Make shareable code or screenshot images. All processing happens locally in your browser.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <ModeToggle />
          <CustomizeSheet {...customization} className="px-2.5 lg:hidden" />
        </div>
      </header>
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-0">
        <div className="min-w-0 flex-1">
          <div className="lg:pr-6">{source}</div>
          <section aria-labelledby={previewId} className="mt-6">
            <header className="mb-2 flex flex-wrap items-center justify-between gap-2 lg:pr-6">
              <h2 id={previewId} className="text-sm font-semibold">Image preview</h2>
              {exportAction}
            </header>
            <Canvas ref={canvasRef} result={result} palette={palette} onCodeFit={setCodeFits} />
            {fitNotice}
            <CanvasStatus />
          </section>
        </div>
        <DesktopPanel {...customization} />
      </div>
    </div>
  );
}
