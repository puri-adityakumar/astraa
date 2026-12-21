"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { FilePlus2, FileText, Trash2, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { MAX_FILES, useMarkdownEditor } from "@/lib/stores/markdown-editor";
import { IconTip } from "./icon-tip";
import { ScrollFadeArea } from "./scroll-container";

type SidebarProps = {
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewFile?: () => void;
  onPickFile?: () => void;
  panel: boolean;
};

function FileList({
  onSelect,
  onDelete,
}: Pick<SidebarProps, "onSelect" | "onDelete">) {
  const files = useMarkdownEditor((s) => s.files);
  const currentId = useMarkdownEditor((s) => s.currentId);

  const rows = useMemo(
    () =>
      files.map((f) => ({
        id: f.id,
        name: f.name,
        updatedAt: f.updatedAt,
      })),
    [files],
  );

  if (rows.length === 0) {
    return (
      <p className="px-4 py-3 text-xs text-muted-foreground">
        No files yet. Create a document or drop a Markdown file to get started.
      </p>
    );
  }

  return (
    <nav className="space-y-1" aria-label="Recent files">
      {rows.map((f) => {
        const active = f.id === currentId;
        return (
          <div key={f.id} className="group relative">
            <button
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => onSelect(f.id)}
              title={f.name}
              className={cn(
                "min-h-touch w-full rounded-lg px-3 py-2 pr-12 text-left text-sm font-semibold",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-primary/10 text-primary shadow-sm hover:bg-primary/15"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
              )}
            >
              <span className="block truncate">{f.name}</span>
              <span
                className={cn(
                  "block text-xs font-normal",
                  active ? "text-primary/70" : "text-muted-foreground/70",
                )}
              >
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
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      })}
    </nav>
  );
}

