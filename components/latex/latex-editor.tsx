"use client";

import { redo, undo } from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import {
  CheckCircle2, CircleAlert, CodeXml, FileText, GripVertical, ImagePlus, Info, LoaderCircle,
  PenLine, Play, Redo2, ShieldCheck, Sigma, Square, Table2, Undo2, X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { getUserFriendlyError, logError } from "@/lib/error-handler";
import { ImageInputError, imageSnippet, readImage, TABLE } from "@/lib/latex/document";
import { cacheEditor } from "@/lib/latex/offline";
import { flushDraft, recoverDraft, saveDraft, updateDraft, useLatex } from "@/lib/stores/latex";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { cn } from "@/lib/utils";
import { FoldoutTile } from "@/components/home/foldout-tile";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FileMenu } from "./file-menu";
import { Preview } from "./preview";
import { Source } from "./source";
import { useCompiler, type Compiled } from "./use-compiler";

export function LatexEditor(): React.JSX.Element {
  const revision = useLatex((state) => state.revision);
  const loading = useLatex((state) => state.status === "Loading");
  useEffect(() => {
    void recoverDraft();
    useToolSettings.getState().updateToolUsage("/tools/latex");
    const onVisibility = () => {
      if (document.hidden) flushDraft();
    };
    window.addEventListener("pagehide", flushDraft);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushDraft);
      document.removeEventListener("visibilitychange", onVisibility);
      void saveDraft();
    };
  }, []);
  return loading ? <p className="mx-auto pt-32">Opening editor…</p> : <Workspace key={revision} />;
}

