"use client";

import { useRef } from "react";
import { Copy, Download, Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WebActionButton } from "./web-action-button";

const DOCUMENT_ACTIONS = [
  {
    command: "min",
    label: "Minify",
    shortcut: "Ctrl/⌘ + M",
    keys: "Control+M Meta+M",
    key: "F2",
  },
  { command: "sort", label: "Sort keys", shortcut: "Ctrl/⌘ + K", keys: "Control+K Meta+K" },
  { command: "validate", label: "Validate", key: "F3" },
  { command: "repair", label: "Repair" },
];

const VIEW_ACTIONS = [
  { command: "tree", label: "Show tree", key: "F4" },
  { command: "compare", label: "Compare JSON" },
  { command: "gen ts", label: "Generate TypeScript", key: "F8" },
  { command: "conv yaml", label: "Convert to YAML", key: "F9" },
  { command: "conv md", label: "Convert to Markdown" },
];

export function Toolbar({
  run,
  openCommands,
  showPanes,
  panesOpen,
  textView,
  comparing,
  invalid,
  desktop,
}: {
  run: (command: string) => void;
  openCommands: (trigger: HTMLElement) => void;
  showPanes: boolean;
  panesOpen: boolean;
  textView: boolean;
  comparing: boolean;
  invalid: boolean;
  desktop: boolean;
}) {
  const more = useRef<HTMLButtonElement>(null);
  const openAfterMenu = useRef(false);
  const formatShortcut = desktop ? "Ctrl/⌘ + S or F1" : "Ctrl/⌘ + S";
  const suggestRepair = textView && invalid;
  if (comparing) {
    return (
      <div role="group" aria-label="JSON document actions" className="ml-auto flex gap-1.5">
        <Button
          id="json-command-input"
          type="button"
          variant="outline"
          className="min-h-touch px-2.5"
          aria-haspopup="dialog"
          onClick={(event) => openCommands(event.currentTarget)}
        >
          Commands
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="More JSON actions"
              className="min-h-touch min-w-touch"
            >
              <Ellipsis aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="motion-reduce:animate-none">
            <DropdownMenuItem className="min-h-touch" onSelect={() => run("copy")}>
              Copy current JSON
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-touch" onSelect={() => run("download")}>
              Download current JSON
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
  const upload = (
    <span className="flex flex-col">
      <span>Upload JSON</span>
      <span className="text-xs text-muted-foreground">Or drop a .json file (up to 50 MB)</span>
    </span>
  );

  return (
    <div role="group" aria-label="JSON document actions" className="ml-auto flex shrink-0 gap-1">
      {textView && (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                aria-keyshortcuts={suggestRepair ? undefined
                  : `Control+S Meta+S${desktop ? " F1" : ""}`}
                className="min-h-touch px-3"
                onClick={() => run(suggestRepair ? "repair" : "fmt")}
              >
                {suggestRepair ? "Repair" : "Format"}
              </Button>
            </TooltipTrigger>
            <TooltipContent className="motion-reduce:animate-none">
              {suggestRepair ? "Repair invalid JSON" : `Format JSON (${formatShortcut})`}
            </TooltipContent>
          </Tooltip>
      )}
      <WebActionButton icon={Copy} label="Copy JSON" onClick={() => run("copy")} />
      {textView && (
          <WebActionButton
            icon={Download}
            label="Download JSON"
            className="hidden lg:inline-flex"
            onClick={() => run("download")}
          />
      )}
      <DropdownMenu>
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                ref={more}
                type="button"
                variant="outline"
                size="icon"
                aria-label="More JSON actions"
                className="min-h-touch min-w-touch"
              >
                <Ellipsis aria-hidden />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent className="motion-reduce:animate-none">More JSON actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="end"
          className={`
            max-h-[var(--radix-dropdown-menu-content-available-height)]
            min-w-60 overflow-y-auto motion-reduce:animate-none
          `}
          onCloseAutoFocus={(event) => {
            if (!openAfterMenu.current) return;
            openAfterMenu.current = false;
            const trigger = more.current;
            if (!trigger) return;
            event.preventDefault();
            openCommands(trigger);
          }}
        >
          {(!textView || suggestRepair) && (
            <DropdownMenuItem
              className="min-h-touch"
              aria-keyshortcuts={`Control+S Meta+S${desktop ? " F1" : ""}`}
              onSelect={() => run("fmt")}
            >
              Format JSON
              <kbd aria-hidden className="ml-auto pl-3 text-xs">{formatShortcut}</kbd>
            </DropdownMenuItem>
          )}
          {DOCUMENT_ACTIONS.map(({ command, label, shortcut, keys, key }) => {
            if (suggestRepair && command === "repair") return null;
            const activeKeys = [keys, desktop ? key : undefined].filter(Boolean).join(" ");
            const hint = [shortcut, desktop ? key : undefined].filter(Boolean).join(" · ");
            return (
              <DropdownMenuItem
                key={command}
                className="min-h-touch"
                aria-keyshortcuts={activeKeys || undefined}
                onSelect={() => run(command)}
              >
                {label}
                {hint && <kbd aria-hidden className="ml-auto pl-3 text-xs">{hint}</kbd>}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuSeparator />
          {(!textView || !desktop) && (
            <DropdownMenuItem className="min-h-touch" onSelect={() => run("download")}>
              Download JSON
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-touch" onSelect={() => run("upload")}>
            {upload}
          </DropdownMenuItem>
          {(showPanes || desktop) && <DropdownMenuSeparator />}
          {showPanes && (
            <DropdownMenuCheckboxItem
              className="min-h-touch"
              checked={panesOpen}
              aria-controls="json-tree-pane"
              onSelect={() => run("panes")}
            >
              Show tree pane
            </DropdownMenuCheckboxItem>
          )}
          {desktop && VIEW_ACTIONS.map(({ command, label, key }) => (
            <DropdownMenuItem
              key={command}
              className="min-h-touch"
              aria-keyshortcuts={key}
              onSelect={() => run(command)}
            >
              {label}
              {key && <kbd aria-hidden className="ml-auto pl-3 text-xs">{key}</kbd>}
            </DropdownMenuItem>
          ))}
          {!desktop && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="min-h-touch"
                onSelect={() => { openAfterMenu.current = true; }}
              >
                Command line…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
