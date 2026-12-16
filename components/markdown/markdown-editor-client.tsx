"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { FileText, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Toolbar } from "./toolbar";
import { Sidebar } from "./sidebar";
import { Dropzone } from "./dropzone";
import { ConfirmDialog } from "./confirm-dialog";
import { Preview } from "./preview";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMarkdownEditor } from "@/lib/stores/markdown-editor";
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
    <div className="p-4 text-sm text-muted-foreground">Loading editor…</div>
  ),
});

type PendingAction =
  | { kind: "switch"; id: string }
  | { kind: "view-toggle" }
  | { kind: "delete"; id: string };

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

  const notify = useCallback((message: FileNotice) => {
    if (dialog?.open) setNotice(message);
    else toast(message);
  }, [dialog, toast]);

  const ingestFile = useCallback(
    async (raw: File) => {
      const result = await acceptMarkdownFile(raw);
      if (result.kind === "rejected") {
        notify({ title: "Couldn't load file", description: result.reason, variant: "destructive" });
        return;
      }
      uploadFile(result.name, result.text);
      notify({ title: `Loaded ${result.name}` });
    },
    [notify, uploadFile],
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
      if (dirty) {
        armReturnFocus();
        setPendingReplace({ file: raw });
        return;
      }
      void ingestFile(raw);
    },
    [dirty, ingestFile, armReturnFocus],
  );

  const onPickFile = useCallback(() => filePickerRef.current?.click(), []);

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
    }
    setPending(null);
  }, [pending, selectFile, setMode, deleteFile]);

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
    workspace?.querySelector<HTMLButtonElement>("button[aria-label='Switch to view']")?.focus({
      preventScroll: true,
    });
  };
  const saveDocument = () => {
    if (!dirty) return;
    save();
    focusModeButton();
  };
  const onExportMd = () => file && exportAsMarkdown(file.name, file.content);
  const onExportHtml = () => {
    if (file && mode === "view") exportAsHtml(file.name, previewNode());
  };
  const onExportPdf = () => {
    if (file && mode === "view") exportAsPdf(file.name, previewNode());
  };

  const pendingDescription = (() => {
    if (pending?.kind === "switch") return `Discard unsaved changes in "${file?.name}"?`;
    if (pending?.kind === "view-toggle") return `Discard unsaved changes in "${file?.name}"?`;
    if (pending?.kind === "delete") {
      const target = useMarkdownEditor.getState().files.find((f) => f.id === pending.id);
      return `Delete "${target?.name}"? This cannot be undone.`;
    }
    return "";
  })();

  const content = (
    <>
      {!file ? (
        <div className={cn("space-y-6", !panel && "py-2")}>
          <div className="flex justify-center">
            <Dropzone onPick={tryIngest} variant="empty" panel={panel} />
          </div>
          {files.length > 0 && (
            <div className="mx-auto w-full max-w-md space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Recent
                </h2>
                <span className="text-xs tabular-nums text-muted-foreground/70">
                  {files.length}/10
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
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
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
            "grid min-w-0 gap-4",
            sidebarOpen && !fullscreen && (panel
              ? "md:grid-cols-[10rem_minmax(0,1fr)]"
              : "md:grid-cols-[13rem_minmax(0,1fr)]"),
          )}
        >
          {!fullscreen && <Sidebar onSelect={onSelect} onDelete={onDelete} panel={panel} />}
          <div ref={inlineRef} className={cn(
            "min-w-0",
            panel ? "h-[clamp(20rem,65dvh,44rem)]" : "h-[clamp(24rem,72dvh,56rem)]",
          )}>
            <div ref={setWorkspace} className="h-full min-w-0" />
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
                panel ? "overflow-hidden bg-term-bg text-term-fg" : "bg-card",
                fullscreen && !panel && "dark:bg-background",
                !fullscreen && (panel
                  ? "rounded-md border border-term-surface2"
                  : "rounded-xl border shadow-sm"),
              )}
              onKeyDown={(e) => {
                const target = e.target instanceof HTMLElement ? e.target : null;
                if (!panel || !target || target.closest("[role=menu]")) return;
                const action = markdownWorkspaceShortcut(e.nativeEvent, editing);
                if (!action) return;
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
              <div className="min-h-0 min-w-0 flex-1">
                {mode === "view" ? (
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
                  />
                )}
              </div>
              <div className={cn(
                "flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-x-3 border-t",
                "px-3 py-1.5 text-xs print:hidden",
                panel ? "border-term-surface2 font-mono text-term-muted" : "text-muted-foreground",
              )}>
                <span role="status">{dirty ? "Unsaved changes" : "Saved on this device"}</span>
                {panel && (
                  <span className="hidden sm:inline">
                    {editing ? "Ctrl/⌘+S save · Ctrl/⌘+F find" : "Alt+Enter full screen"}
                  </span>
                )}
              </div>
              <Dropzone onPick={() => {}} variant="overlay" visible={fullscreen && dragOver} />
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
            </section>,
            workspace,
          )}
        </div>
      )}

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

  return (
    <div className="mx-auto max-w-5xl space-y-5 pt-20 pb-10 sm:space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Markdown
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Read or edit a Markdown file, then download it as Markdown or HTML, or print it to PDF.
        </p>
        <p className="text-xs text-muted-foreground">
          Editing and export happen on your device. Preview may load linked images from other sites.
        </p>
      </div>

      {content}
    </div>
  );
}