function PageFileList({
  onSelect,
  onDelete,
}: Pick<SidebarProps, "onSelect" | "onDelete">) {
  const files = useMarkdownEditor((s) => s.files);
  const currentId = useMarkdownEditor((s) => s.currentId);

  if (files.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-xs text-muted-foreground">
        No files yet. Create one or open a Markdown file.
      </p>
    );
  }

  return (
    <ul className="space-y-0.5" aria-label="Files">
      {files.map((f) => {
        const active = f.id === currentId;
        return (
          <li key={f.id} className="group relative">
            <button
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => onSelect(f.id)}
              title={f.name}
              className={cn(
                "flex min-h-touch w-full items-center gap-2.5 rounded-lg py-2 pl-2.5 pr-12",
                "text-left transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:bg-background/70 hover:text-foreground",
              )}
            >
              <FileText
                className={cn(
                  "size-4 shrink-0",
                  active ? "text-primary" : "text-muted-foreground/80",
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{f.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {formatDistanceToNow(f.updatedAt, { addSuffix: true })}
                </span>
              </span>
            </button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Delete ${f.name}`}
              onClick={() => onDelete(f.id)}
              className={cn(
                "absolute right-0.5 top-1/2 size-11 -translate-y-1/2 rounded-lg",
                "text-muted-foreground opacity-0 transition-opacity",
                "hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100",
                "[@media(hover:none)]:opacity-100",
              )}
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

type PageFilesPanelProps = {
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewFile: (() => void) | undefined;
  onPickFile: (() => void) | undefined;
  sheet: boolean;
};

function PageFilesPanel({
  onSelect,
  onDelete,
  onNewFile,
  onPickFile,
  sheet,
}: PageFilesPanelProps) {
  const count = useMarkdownEditor((s) => s.files.length);
  const headerButton = cn(
    "size-11 shrink-0 rounded-lg text-muted-foreground hover:bg-background hover:text-foreground",
  );
  const heading = (
    <>
      Files
      <span className="ml-1.5 text-xs font-normal tabular-nums text-muted-foreground">
        {count}/{MAX_FILES}
      </span>
    </>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-0.5 border-b pl-4 pr-1.5">
        {sheet ? (
          <SheetHeader className="min-w-0 flex-1 space-y-0 text-left">
            <SheetTitle className="text-sm font-semibold">{heading}</SheetTitle>
          </SheetHeader>
        ) : (
          <h2 className="min-w-0 flex-1 text-sm font-semibold text-foreground">{heading}</h2>
        )}
        {onNewFile && (
          <IconTip label="New document">
            <Button
              variant="ghost"
              size="icon"
              aria-label="New document"
              onClick={onNewFile}
              className={headerButton}
            >
              <FilePlus2 className="size-4" aria-hidden />
            </Button>
          </IconTip>
        )}
        {onPickFile && (
          <IconTip label="Open file">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open file"
              onClick={onPickFile}
              className={headerButton}
            >
              <Upload className="size-4" aria-hidden />
            </Button>
          </IconTip>
        )}
        {sheet && (
          <SheetClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close files" className={headerButton}>
              <X className="size-4" aria-hidden />
            </Button>
          </SheetClose>
        )}
      </div>

      <ScrollFadeArea viewportClassName="p-2">
        <PageFileList onSelect={onSelect} onDelete={onDelete} />
      </ScrollFadeArea>

      <p className="shrink-0 border-t px-4 py-3 text-xs text-muted-foreground">
        Up to {MAX_FILES} files, saved on this device.
      </p>
    </div>
  );
}

function useIsMobile(breakpointPx = 768): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpointPx]);
  return isMobile;
}

export function Sidebar({
  onSelect,
  onDelete,
  onNewFile,
  onPickFile,
  panel,
}: SidebarProps) {
  const open = useMarkdownEditor((s) => s.sidebarOpen);
  const toggleSidebar = useMarkdownEditor((s) => s.toggleSidebar);
  const files = useMarkdownEditor((s) => s.files);
  const isMobile = useIsMobile();
  const sheetRef = useRef<HTMLDivElement | null>(null);

  // The open state is persisted for the docked desktop panel; don't let it pop the
  // mobile drawer open on load or when the viewport shrinks.
  useEffect(() => {
    if (panel || !isMobile) return;
    if (useMarkdownEditor.getState().sidebarOpen) toggleSidebar();
  }, [panel, isMobile, toggleSidebar]);

  if (!panel) {
    const closeIfOpen = () => {
      if (useMarkdownEditor.getState().sidebarOpen) toggleSidebar();
    };
    if (!isMobile) {
      if (!open) return null;
      return (
        <aside
          aria-label="Files"
          className="hidden w-64 shrink-0 flex-col border-r bg-muted/40 md:flex"
        >
          <PageFilesPanel
            sheet={false}
            onSelect={onSelect}
            onDelete={onDelete}
            onNewFile={onNewFile}
            onPickFile={onPickFile}
          />
        </aside>
      );
    }

    return (
      <Sheet
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closeIfOpen();
        }}
      >
        <SheetContent
          ref={sheetRef}
          side="left"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            const root = sheetRef.current;
            const target = root?.querySelector<HTMLElement>("[aria-current='true']")
              ?? root?.querySelector<HTMLElement>("[aria-label='Close files']");
            if (!target) return;
            event.preventDefault();
            target.focus();
          }}
          onCloseAutoFocus={(event) => {
            // The drawer is opened from the toolbar, not a SheetTrigger, so Radix has no
            // trigger to return focus to.
            const toggle = document.querySelector<HTMLElement>(
              "section[aria-label='Markdown workspace'] button[aria-label='Show files']",
            );
            if (!toggle) return;
            event.preventDefault();
            toggle.focus();
          }}
          className={cn(
            "flex h-full w-[85vw] max-w-xs flex-col gap-0 bg-card p-0",
            "[&>button:last-child]:hidden",
          )}
        >
          <PageFilesPanel
            sheet
            onSelect={(id) => {
              closeIfOpen();
              onSelect(id);
            }}
            onDelete={onDelete}
            onNewFile={onNewFile && (() => {
              closeIfOpen();
              onNewFile();
            })}
            onPickFile={onPickFile && (() => {
              closeIfOpen();
              onPickFile();
            })}
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <>
      {open && !isMobile && (
        <div className="hidden min-w-0 font-mono md:block">
          <div className="mb-3 flex items-center justify-between px-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent
            </h2>
            <span className="text-xs tabular-nums text-muted-foreground/70">
              {files.length}/{MAX_FILES}
            </span>
          </div>
          <FileList onSelect={onSelect} onDelete={onDelete} />
        </div>
      )}

      {isMobile && (
        <Sheet
          open={open}
          onOpenChange={(o) => {
            if (!o) toggleSidebar();
          }}
        >
          <SheetContent
            side="left"
            className={cn(
              "w-72 max-w-[calc(100%-1rem)] overflow-y-auto overscroll-contain p-0 font-mono",
            )}
          >
            <SheetHeader className="border-b px-4 py-3 pr-14">
              <SheetTitle className="text-sm">
                Recent files ({files.length}/{MAX_FILES})
              </SheetTitle>
            </SheetHeader>
            <div className="p-2">
              <FileList onSelect={onSelect} onDelete={onDelete} />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}
