"use client";

import { useId, type Ref } from "react";
import { Content } from "@radix-ui/react-dropdown-menu";
import {
  ChevronDown, Download, Edit, Eye, FileCode2, FileText, Maximize2, Minimize2, PanelLeft,
  PanelLeftClose, PanelLeftOpen, PenLine, Printer, Save, Upload, type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Mode } from "@/lib/stores/markdown-editor";
import { IconTip } from "./icon-tip";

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

type ExportOption = {
  icon: LucideIcon;
  title: string;
  ext: string;
  description: string;
  onSelect: () => void;
  disabled: boolean;
};

const MODES = [
  { value: "edit", label: "Edit", Icon: PenLine },
  { value: "view", label: "View", Icon: Eye },
] as const;

function PageExportMenu({
  editing,
  onExportMd,
  onExportHtml,
  onExportPdf,
}: {
  editing: boolean;
  onExportMd: () => void;
  onExportHtml: () => void;
  onExportPdf: () => void;
}) {
  const hintId = useId();
  const options: ExportOption[] = [
    {
      icon: FileText,
      title: "Markdown",
      ext: ".md",
      description: "The source text, as written",
      onSelect: onExportMd,
      disabled: false,
    },
    {
      icon: FileCode2,
      title: "Web page",
      ext: ".html",
      description: "Rendered and ready for a browser",
      onSelect: onExportHtml,
      disabled: editing,
    },
    {
      icon: Printer,
      title: "PDF",
      ext: ".pdf",
      description: "Opens the print dialog",
      onSelect: onExportPdf,
      disabled: editing,
    },
  ];

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label="Export"
          className={cn(
            "h-11 shrink-0 gap-1 rounded-lg px-2.5 text-muted-foreground",
            "hover:bg-muted hover:text-foreground",
            "data-[state=open]:bg-muted data-[state=open]:text-foreground",
          )}
        >
          <Download className="size-4 shrink-0" aria-hidden />
          <ChevronDown className="hidden size-3 shrink-0 opacity-70 sm:block" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <Content
        align="end"
        sideOffset={8}
        collisionPadding={12}
        aria-describedby={editing ? hintId : undefined}
        className={cn(
          "z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border p-1.5",
          "bg-popover text-popover-foreground shadow-lg",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[side=bottom]:slide-in-from-top-2",
        )}
      >
        <DropdownMenuLabel className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted-foreground">
          Export as
        </DropdownMenuLabel>
        {options.map(({ icon: Icon, title, ext, description, onSelect, disabled }) => (
          <DropdownMenuItem
            key={ext}
            onSelect={onSelect}
            disabled={disabled}
            className={cn(
              "min-h-touch gap-3 rounded-lg px-2.5 py-2",
              "focus:bg-muted focus:text-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                "bg-background text-muted-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                {title}
                <span
                  className={cn(
                    "rounded bg-muted px-1.5 py-px font-mono text-[10px] font-normal",
                    "text-muted-foreground",
                  )}
                >
                  {ext}
                </span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">{description}</span>
            </span>
          </DropdownMenuItem>
        ))}
        {editing && (
          <p
            id={hintId}
            className={cn(
              "mx-1 mb-0.5 mt-1.5 flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2",
              "text-xs text-muted-foreground",
            )}
          >
            <Eye className="size-3.5 shrink-0" aria-hidden />
            Switch to View to export HTML or PDF.
          </p>
        )}
      </Content>
    </DropdownMenu>
  );
}

export function Toolbar({
  panel, name, mode, dirty, sidebarOpen, fullscreen, fullscreenButtonRef, onToggleSidebar,
  onPickFile, onToggleMode, onSave, onExportMd, onExportHtml, onExportPdf,
  onEnterFullscreen, onExitFullscreen,
}: ToolbarProps) {
  const exportHintId = useId();
  const editing = mode === "edit";
  const icon = "size-3.5 shrink-0";

  if (!panel) {
    const iconButton = cn(
      "size-11 shrink-0 rounded-lg text-muted-foreground",
      "hover:bg-muted hover:text-foreground",
    );
    const filesLabel = sidebarOpen ? "Hide files" : "Show files";
    const fullscreenLabel = fullscreen ? "Exit full screen" : "Enter full screen";

    return (
      <header
        className={cn(
          "flex h-14 shrink-0 items-center gap-1 border-b px-1.5 print:hidden",
          "sm:gap-1.5 sm:px-2",
        )}
      >
        {!fullscreen && (
          <IconTip label={filesLabel}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={filesLabel}
              aria-expanded={sidebarOpen}
              onClick={onToggleSidebar}
              className={cn(iconButton, sidebarOpen && "bg-muted text-foreground")}
            >
              {sidebarOpen
                ? <PanelLeftClose className="size-4" aria-hidden />
                : <PanelLeftOpen className="size-4" aria-hidden />}
            </Button>
          </IconTip>
        )}

        <div className="flex min-w-0 flex-1 items-center gap-2 px-1.5">
          <FileText className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden />
          <span className="truncate text-sm font-semibold text-foreground" title={name}>
            {name}
          </span>
          {dirty && (
            <span className="flex shrink-0 items-center" title="Unsaved changes">
              <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
              <span className="sr-only">Unsaved changes</span>
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label="Mode"
          className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg bg-muted p-1"
        >
          {MODES.map(({ value, label, Icon }) => {
            const active = mode === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                data-mode-segment={value}
                onClick={(e) => {
                  if (!active) onToggleMode(e.detail === 0);
                }}
                className={cn(
                  "relative flex h-8 min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5",
                  "text-xs font-semibold transition-colors",
                  "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span className="sr-only sm:not-sr-only">{label}</span>
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-0.5 hidden h-6 w-px shrink-0 bg-border sm:block" />

        {editing && (
          <IconTip label="Save (Ctrl/⌘+S)">
            <Button
              variant={dirty ? "default" : "ghost"}
              size="icon"
              aria-label="Save"
              onClick={onSave}
              disabled={!dirty}
              className={cn("size-11 shrink-0 rounded-lg", !dirty && "text-muted-foreground")}
            >
              <Save className="size-4" aria-hidden />
            </Button>
          </IconTip>
        )}

        <PageExportMenu
          editing={editing}
          onExportMd={onExportMd}
          onExportHtml={onExportHtml}
          onExportPdf={onExportPdf}
        />

        <IconTip label={fullscreen ? "Exit full screen (Esc)" : "Full screen"}>
          <Button
            ref={fullscreenButtonRef}
            variant="ghost"
            size="icon"
            aria-label={fullscreenLabel}
            onClick={(e) => {
              if (fullscreen) onExitFullscreen();
              else onEnterFullscreen(e.currentTarget);
            }}
            className={cn(iconButton, fullscreen && "bg-muted text-foreground")}
          >
            {fullscreen
              ? <Minimize2 className="size-4" aria-hidden />
              : <Maximize2 className="size-4" aria-hidden />}
          </Button>
        </IconTip>
      </header>
    );
  }

  const action = cn(
    "h-11 gap-1 px-1.5 text-xs sm:gap-1.5 sm:px-3",
    "hover:bg-term-surface2 hover:text-term-fg",
  );

  return (
    <header
      className={cn(
        "shrink-0 rounded-t-[inherit] print:hidden",
        "border-b border-term-surface2 bg-term-surface font-mono text-term-fg",
      )}
    >
      <div className="flex min-w-0 items-center gap-2 border-b border-term-surface2 px-2 sm:gap-3 sm:px-4">
        <span className="shrink-0 text-xs text-term-muted">
          {editing ? "EDIT" : "VIEW"}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={name}>{name}</span>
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
          {fullscreen ? "Exit" : "full screen"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-2 px-1.5 sm:px-3">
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
              files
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
            upload
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Export" className={action}>
                <Download className={icon} aria-hidden />
                <span>export</span>
              </Button>
            </DropdownMenuTrigger>
            <Content
              align="end"
              sideOffset={6}
              aria-describedby={editing ? exportHintId : undefined}
              className={cn(
                "z-50 min-w-44 rounded-lg border p-1",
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
            {editing ? "view" : "edit"}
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
              save
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
