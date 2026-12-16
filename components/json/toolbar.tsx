"use client";

import { useRef } from "react";
import { Copy, Download, Ellipsis, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const WEB_ACTIONS = [
  { command: "fmt", label: "Format", shortcut: "Ctrl/⌘ + S", key: "F1" },
  { command: "min", label: "Minify", shortcut: "Ctrl/⌘ + M", key: "F2" },
  { command: "sort", label: "Sort keys", shortcut: "Ctrl/⌘ + K" },
  { command: "copy", label: "Copy", Icon: Copy },
  { command: "download", label: "Download", Icon: Download },
  { command: "upload", label: "Upload", Icon: Upload },
];

export function Toolbar({ run }: { run: (command: string) => void }) {
  return (
    <div role="group" aria-label="JSON document actions" className="hidden flex-wrap gap-2 lg:flex">
      {WEB_ACTIONS.map(({ command, label, Icon, shortcut, key }) => (
        <Button
          key={command}
          type="button"
          onClick={() => run(command)}
          title={shortcut ? `${label} (${shortcut})` : `${label} JSON`}
          variant={command === "fmt" ? "default" : "outline"}
          className="min-h-touch gap-1.5 rounded-lg px-2 !text-sm xs:px-4 sm:!text-base"
        >
          {Icon && <Icon aria-hidden className="hidden xs:block" />}
          {key && (
            <kbd aria-hidden className="hidden rounded border px-1 text-xs lg:block">
              {key}
            </kbd>
          )}
          {label}
        </Button>
      ))}
    </div>
  );
}

export function CompactToolbar({
  run,
  openCommands,
  showPanes,
  textView,
}: {
  run: (command: string) => void;
  openCommands: (trigger: HTMLElement) => void;
  showPanes: boolean;
  textView: boolean;
}) {
  const more = useRef<HTMLButtonElement>(null);
  const openAfterMenu = useRef(false);
  const actions = [
    ...WEB_ACTIONS.filter(({ command }) => !textView || (command !== "fmt" && command !== "copy")),
    { command: "validate", label: "Validate" },
    { command: "repair", label: "Repair" },
    ...(showPanes ? [{ command: "panes", label: "Toggle tree pane" }] : []),
  ];
  return (
    <div role="group" aria-label="JSON document actions" className="ml-auto flex gap-1 lg:hidden">
      {textView && (
        <>
          <Button type="button" className="min-h-touch px-2 xs:px-3" onClick={() => run("fmt")}>
            Format
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-label="Copy"
            className="min-h-touch min-w-touch px-2 xs:px-3"
            onClick={() => run("copy")}
          >
            <Copy aria-hidden className="min-[375px]:hidden" />
            <span className="hidden min-[375px]:inline">Copy</span>
          </Button>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={more}
            type="button"
            variant="outline"
            aria-label="More JSON actions"
            className="min-h-touch min-w-touch gap-1 px-2"
          >
            <Ellipsis aria-hidden />
            <span className="hidden min-[380px]:inline">More</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-44 overflow-y-auto motion-reduce:animate-none"
          onCloseAutoFocus={(event) => {
            if (!openAfterMenu.current) return;
            openAfterMenu.current = false;
            const trigger = more.current;
            if (!trigger) return;
            event.preventDefault();
            openCommands(trigger);
          }}
        >
          {actions.map(({ command, label }) => (
            <DropdownMenuItem key={command} className="min-h-touch" onSelect={() => run(command)}>
              {command === "copy" || command === "fmt" ? `${label} JSON` : label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-touch"
            onSelect={() => { openAfterMenu.current = true; }}
          >
            Command line…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
