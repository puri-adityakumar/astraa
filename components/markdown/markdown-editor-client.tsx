"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { FilePlus2, FileText, Upload, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { Toolbar } from "./toolbar";
import { Sidebar } from "./sidebar";
import { Dropzone } from "./dropzone";
import { ConfirmDialog } from "./confirm-dialog";
import { Preview } from "./preview";
import { ScrollFadeArea, forwardWheel } from "./scroll-container";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_FILES, useMarkdownEditor } from "@/lib/stores/markdown-editor";
import { useToolSettings } from "@/lib/stores/tool-settings";
import { acceptMarkdownFile } from "@/lib/markdown/file-accept";
import { processImageDrop } from "@/lib/markdown/image-utils";
import { exportAsHtml, exportAsMarkdown, exportAsPdf } from "@/lib/markdown/export";
import { markdownWorkspaceShortcut } from "@/lib/markdown/workspace-shortcut";
import { logError } from "@/lib/error-handler";
import type { EditorHandle } from "./editor";

const Editor = dynamic(() => import("./editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
      Loading editor…
    </div>
  ),
});

type PendingAction =
  | { kind: "switch"; id: string }
  | { kind: "view-toggle" }
  | { kind: "delete"; id: string }
  | { kind: "new" };

type FileNotice = {
  title: string;
  description?: string;
  variant?: "destructive";
};

type ScrollPoint = { top: number; left: number };

export type MarkdownEditorVariant = "page" | "panel";

