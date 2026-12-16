"use client";

import { ChevronDown, Download, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportActions } from "@/lib/snippet-generator/use-export-actions";
import type { ExportSizeProvider } from "@/lib/snippet-generator/use-export-actions";

type Props = {
  getNode: () => HTMLElement | null;
  getExportSize?: ExportSizeProvider | undefined;
  compact?: boolean;
};

export function TopExport({ getNode, getExportSize, compact }: Props) {
  const { pending, doDownload, doCopy, clipboardSupported } = useExportActions(
    getNode,
    getExportSize,
  );
  const busy = pending !== null;

  return (
    <div className={cn("inline-flex rounded-md shadow-sm", compact && "font-mono")}>
      <Button
        onClick={() => doDownload(2)}
        disabled={busy}
        className={cn(
          "rounded-r-none border-r border-primary-foreground/20",
          compact && "gap-1.5 px-2.5 text-xs",
        )}
      >
        <Download className="size-4" aria-hidden />
        {pending === "2x" ? "Exporting…" : "Export PNG 2×"}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            disabled={busy}
            className="min-w-touch rounded-l-none px-2"
            aria-label="More export options"
          >
            <ChevronDown className="h-4 w-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => doDownload(2)} disabled={busy}>
            <Download className="h-4 w-4 mr-2" aria-hidden />
            Download PNG 2×
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => doDownload(1)} disabled={busy}>
            <Download className="h-4 w-4 mr-2" aria-hidden />
            Download PNG 1×
          </DropdownMenuItem>
          {clipboardSupported && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={doCopy} disabled={busy}>
                <Copy className="h-4 w-4 mr-2" aria-hidden />
                Copy to clipboard
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
