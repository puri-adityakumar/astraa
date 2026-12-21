"use client";

import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WebActionButton } from "./web-action-button";

export function ResultActions({
  panel, label, disabled, onCopy, onDownload,
}: {
  panel: boolean;
  label: string;
  disabled: boolean;
  onCopy: () => void;
  onDownload: () => void;
}) {
  if (panel) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={onCopy} disabled={disabled}>
          <Copy className="mr-2 h-4 w-4" aria-hidden /> Copy
        </Button>
        <Button variant="outline" size="sm" onClick={onDownload} disabled={disabled}>
          <Download className="mr-2 h-4 w-4" aria-hidden /> Download
        </Button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`${label} result actions`} className="flex justify-end gap-1">
      <WebActionButton
        icon={Copy}
        label={`Copy ${label} output`}
        disabled={disabled}
        onClick={onCopy}
      />
      <WebActionButton
        icon={Download}
        label={`Download ${label} output`}
        disabled={disabled}
        onClick={onDownload}
      />
    </div>
  );
}
