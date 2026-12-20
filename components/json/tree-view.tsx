"use client";

import { useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { TreeRow as TreeRowComponent } from "./tree/tree-row";
import { documentState, useJsonEditor } from "@/lib/stores/json-editor";
import { flatten } from "@/lib/json/flatten";
import { joinPath } from "@/lib/json/paths";
import { copyToClipboard } from "@/lib/clipboard";

export function TreeView({ className }: { className?: string }) {
  const parsedValue = useJsonEditor((s) => s.parsedValue);
  const state = useJsonEditor(documentState);
  const parsing = state === "pending";
  const treeRevision = useJsonEditor((s) => s.treeRevision);
  const expanded = useJsonEditor((s) => s.expanded);
  const togglePath = useJsonEditor((s) => s.togglePath);
  const applyPatchAt = useJsonEditor((s) => s.applyPatchAt);
  const { toast } = useToast();

  const expandedSet = useMemo(() => new Set(expanded), [expanded]);
  const rows = useMemo(
    () => flatten(parsedValue, expandedSet),
    [parsedValue, expandedSet],
  );

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 32,
    overscan: 16,
  });

  if (state === "invalid" || state === "empty" || (parsing && parsedValue === null)) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        {parsing
          ? "Parsing…"
          : state === "empty"
            ? "Paste JSON in Text or upload a file to see the tree."
            : "JSON is invalid. Switch to Text to fix it, then come back."}
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      role="tree"
      aria-busy={parsing}
      inert={parsing}
      className={cn(
        "h-full max-h-[60dvh] min-h-[240px] overflow-auto rounded-md border bg-background",
        className,
      )}
    >
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((vi) => {
          const row = rows[vi.index];
          if (!row) return null;
          return (
            <div
              key={vi.key}
              data-index={vi.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${vi.start}px)`,
              }}
            >
              <TreeRowComponent
                key={`${treeRevision}:${row.path}`}
                row={row}
                onToggle={togglePath}
                onCopyPath={async (p) => {
                  const result = await copyToClipboard(p);
                  toast(
                    result.success
                      ? { title: "Path copied", description: p || "root" }
                      : {
                          title: "Copy failed",
                          description: result.error,
                          variant: "destructive",
                        },
                  );
                }}
                onEditSave={(p, value) => applyPatchAt(p, "set", value)}
                onAddChild={(p, key, value) => {
                  if (key === null) {
                    applyPatchAt(p, "add", value);
                  } else {
                    applyPatchAt(joinPath(p, key), "add", value);
                  }
                }}
                onRemove={(p) => applyPatchAt(p, "remove")}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
