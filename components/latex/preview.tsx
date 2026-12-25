import { ChevronLeft, ChevronRight, FileText, Minus, Plus, Scaling } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PDF_VIEWER, PDF_WORKER } from "@/lib/latex/offline";
import { Button } from "@/components/ui/button";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFWorker, RenderTask } from "pdfjs-dist";
import type { Compiled } from "./use-compiler";

type Props = {
  pdf: Compiled | undefined;
  onDisplay: (pdf: Compiled) => void;
  empty: string;
};

export function Preview({ pdf, onDisplay, empty }: Props): React.JSX.Element {
  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const worker = useRef<PDFWorker | null>(null);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState<{ doc: PDFDocumentProxy; pdf: Compiled }>();
  const pages = loaded?.doc.numPages ?? 1;
  const current = Math.min(page, pages);
  const inactive = error || !loaded || loaded.pdf !== pdf;

  useEffect(() => () => {
    worker.current?.destroy();
    worker.current = null;
  }, []);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf) return;
    let task: PDFDocumentLoadingTask | undefined;
    let active = true;
    async function load(result: Compiled) {
      try {
        const viewer: typeof import("pdfjs-dist") =
          await import(/* webpackIgnore: true */ PDF_VIEWER);
        if (!active) return;
        viewer.GlobalWorkerOptions.workerSrc = PDF_WORKER;
        worker.current ??= new viewer.PDFWorker({ verbosity: 0 });
        task = viewer.getDocument({
          worker: worker.current,
          data: result.bytes.slice(), isEvalSupported: false, useWasm: false,
          useSystemFonts: false, maxImageSize: 12_000_000, verbosity: 0,
        });
        const doc = await task.promise;
        if (active) {
          setPage((p) => Math.min(p, doc.numPages));
          setLoaded({ doc, pdf: result });
        }
      } catch {
        if (active) setError(true);
      }
    }
    void load(pdf);
    return () => {
      active = false;
      void task?.destroy();
    };
  }, [pdf]);

  useEffect(() => {
    if (!loaded || loaded.pdf !== pdf) return;
    let active = true;
    let task: RenderTask | undefined;
    const { doc, pdf: result } = loaded;
    async function draw() {
      try {
        const source = await doc.getPage(current);
        if (!active) return;
        const natural = source.getViewport({ scale: 1 });
        const target = (width || 560) * zoom / 100;
        const scale = Math.min(
          target * Math.min(window.devicePixelRatio + 0.5, 2.5) / natural.width,
          4096 / Math.max(natural.width, natural.height),
          Math.sqrt(8_000_000 / (natural.width * natural.height)),
        );
        const viewport = source.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = `${target}px`;
        canvas.className = "max-w-none bg-white shadow-md ring-1 ring-black/10";
        canvas.setAttribute("aria-label", `PDF page ${current} of ${pages}`);
        task = source.render({ canvas, viewport, annotationMode: 0 });
        await task.promise;
        if (!active) return;
        sheet.current!.replaceChildren(canvas);
        setError(false);
        onDisplay(result);
      } catch {
        if (active) setError(true);
      }
    }
    void draw();
    return () => { active = false; task?.cancel(); };
  }, [loaded, pdf, current, pages, width, zoom, onDisplay]);

  function turn(delta: number): void {
    setPage(current + delta);
    frame.current?.scrollTo(0, 0);
  }

  return (
    <>
      <div className="flex h-12 shrink-0 items-center border-b px-1 text-sm sm:px-2">
        <span className="mr-auto flex items-center gap-2 pl-2 font-semibold">
          <FileText size={16} className="hidden text-primary sm:block" />
          PDF<span className="-ml-1 hidden min-[1100px]:inline">preview</span>
        </span>
        <Button variant="ghost" className="size-11 p-0" aria-label="Previous page"
          disabled={inactive || current === 1} onClick={() => turn(-1)}><ChevronLeft /></Button>
        <span className="whitespace-nowrap text-xs tabular-nums">{current} / {pages}</span>
        <Button variant="ghost" className="size-11 p-0" aria-label="Next page"
          disabled={inactive || current === pages} onClick={() => turn(1)}><ChevronRight /></Button>
        <span className="mx-1 h-4 border-l" />
        <Button variant="ghost" className="size-11 p-0" aria-label="Zoom out"
          disabled={inactive || zoom <= 50} onClick={() => setZoom(zoom - 25)}><Minus /></Button>
        <Button variant="ghost" className="h-11 min-w-11 px-1 text-xs tabular-nums"
          aria-label="Fit width" title="Fit width" disabled={inactive} onClick={() => setZoom(100)}>
          {zoom === 100 ? <><Scaling /> Fit</> : `${zoom}%`}
        </Button>
        <Button variant="ghost" className="size-11 p-0" aria-label="Zoom in"
          disabled={inactive || zoom >= 250} onClick={() => setZoom(zoom + 25)}><Plus /></Button>
      </div>
      <div ref={frame} tabIndex={0} aria-label="PDF preview"
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-muted p-3
          focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-ring sm:p-6">
        {error && (
          <p className="sticky left-0 top-0 mb-3 rounded-lg border bg-card p-2 text-sm"
            role="alert">
            Preview failed. Check the page size and images, then recompile.
          </p>
        )}
        {!pdf && (
          <div className="grid h-full place-content-center gap-3 text-center text-muted-foreground">
            <FileText className="mx-auto size-9" />
            <p className="text-sm">{empty}</p>
          </div>
        )}
        <div ref={sheet} className="mx-auto w-fit" />
      </div>
    </>
  );
}
