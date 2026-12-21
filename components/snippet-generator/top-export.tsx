"use client";

import { ChevronDown, Copy, Download, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExportActions } from "@/lib/snippet-generator/use-export-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ExportSizeProvider } from "@/lib/snippet-generator/use-export-actions";

type Props = {
  getNode: () => HTMLElement | null;
  getExportSize?: ExportSizeProvider | undefined;
  getLayoutWidth?: (() => number) | undefined;
  compact?: boolean;
  preparing?: boolean;
};

export function TopExport({ getNode, getExportSize, getLayoutWidth, compact, preparing = false }: Props) {
  const { pending, doDownload, doCopy, clipboardSupported } = useExportActions(
    getNode,
    getExportSize,
    getLayoutWidth,
  );
  const busy = pending !== null || preparing;
  const target = "min-h-touch min-w-touch";

  return (
    <div
      role="group"
      aria-label="Image export"
      aria-busy={busy}
      className={cn("inline-flex items-center gap-1", compact && "font-mono")}
    >
      {clipboardSupported && (
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Copy PNG"
              onClick={doCopy}
              disabled={busy}
              className={target}
            >
              {pending === "copy"
                ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
                : <Copy aria-hidden />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy PNG</TooltipContent>
        </Tooltip>
      )}
      <div className="inline-flex rounded-md shadow-sm">
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="default"
              aria-label="Download PNG 2×"
              onClick={() => doDownload(2)}
              disabled={busy}
              className={cn(
                target, "gap-1.5 rounded-r-none border-r border-primary-foreground/20 px-2.5",
                compact && "text-xs",
              )}
            >
              {pending === "2x"
                ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
                : <Download aria-hidden />}
              <span className="hidden min-[375px]:inline
                [@media(orientation:landscape)_and_(max-height:480px)]:hidden">PNG</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Download PNG 2×</TooltipContent>
        </Tooltip>
        <DropdownMenu>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  disabled={busy}
                  className={cn(target, "rounded-l-none")}
                  aria-label="More export options"
                >
                  {pending === "1x"
                    ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
                    : <ChevronDown aria-hidden />}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>Export sizes</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem
              onSelect={() => doDownload(2)}
              disabled={busy}
              className="min-h-touch"
            >
              <Download className="mr-2 size-4" aria-hidden />
              Download PNG 2×
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => doDownload(1)}
              disabled={busy}
              className="min-h-touch"
            >
              <Download className="mr-2 size-4" aria-hidden />
              Download PNG 1×
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
