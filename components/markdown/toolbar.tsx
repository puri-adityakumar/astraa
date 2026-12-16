"use client";

import { useId, type Ref } from "react";
import { Content } from "@radix-ui/react-dropdown-menu";
import {
  Download, Edit, Eye, FileText, Maximize2, Minimize2, PanelLeft, Save, Upload,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Mode } from "@/lib/stores/markdown-editor";

type ToolbarProps = {
  panel: boolean;
  name: string;
  mode: Mode;
  dirty: boolean;
  sidebarOpen: boolean;
  fullscreen: boolean;
  fullscreenButtonRef: Ref<HTMLButtonElement>;
  onToggleSidebar: () => void;
  onPickFile: () => void;
  onToggleMode: (focusEditor: boolean) => void;
  onSave: () => void;
  onExportMd: () => void;
  onExportHtml: () => void;
  onExportPdf: () => void;
  onEnterFullscreen: (trigger: HTMLElement) => void;
  onExitFullscreen: () => void;
};

export function Toolbar({
  panel, name, mode, dirty, sidebarOpen, fullscreen, fullscreenButtonRef, onToggleSidebar,
  onPickFile, onToggleMode, onSave, onExportMd, onExportHtml, onExportPdf,
  onEnterFullscreen, onExitFullscreen,
}: ToolbarProps) {
  const exportHintId = useId();
  const editing = mode === "edit";
  const action = cn(
    "h-11 gap-1 px-1.5 text-xs sm:gap-1.5 sm:px-3",
    panel && "hover:bg-term-surface2 hover:text-term-fg",
  );
  const icon = "size-3.5 shrink-0";

  return (
    <header
      className={cn(
        "shrink-0 rounded-t-[inherit] print:hidden",
        panel
          ? "border-b border-term-surface2 bg-term-surface font-mono text-term-fg"
          : "border-b bg-background",
        !panel && !fullscreen && "sticky top-24 z-30",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center gap-2 border-b px-2 sm:gap-3 sm:px-4",
          panel ? "border-term-surface2" : "py-1",
        )}
      >
        {panel ? (
          <span className="shrink-0 text-xs text-term-muted">
            {editing ? "EDIT" : "VIEW"}
          </span>
        ) : (
          <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium" title={name}>{name}</span>
        <Button
          ref={fullscreenButtonRef}
          variant={fullscreen ? "secondary" : "ghost"}
          size="sm"
          aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
          onClick={(e) => {
            if (fullscreen) onExitFullscreen();
            else onEnterFullscreen(e.currentTarget);
          }}
          title={fullscreen ? "Exit full screen (Esc)" : "Full screen"}
          className={cn(action, "shrink-0")}
        >
          {fullscreen
            ? <Minimize2 className={icon} aria-hidden />
            : <Maximize2 className={icon} aria-hidden />}
          {fullscreen ? "Exit" : panel ? "full screen" : "Full screen"}
        </Button>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-x-2 px-1.5 sm:px-3",
          !panel && "py-1",
        )}
      >
        <div className="flex items-center gap-0.5">
          {!fullscreen && (
            <Button
              variant="ghost"
              size="sm"
              aria-label="Toggle recent files"
              aria-expanded={sidebarOpen}
              onClick={onToggleSidebar}
              className={action}
            >
              <PanelLeft className={icon} aria-hidden />
              {panel ? "files" : "Recent"}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label="Upload markdown file"
            onClick={onPickFile}
            className={action}
          >
            <Upload className={icon} aria-hidden />
            {panel ? "upload" : "Upload"}
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Export" className={action}>
                <Download className={icon} aria-hidden />
                {panel ? "export" : "Export"}
              </Button>
            </DropdownMenuTrigger>
            <Content
              align="end"
              sideOffset={4}
              aria-describedby={editing ? exportHintId : undefined}
              className={cn(
                "z-50 min-w-40 rounded-md border p-1",
                "bg-popover text-popover-foreground shadow-md",
              )}
            >
              <DropdownMenuItem className="min-h-touch" onSelect={onExportMd}>
                Export as .md
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-touch" onSelect={onExportHtml} disabled={editing}>
                Export as .html
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-touch" onSelect={onExportPdf} disabled={editing}>
                Print → PDF
              </DropdownMenuItem>
              {editing && (
                <p id={exportHintId} className="px-2 py-1 text-xs text-muted-foreground">
                  Switch to view to export rendered content.
                </p>
              )}
            </Content>
          </DropdownMenu>
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <Button
            variant={editing ? "ghost" : "secondary"}
            size="sm"
            aria-label={editing ? "Switch to view" : "Switch to edit"}
            onClick={(e) => onToggleMode(e.detail === 0)}
            className={action}
          >
            {editing ? <Eye className={icon} aria-hidden /> : <Edit className={icon} aria-hidden />}
            {editing ? (panel ? "view" : "View") : (panel ? "edit" : "Edit")}
          </Button>
          {editing && (
            <Button
              variant="default"
              size="sm"
              onClick={onSave}
              disabled={!dirty}
              className={action}
            >
              <Save className={icon} aria-hidden />
              {panel ? "save" : "Save"}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