interface MarkdownEditorClientProps {
  variant?: MarkdownEditorVariant;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function MarkdownEditorClient({ variant = "page" }: MarkdownEditorClientProps) {
  const panel = variant === "panel";
  const file = useMarkdownEditor((s) =>
    s.files.find((f) => f.id === s.currentId),
  );
  const files = useMarkdownEditor((s) => s.files);
  const mode = useMarkdownEditor((s) => s.mode);
  const draft = useMarkdownEditor((s) => s.draft);
  const sidebarOpen = useMarkdownEditor((s) => s.sidebarOpen);
  const uploadFile = useMarkdownEditor((s) => s.uploadFile);
  const createFile = useMarkdownEditor((s) => s.createFile);
  const selectFile = useMarkdownEditor((s) => s.selectFile);
  const deleteFile = useMarkdownEditor((s) => s.deleteFile);
  const setMode = useMarkdownEditor((s) => s.setMode);
  const setDraft = useMarkdownEditor((s) => s.setDraft);
  const save = useMarkdownEditor((s) => s.save);
  const toggleSidebar = useMarkdownEditor((s) => s.toggleSidebar);

  const editorRef = useRef<EditorHandle | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const inlineRef = useRef<HTMLDivElement | null>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement | null>(null);
  const fullscreenReturnFocus = useRef<HTMLElement | null>(null);
  const fullscreenScroll = useRef<{
    scroller: HTMLElement;
    inline: ScrollPoint;
    expanded?: ScrollPoint;
  } | null>(null);
  const { toast } = useToast();

  const [workspace, setWorkspace] = useState<HTMLDivElement | null>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [pendingReplace, setPendingReplace] = useState<{ file: File } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [focusEditorOnMount, setFocusEditorOnMount] = useState(false);
  const [notice, setNotice] = useState<FileNotice | null>(null);

  const editing = mode === "edit";
  const dirty = draft !== null && file !== undefined && draft !== file.content;
  const activeText = editing ? (draft ?? "") : (file?.content ?? "");
  const words = countWords(activeText);
  const readingMinutes = Math.max(1, Math.ceil(words / 200));

  const notify = useCallback((message: FileNotice) => {
    if (dialog?.open) setNotice(message);
    else toast(message);
  }, [dialog, toast]);

  const atFileLimit = useCallback((uploadName?: string) => {
    const saved = useMarkdownEditor.getState().files;
    if (saved.length < MAX_FILES) return false;
    if (uploadName && saved.some((f) => f.name.toLowerCase() === uploadName.toLowerCase())) {
      return false;
    }
    notify({
      title: `File limit reached (${MAX_FILES}/${MAX_FILES})`,
      description: "Export a file you want to keep, then delete one to make room.",
      variant: "destructive",
    });
    return true;
  }, [notify]);

  const ingestFile = useCallback(
    async (raw: File) => {
      const result = await acceptMarkdownFile(raw);
      if (result.kind === "rejected") {
        notify({ title: "Couldn't load file", description: result.reason, variant: "destructive" });
        return;
      }
      if (atFileLimit(result.name)) return;
      uploadFile(result.name, result.text);
      notify({ title: `Loaded ${result.name}` });
    },
    [atFileLimit, notify, uploadFile],
  );

  const dialogReturnFocusRef = useRef<HTMLElement | null>(null);
  const armReturnFocus = useCallback(() => {
    dialogReturnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }, []);
  const restoreDialogFocus = useCallback(() => {
    const el = dialogReturnFocusRef.current;
    dialogReturnFocusRef.current = null;
    (el?.isConnected ? el : fullscreenButtonRef.current)?.focus({ preventScroll: true });
  }, []);

  const tryIngest = useCallback(
    (raw: File) => {
      if (atFileLimit(raw.name)) return;
      if (dirty || files.some((f) => f.name.toLowerCase() === raw.name.toLowerCase())) {
        armReturnFocus();
        setPendingReplace({ file: raw });
        return;
      }
      void ingestFile(raw);
    },
    [atFileLimit, dirty, files, ingestFile, armReturnFocus],
  );

  const onPickFile = useCallback(() => filePickerRef.current?.click(), []);

  const onNewFile = useCallback(() => {
    if (atFileLimit()) return;
    if (dirty) {
      armReturnFocus();
      setPending({ kind: "new" });
      return;
    }
    setFocusEditorOnMount(true);
    createFile();
  }, [atFileLimit, dirty, createFile, armReturnFocus]);

  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        const dropped = e.dataTransfer.items[0];
        if (!dropped?.type.startsWith("image/")) setDragOver(true);
      }
    };
    const onDragLeave = (e: DragEvent) => {
      if (e.target === document.documentElement) setDragOver(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const dropped = e.dataTransfer?.files?.[0];
      if (!dropped) return;
      if (dropped.type.startsWith("image/")) return;
      tryIngest(dropped);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [tryIngest]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  useEffect(() => {
    useToolSettings.getState().updateToolUsage("/tools/markdown");
  }, []);

  const previewNode = () => workspace?.querySelector<HTMLDivElement>(".markdown-preview") ?? null;
  const getScroller = useCallback(
    () => editorRef.current?.scrollElement()
      ?? workspace?.querySelector<HTMLDivElement>(".markdown-preview"),
    [workspace],
  );
  const enterFullscreen = (trigger: HTMLElement) => {
    fullscreenReturnFocus.current = trigger;
    const scroller = getScroller();
    fullscreenScroll.current = scroller ? {
      scroller,
      inline: { top: scroller.scrollTop, left: scroller.scrollLeft },
    } : null;
    setNotice(null);
    setFullscreen(true);
  };
  const exitFullscreen = () => setFullscreen(false);
  const onWorkspaceWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (panel) return;
    forwardWheel(event.nativeEvent, getScroller(), fullscreen ? dialog : inlineRef.current);
  };

  useLayoutEffect(() => {
    const inline = inlineRef.current;
    if (!dialog || !inline || !workspace) return;
    const scroller = getScroller();
    const scroll = fullscreenScroll.current;
    if (fullscreen && !dialog.open) {
      dialog.append(workspace);
      dialog.showModal();
      fullscreenButtonRef.current?.focus({ preventScroll: true });
      if (scroller && scroll?.scroller === scroller) {
        scroller.scrollTo({ ...scroll.inline, behavior: "instant" });
        scroll.expanded = { top: scroller.scrollTop, left: scroller.scrollLeft };
      }
    } else if (!fullscreen && dialog.open) {
      const top = scroller?.scrollTop ?? 0;
      const left = scroller?.scrollLeft ?? 0;
      const unchanged = scroll?.scroller === scroller
        && scroll?.expanded?.top === top && scroll.expanded.left === left;
      dialog.close();
      inline.append(workspace);
      const trigger = fullscreenReturnFocus.current;
      (trigger?.isConnected ? trigger : fullscreenButtonRef.current)?.focus({
        preventScroll: true,
      });
      fullscreenReturnFocus.current = null;
      fullscreenScroll.current = null;
      scroller?.scrollTo({ ...(unchanged ? scroll.inline : { top, left }), behavior: "instant" });
    }
  }, [dialog, fullscreen, getScroller, workspace]);

  const onToggleMode = useCallback((focusEditor: boolean) => {
    if (mode === "edit") {
      if (dirty) {
        armReturnFocus();
        setPending({ kind: "view-toggle" });
        return;
      }
      setMode("view");
      return;
    }
    setFocusEditorOnMount(focusEditor);
    setMode("edit");
  }, [mode, dirty, setMode, armReturnFocus]);

  const onSelect = useCallback(
    (id: string) => {
      if (id === file?.id) return;
      if (dirty) {
        armReturnFocus();
        setPending({ kind: "switch", id });
        return;
      }
      selectFile(id);
    },
    [dirty, file?.id, selectFile, armReturnFocus],
  );

  const onDelete = useCallback(
    (id: string) => {
      armReturnFocus();
      setPending({ kind: "delete", id });
    },
    [armReturnFocus],
  );

  const confirmPending = useCallback(() => {
    if (!pending) return;
    if (pending.kind === "switch") {
      selectFile(pending.id);
    } else if (pending.kind === "view-toggle") {
      setMode("view");
    } else if (pending.kind === "delete") {
      deleteFile(pending.id);
    } else if (pending.kind === "new" && !atFileLimit()) {
      setFocusEditorOnMount(true);
      createFile();
    }
    setPending(null);
  }, [pending, selectFile, setMode, deleteFile, createFile, atFileLimit]);

  const confirmReplace = useCallback(() => {
    if (pendingReplace) {
      void ingestFile(pendingReplace.file);
      setPendingReplace(null);
    }
  }, [pendingReplace, ingestFile]);

  const onImageDrop = useCallback(
    async (img: File) => {
      const r = await processImageDrop(img);
      if (r.kind === "ok") {
        editorRef.current?.insertAtCursor(`\n${r.markdown}\n`);
        if (r.warning) notify({ title: "Large image", description: r.warning });
      } else if (r.kind === "blocked") {
        notify({ title: "Image rejected", description: r.reason, variant: "destructive" });
      } else if (r.kind === "error") {
        notify({ title: "Couldn't read image", description: r.message, variant: "destructive" });
        logError(new Error(r.message), { context: "markdown.image-drop" });
      }
    },
    [notify],
  );

  const focusModeButton = () => {
    workspace?.querySelector<HTMLButtonElement>(
      "button[data-mode-segment='view'], button[aria-label='Switch to view']",
    )?.focus({
      preventScroll: true,
    });
  };
  const saveDocument = () => {
    if (!dirty) return;
    save();
    focusModeButton();
  };
  const onExportMd = () => file && exportAsMarkdown(file.name, activeText);
  const onExportHtml = () => {
    if (file && mode === "view") exportAsHtml(file.name, previewNode());
  };
  const onExportPdf = () => {
    if (file && mode === "view") exportAsPdf(file.name, previewNode());
  };

  const pendingDescription = (() => {
    if (pending?.kind === "switch" || pending?.kind === "view-toggle" || pending?.kind === "new") {
      return `Discard unsaved changes in "${file?.name}"?`;
    }
    if (pending?.kind === "delete") {
      const target = useMarkdownEditor.getState().files.find((f) => f.id === pending.id);
      return `Delete "${target?.name}"? This cannot be undone.`;
    }
    return "";
  })();

  const hiddenFileInput = (
    <input
      ref={filePickerRef}
      type="file"
      accept=".md,.markdown,.txt,text/markdown,text/plain"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) tryIngest(f);
        e.target.value = "";
      }}
    />
  );

  const documentPane = !file ? null : mode === "view" ? (
    <Preview
      key={`${file.id}:${file.updatedAt}`}
      content={file.content}
      panel={panel}
    />
  ) : (
    <Editor
      ref={editorRef}
      value={draft ?? ""}
      onChange={setDraft}
      onDropFile={onImageDrop}
      focusOnMount={focusEditorOnMount}
      onEscape={fullscreen ? exitFullscreen : null}
      panel={panel}
    />
  );

  const content = (
    <>
      {!file ? (
        panel ? (
          <div className="space-y-6">
            <div className="flex justify-center">
              <Dropzone onPick={tryIngest} variant="empty" panel />
            </div>
            {files.length > 0 && (
              <div className="mx-auto w-full max-w-md space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Recent
                  </h2>
                  <span className="text-xs tabular-nums text-muted-foreground/70">
                    {files.length}/{MAX_FILES}
                  </span>
                </div>
                <ul className="space-y-1">
                  {files.slice(0, 5).map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => selectFile(f.id)}
                        className={cn(
                          "flex min-h-touch w-full items-center gap-3 rounded-md px-3 py-2",
                          "text-left text-sm text-muted-foreground hover:bg-muted/80",
                          "hover:text-foreground focus-visible:outline-none focus-visible:ring-2",
                          "focus-visible:ring-ring",
                        )}
                      >
                        <FileText className="h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                          {f.name}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground/70">
                          {formatDistanceToNow(f.updatedAt, { addSuffix: true })}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "flex w-full flex-1 flex-col items-center justify-center",
              "px-4 pt-24 pb-10 text-center sm:px-6",
            )}
          >
            <div className="mx-auto flex w-full max-w-lg flex-col items-center space-y-6">
              <div className="space-y-2.5">
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Markdown
                </h1>
                <p className="text-sm text-muted-foreground sm:text-base">
                  Read, write, and export Markdown right in your browser.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={onNewFile}
                  className="min-h-touch gap-2 rounded-full px-6"
                >
                  <FilePlus2 className="size-4 shrink-0" aria-hidden />
                  New document
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={onPickFile}
                  className="min-h-touch gap-2 rounded-full bg-background/70 px-6 backdrop-blur-sm"
                >
                  <Upload className="size-4 shrink-0" aria-hidden />
                  Open file
                </Button>
              </div>

              <p className="text-xs text-muted-foreground/80">
                Or drop a .md, .markdown, or .txt file anywhere (up to 5 MB)
              </p>

              {files.length > 0 && (
                <div className="w-full max-w-md pt-4 text-left">
                  <div className="mb-2 flex items-center justify-between px-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Recent
                    </h2>
                    <span className="text-xs tabular-nums text-muted-foreground/70">
                      {files.length}/{MAX_FILES}
                    </span>
                  </div>
                  <ScrollFadeArea className="max-h-60">
                    <ul className="divide-y divide-border/50">
                      {files.map((f) => (
                        <li key={f.id} className="group relative flex items-center">
                          <button
                            type="button"
                            onClick={() => selectFile(f.id)}
                            className={cn(
                              "flex min-h-touch min-w-0 flex-1 items-center gap-3 rounded-lg",
                              "px-2.5 py-2 pr-12 text-left text-sm text-muted-foreground",
                              "transition-colors hover:bg-muted/60 hover:text-foreground",
                              "focus-visible:outline-none focus-visible:ring-2",
                              "focus-visible:ring-ring",
                            )}
                          >
                            <FileText
                              className="size-4 shrink-0 text-muted-foreground/70"
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                              {f.name}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground/70">
                              {formatDistanceToNow(f.updatedAt, { addSuffix: true })}
                            </span>
                          </button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${f.name}`}
                            className="absolute right-0 top-1/2 size-11 -translate-y-1/2"
                            onClick={() => onDelete(f.id)}
                          >
                            <X className="size-3.5" aria-hidden />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </ScrollFadeArea>
                </div>
              )}

              <p className="pt-4 text-xs text-muted-foreground/70">
                Saved only on this device. Preview may load linked images from other sites.
              </p>
            </div>
          </div>
        )
      ) : (
        <div
          className={cn(
            panel ? "grid min-w-0 gap-4" : "flex w-full min-w-0 flex-1 flex-col",
            panel && sidebarOpen && !fullscreen && "md:grid-cols-[10rem_minmax(0,1fr)]",
          )}
          onWheel={onWorkspaceWheel}
        >
          {panel && !fullscreen && (
            <Sidebar
              onSelect={onSelect}
              onDelete={onDelete}
              onNewFile={onNewFile}
              onPickFile={onPickFile}
              panel
            />
          )}
          <div
            ref={inlineRef}
            className={cn(
              "min-w-0",
              panel
                ? "h-[clamp(20rem,65dvh,44rem)]"
                : cn(
                    // Heights leave room for the one-line site footer (113px below sm, 69px above).
                    "h-[max(30rem,calc(100dvh_-_7.125rem))] w-full px-2 pb-2 pt-[6.25rem]",
                    "sm:h-[max(30rem,calc(100dvh_-_4.375rem))] sm:px-6 sm:pb-4",
                  ),
            )}
          >
            <div
              ref={setWorkspace}
              className={cn(
                "h-full min-w-0 overflow-hidden",
                !panel && !fullscreen && "mx-auto max-w-5xl",
              )}
            />
          </div>
          <dialog
            ref={setDialog}
            aria-label="Markdown full screen"
            onCancel={(e) => {
              e.preventDefault();
              exitFullscreen();
            }}
            className={cn(
              "fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden",
              "bg-background text-foreground backdrop:bg-background",
              "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
              panel && "bg-term-bg text-term-fg backdrop:bg-term-bg",
            )}
          />
          {workspace && createPortal(
            <section
              aria-label="Markdown workspace"
              className={cn(
                "flex h-full min-w-0 flex-col",
                panel
                  ? cn(
                      "overflow-hidden bg-term-bg text-term-fg",
                      !fullscreen && "rounded-md border border-term-surface2",
                    )
                  : cn(
                      "overflow-hidden text-card-foreground",
                      fullscreen
                        ? "bg-background"
                        : "rounded-2xl border bg-card shadow-sm dark:shadow-none",
                    ),
              )}
              onKeyDown={(e) => {
                const target = e.target instanceof HTMLElement ? e.target : null;
                if (!target || target.closest("[role=menu]")) return;
                const action = markdownWorkspaceShortcut(e.nativeEvent, editing);
                if (!action) return;
                if (!panel && action === "fullscreen") return;
                e.preventDefault();
                if (e.repeat) return;
                if (action === "save") saveDocument();
                else if (fullscreen) exitFullscreen();
                else enterFullscreen(target);
              }}
            >
              <Toolbar
                panel={panel}
                name={file.name}
                mode={mode}
                dirty={dirty}
                sidebarOpen={sidebarOpen}
                fullscreen={fullscreen}
                fullscreenButtonRef={fullscreenButtonRef}
                onToggleSidebar={toggleSidebar}
                onPickFile={onPickFile}
                onToggleMode={onToggleMode}
                onSave={saveDocument}
                onExportMd={onExportMd}
                onExportHtml={onExportHtml}
                onExportPdf={onExportPdf}
                onEnterFullscreen={enterFullscreen}
                onExitFullscreen={exitFullscreen}
              />
              {fullscreen && notice && (
                <div className="flex shrink-0 items-center gap-3 border-b bg-background px-3">
                  <p
                    role={notice.variant === "destructive" ? "alert" : "status"}
                    className="min-w-0 flex-1 break-words py-1.5 text-xs"
                  >
                    <strong>{notice.title}</strong>
                    {notice.description && <>{" — "}{notice.description}</>}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Dismiss message"
                    onClick={() => setNotice(null)}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                </div>
              )}
              {panel ? (
                <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{documentPane}</div>
              ) : (
                <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
                  {!fullscreen && (
                    <Sidebar
                      onSelect={onSelect}
                      onDelete={onDelete}
                      onNewFile={onNewFile}
                      onPickFile={onPickFile}
                      panel={false}
                    />
                  )}
                  <div className="h-full min-h-0 min-w-0 flex-1">{documentPane}</div>
                </div>
              )}
              {panel ? (
                <div
                  className={cn(
                    "flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-x-3",
                    "border-t border-term-surface2 px-3 py-1.5 font-mono text-xs text-term-muted",
                    "print:hidden",
                  )}
                >
                  <span role="status">{dirty ? "Unsaved changes" : "Saved on this device"}</span>
                  <span className="hidden sm:inline">
                    {editing ? "Ctrl/⌘+S save · Ctrl/⌘+F find" : "Alt+Enter full screen"}
                  </span>
                </div>
              ) : (
                <div
                  className={cn(
                    "flex h-10 min-w-0 shrink-0 items-center gap-3 border-t px-3 sm:px-4",
                    "text-xs text-muted-foreground print:hidden",
                  )}
                >
                  <span role="status" className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        dirty ? "bg-primary" : "bg-emerald-500",
                      )}
                    />
                    <span className="truncate">
                      {dirty ? "Unsaved changes" : "Saved on this device"}
                    </span>
                  </span>
                  <span className="ml-auto flex shrink-0 items-center gap-2 tabular-nums">
                    <span>{words} {words === 1 ? "word" : "words"}</span>
                    {words > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{readingMinutes} min read</span>
                      </>
                    )}
                  </span>
                  {editing && (
                    <span className="hidden shrink-0 items-center gap-1.5 border-l pl-3 md:flex">
                      <kbd
                        className={cn(
                          "rounded border bg-muted px-1.5 py-px font-mono text-[10px]",
                          "text-foreground/80",
                        )}
                      >
                        Ctrl/⌘ S
                      </kbd>
                      to save
                    </span>
                  )}
                </div>
              )}
              <Dropzone onPick={() => {}} variant="overlay" visible={fullscreen && dragOver} />
            </section>,
            workspace,
          )}
        </div>
      )}

      {hiddenFileInput}

      <Dropzone onPick={() => {}} variant="overlay" visible={!fullscreen && dragOver} />

      <ConfirmDialog
        open={!!pending}
        title={pending?.kind === "delete" ? "Delete file" : "Discard changes"}
        description={pendingDescription}
        confirmLabel={pending?.kind === "delete" ? "Delete" : "Discard"}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
        onRestoreFocus={restoreDialogFocus}
        container={fullscreen ? dialog : null}
      />

      <ConfirmDialog
        open={!!pendingReplace}
        title="Replace file"
        description={`Replace "${pendingReplace?.file.name}"? Unsaved edits will be lost.`}
        confirmLabel="Replace"
        onConfirm={confirmReplace}
        onCancel={() => setPendingReplace(null)}
        onRestoreFocus={restoreDialogFocus}
        container={fullscreen ? dialog : null}
      />
    </>
  );

  if (panel) {
    return (
      <div className="min-w-0 space-y-3">
        {!file && (
          <p className="font-mono text-xs leading-5 text-term-muted">
            <code className="text-term-fg">/markdown</code> or <code>/md</code>
            {" · open a local file to read, edit, or export."}
          </p>
        )}
        <p className="font-mono text-xs leading-5 text-term-muted">
          Edit and export locally. Preview may load linked images from other sites.
        </p>
        {content}
      </div>
    );
  }

  return <div className="flex w-full flex-1 flex-col">{content}</div>;
}
