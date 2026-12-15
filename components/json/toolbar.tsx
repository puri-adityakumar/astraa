"use client";

import { Copy, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export const WEB_ACTIONS = [
  { command: "fmt", label: "Format", shortcut: "Ctrl/⌘ + S", key: "F1" },
  { command: "min", label: "Minify", shortcut: "Ctrl/⌘ + M", key: "F2" },
  { command: "sort", label: "Sort keys", shortcut: "Ctrl/⌘ + K" },
  { command: "copy", label: "Copy", Icon: Copy },
  { command: "download", label: "Download", Icon: Download },
  { command: "upload", label: "Upload", Icon: Upload },
];

export function Toolbar() {
  return (
    <div role="group" aria-label="JSON document actions" className="flex flex-wrap gap-2">
      {WEB_ACTIONS.map(({ command, label, Icon, shortcut, key }) => (
        <Button
          key={command}
          type="submit"
          form="json-commands"
          value={command}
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