function Workspace(): React.JSX.Element {
  const { draft, status: saved, revision } = useLatex();
  const { pdf, issue, status, compileNow, stop } = useCompiler(draft);
  const [displayed, setDisplayed] = useState<Compiled>();
  const [preview, setPreview] = useState(false);
  const [split, setSplit] = useState(50);
  const [minimum, setMinimum] = useState(35);
  const panels = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState(false);
  const [cached, setCached] = useState(false);
  const [warning, setWarning] = useState("");
  const editor = useRef<EditorView | null>(null);
  const image = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const busy = status === "Loading compiler" || status === "Compiling";
  const stale = displayed && displayed.draft !== draft;
  const error = saved === "Not saved" || saved === "Clear failed";
  const rendered = !!displayed;
  const divider = Math.max(minimum, Math.min(100 - minimum, split));

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setMinimum(Math.min(50, Math.max(35, Math.ceil(33000 / entry.contentRect.width))));
    });
    observer.observe(panels.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (rendered) void cacheEditor().then(setCached);
  }, [rendered]);

  function resize(value: number): void {
    setSplit(Math.max(minimum, Math.min(100 - minimum, Math.round(value))));
  }

  function jump(line: number): void {
    setPreview(false);
    requestAnimationFrame(() => {
      const view = editor.current;
      if (!view || line > view.state.doc.lines) return;
      const { from, to } = view.state.doc.line(line);
      view.dispatch({
        selection: { anchor: from, head: to },
        effects: EditorView.scrollIntoView(from, { y: "center" }),
      });
      view.focus();
    });
  }

  function insert(text: string): void {
    const view = editor.current;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const source = view.state.doc.toString();
    const start = source.indexOf("\\begin{document}");
    const end = source.lastIndexOf("\\end{document}");
    if (end > start && (from <= start || from > end)) {
      view.dispatch({
        changes: { from: end, insert: text },
        selection: { anchor: end + text.length },
        scrollIntoView: true,
      });
    } else {
      view.dispatch({ changes: { from, to, insert: text }, scrollIntoView: true });
    }
    view.focus();
  }

  async function addImage(file: File): Promise<void> {
    setWarning("");
    try {
      const asset = await readImage(file, draft.images);
      const current = useLatex.getState();
      const view = editor.current;
      if (!view || current.revision !== revision || draft.images !== current.draft.images) return;
      const { source, images } = current.draft;
      const changes = imageSnippet(source, asset.name, view.state.selection.main.head);
      if (!changes) return setWarning("Add \\begin{document} before inserting images.");
      updateDraft({ ...current.draft, images: [...images, asset] });
      if (!source.includes(`{${asset.name}}`)) {
        const tx = view.state.changes(changes);
        const anchor = tx.mapPos(changes.at(-1)!.from, 1);
        view.dispatch({ changes: tx, selection: { anchor }, scrollIntoView: true });
      }
      view.focus();
    } catch (e) {
      if (e instanceof ImageInputError) return setWarning(e.message);
      const failure = new Error("Cannot read local image file.");
      logError(failure);
      setWarning(getUserFriendlyError(failure).message);
    }
  }

  return (
    <section className="mx-auto flex h-dvh min-h-[355px] w-full max-w-[1800px] flex-col
      gap-3 px-2 pb-3 pt-24 sm:gap-4 sm:px-6 sm:pb-6 sm:pt-28 lg:px-10
      [@media(max-height:480px)]:gap-1 [@media(max-height:480px)]:pb-1
      [@media(max-height:480px)]:pt-[88px]">
      <header className="flex shrink-0 items-center justify-between gap-1 px-0.5">
        <div className="flex min-w-0 items-center gap-3">
          <FoldoutTile path="/tools/latex" className="hidden w-12 sm:grid" />
          <div>
            <h1 className="text-lg font-bold tracking-tight min-[375px]:text-xl sm:text-3xl">
              LaTeX Editor
            </h1>
            <p className={cn("text-xs text-muted-foreground sm:text-sm",
              error && "font-medium text-destructive")}>{saved}</p>
          </div>
        </div>
        <FileMenu displayed={displayed} showInfo={() => setInfo(true)} warn={setWarning} />
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card
        shadow-sm">
        <div className="flex shrink-0 gap-1 border-b bg-muted p-1 md:hidden">
          {[false, true].map((show) => (
            <Button key={String(show)} variant="ghost" aria-pressed={preview === show}
              className={cn("h-11 flex-1 rounded-xl", preview === show && "bg-card shadow-sm")}
              onClick={() => setPreview(show)}>
              {show ? <><FileText /> Preview</> : <><PenLine /> Write</>}
            </Button>
          ))}
        </div>
        <div ref={panels} className="relative flex min-h-0 flex-1">
          <div className={cn("min-w-0 flex-col max-md:!w-full md:flex",
            preview ? "hidden" : "flex")}
            style={{ width: `${divider}%` }}>
            <div className="flex h-12 shrink-0 items-center border-b px-1 sm:px-2">
              <CodeXml className="ml-2 mr-2 hidden size-4 shrink-0 text-primary sm:block" />
              <span title={draft.name} className="mr-auto truncate pl-1 font-mono text-sm">
                {draft.name}
              </span>
              <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Undo"
                title="Undo" onClick={() => editor.current && undo(editor.current)}>
                <Undo2 />
              </Button>
              <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Redo"
                title="Redo" onClick={() => editor.current && redo(editor.current)}>
                <Redo2 />
              </Button>
              <span className="mx-1 h-4 border-l" />
              <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Insert equation"
                title="Insert equation" onClick={() => insert("\n\\[ E = mc^2 \\]\n")}>
                <Sigma />
              </Button>
              <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Insert table"
                title="Insert table" onClick={() => insert(TABLE)}><Table2 /></Button>
              <Button variant="ghost" className="size-11 shrink-0 p-0" aria-label="Add image"
                title="Add PNG or JPEG" onClick={() => image.current?.click()}>
                <ImagePlus />
              </Button>
              <input ref={image} hidden type="file" accept="image/png,image/jpeg"
                aria-label="Choose image" onChange={(e) => {
                  const input = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (input) void addImage(input);
                }} />
            </div>
            <Source editorRef={editor} compile={compileNow} />
          </div>
          <div role="separator" aria-orientation="vertical" aria-label="Source width"
            aria-valuemin={minimum} aria-valuemax={100 - minimum} aria-valuenow={divider}
            tabIndex={0}
            className="absolute inset-y-0 z-10 hidden w-3 -translate-x-1/2 cursor-col-resize
              touch-none items-center justify-center text-muted-foreground before:absolute
              before:inset-y-0 before:border-l hover:text-primary hover:before:border-primary
              focus-visible:outline focus-visible:outline-ring md:flex"
            style={{ left: `${divider}%` }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = e.currentTarget.parentElement!.getBoundingClientRect();
              resize(100 * (e.clientX - box.left) / box.width);
            }}
            onDoubleClick={() => resize(50)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") resize(divider - 2);
              else if (e.key === "ArrowRight") resize(divider + 2);
              else if (e.key === "Home") resize(35);
              else if (e.key === "End") resize(65);
              else return;
              e.preventDefault();
            }}>
            <GripVertical className="relative h-11 w-4 shrink-0 rounded-full border bg-card" />
          </div>
          <div className={cn("min-w-0 flex-1 flex-col md:flex", preview ? "flex" : "hidden")}>
            <Preview pdf={pdf} onDisplay={setDisplayed}
              empty={busy ? `${status}…` : "Compile to see your PDF"} />
          </div>
        </div>
        {(warning || issue) && (
          <div role="alert" className="flex max-h-28 shrink-0 items-center gap-2 overflow-auto
            border-t bg-destructive/5 px-3 text-sm">
            <CircleAlert className="size-4 shrink-0 text-destructive" />
            {!warning && issue?.line && (
              <Button variant="link" className="h-11 px-1 underline"
                onClick={() => jump(issue.line!)}>Line {issue.line}</Button>
            )}
            <span className="min-w-0 break-words py-2">{warning || issue?.message}</span>
            {warning && <Button variant="ghost" aria-label="Dismiss" className="ml-auto size-11"
              onClick={() => setWarning("")}><X /></Button>}
          </div>
        )}
        <footer className="flex min-h-12 shrink-0 items-center gap-2 border-t px-2 sm:px-3">
          <span role="status" className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
            {busy && <LoaderCircle className={cn("size-4 shrink-0", !reduced && "animate-spin")} />}
            {status === "Compiled" && <CheckCircle2
              className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />}
            <span className="flex flex-col sm:flex-row sm:gap-2">
              {status}
              {stale && (
                <strong className="text-amber-800 dark:text-amber-300">PDF out of date</strong>
              )}
            </span>
          </span>
          <Button variant="ghost"
            className="ml-auto h-11 min-w-11 px-2 text-xs text-muted-foreground"
            aria-label="About the local compiler" onClick={() => setInfo(true)}>
            <ShieldCheck className="hidden sm:block" />
            <span className={cn("hidden sm:block", !stale && "min-[380px]:block")}>
              {cached ? "Ready offline" : "On this device"}
            </span>
            <Info />
          </Button>
          <Button variant="secondary" className="h-11 rounded-xl px-3"
            onClick={busy ? stop : compileNow}
            title={busy ? "Stop" : "Compile (Ctrl/⌘ + Enter)"}>
            {busy ? <><Square /> Stop</> : <><Play /> Compile</>}
          </Button>
        </footer>
      </div>
      <Dialog open={info} onOpenChange={setInfo}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl
          text-sm leading-relaxed [&>button]:size-11 [&>button]:p-3">
          <DialogTitle>On this device</DialogTitle>
          <DialogDescription>
            The local pdfLaTeX compiler uses a 5.5 MiB starter bundle. Your files, PDF and logs
            stay in this browser. No shell commands or online packages.
          </DialogDescription>
          <p>Use article, book or letter with Computer Modern and AMS symbols. Includes amsmath,
            amssymb, graphicx, geometry, xcolor, booktabs, float and fancyhdr.</p>
          <p>{cached ? "Ready offline. Reopen /tools/latex in this browser without a connection."
            : "Offline copy not ready. Caching needs a connection and site storage."}</p>
          <p>Open UTF-8 .tex files up to 256 KB. Add up to 12 PNG or JPEG images (5 MB total,
            12 MP each). Source downloads reference images by name; keep the originals.</p>
          <p>Edits and images replace one local draft. File → Clear draft removes it.
            Press Ctrl or ⌘ + Enter to compile now. Jobs stop after 15 seconds.</p>
          <a href="/tools/latex/NOTICE.txt" target="_blank" rel="noopener noreferrer"
            className="text-primary underline">Compiler, fonts and package licenses</a>
        </DialogContent>
      </Dialog>
    </section>
  );
}
