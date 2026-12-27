"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  COMPARE_SIZE_ERROR,
  MAX_COMPARE_BYTES,
  MAX_COMPARE_PATH,
  compareJson,
  displayPointer,
  parseCompareInput,
  type Comparison,
} from "@/lib/json/compare";
import { validateFile } from "@/lib/json/validators";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CompareEditor } from "./compare-editor";

const STATUS_COLOR = {
  added: "text-[color:color-mix(in_srgb,hsl(var(--success))_75%,hsl(var(--foreground)))]",
  removed: "text-[color:color-mix(in_srgb,hsl(var(--destructive)),hsl(var(--foreground)))]",
  changed: "text-primary",
};

function Differences({ result }: { result: Comparison }) {
  const { counts, rows, shortened, longPaths } = result;
  const total = counts.added + counts.removed + counts.changed;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1" role="status">
        <h3 className="text-sm font-semibold md:text-base">
          {total === 0 ? "No differences" : `${total} difference${total === 1 ? "" : "s"}`}
        </h3>
        {total > 0 && (
          <div className="flex flex-wrap gap-x-3 font-mono text-xs md:mr-auto">
            <span className={STATUS_COLOR.changed}>{counts.changed} changed</span>
            <span className={STATUS_COLOR.added}>{counts.added} added</span>
            <span className={STATUS_COLOR.removed}>{counts.removed} removed</span>
          </div>
        )}
        <span className="hidden font-mono text-xs text-muted-foreground lg:inline">
          Object key order ignored
        </span>
        {total > rows.length && (
          <p className="basis-full text-sm">
            Showing {rows.length} of {total} differences.
            {longPaths && ` Paths longer than ${MAX_COMPARE_PATH} characters are omitted.`}
          </p>
        )}
        {shortened && (
          <p className="basis-full text-sm">Long values are shortened with …</p>
        )}
      </div>
      {rows.length > 0 && (
        <div
          className={cn(
            "max-h-[50dvh] overflow-auto rounded-md border bg-background px-2 md:px-4 md:pb-1",
            "[scrollbar-width:thin] focus-visible:outline focus-visible:outline-2",
          )}
          tabIndex={0}
          role="region"
          aria-label="JSON differences"
        >
          <table
            className={cn(
              "w-full table-fixed text-left font-mono text-xs leading-relaxed md:text-[15px]",
              "[&_th]:py-3 [&_th]:font-normal [&_td]:py-3 [&_td]:align-top",
              "[&_td]:whitespace-pre-wrap [&_td]:[overflow-wrap:anywhere]",
              "[&_tr>*:not(:last-child)]:pr-2",
            )}
          >
            <thead className="sticky top-0 bg-background text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-[30%]">Path</th>
                <th scope="col">Before → After</th>
                <th scope="col" className="w-16 md:w-[28%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ path, before, after, status }) => (
                <tr key={path} className="border-t">
                  <td>{displayPointer(path)}</td>
                  <td>
                    <bdi>{before ?? "—"}</bdi> → <bdi>{after ?? "—"}</bdi>
                  </td>
                  <td className={cn("capitalize", STATUS_COLOR[status])}>{status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CompareView(): React.JSX.Element {
  const current = useJsonEditor((s) => s.draftReady ? s.text : null);
  const [other, setOther] = useState("");
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pendingFile = useRef<File | null>(null);
  const deferred = useDeferredValue(other);
  const baseline = useMemo(() => current === null ? null : parseCompareInput(current), [current]);
  const second = useMemo(() => deferred === "" ? null : parseCompareInput(deferred), [deferred]);
  const result = useMemo(() =>
    baseline && "value" in baseline && second && "value" in second
      ? compareJson(baseline.value, second.value)
      : null, [baseline, second]);

  const change = useCallback((text: string) => {
    pendingFile.current = null;
    setReading(false);
    setFileError("");
    setOther(text);
  }, []);

  const tooLarge = useCallback(() => {
    pendingFile.current = null;
    setReading(false);
    setFileError(COMPARE_SIZE_ERROR);
  }, []);

  const openFile = useCallback(async (file: File) => {
    if (file.size > MAX_COMPARE_BYTES) return tooLarge();
    if (!validateFile(file).ok) {
      pendingFile.current = null;
      setReading(false);
      setFileError("Choose a JSON or plain text file.");
      return;
    }
    pendingFile.current = file;
    setFileError("");
    setReading(true);
    try {
      const buffer = await file.arrayBuffer();
      if (pendingFile.current !== file) return;
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      if (!text.trim()) {
        setFileError("The file is empty. Choose a file containing JSON.");
        return;
      }
      change(text);
    } catch {
      if (pendingFile.current === file) setFileError("Could not read the file as UTF-8.");
    } finally {
      if (pendingFile.current === file) setReading(false);
    }
  }, [change, tooLarge]);

  useEffect(() => {
    const handleFile = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.stopPropagation();
      const file = event.dataTransfer.files[0];
      if (event.type === "drop" && file) void openFile(file);
    };
    const events = ["dragenter", "dragover", "drop"] as const;
    for (const name of events) window.addEventListener(name, handleFile, true);
    return () => {
      pendingFile.current = null;
      for (const name of events) window.removeEventListener(name, handleFile, true);
    };
  }, [openFile]);

  if (current === null || !baseline) return <p role="status">Loading draft…</p>;
  const pending = other !== deferred || reading;
  const currentError = "error" in baseline ? baseline.error : "";
  const otherError = fileError || (!pending && second && "error" in second ? second.error : "");

  return (
    <div className="space-y-3 md:space-y-4">
      <div className="grid gap-x-4 md:grid-cols-2">
        <div className="min-w-0">
          <div className="flex min-h-touch items-center justify-between gap-1">
            <h3 className="text-sm font-semibold md:text-base">Current JSON</h3>
            <span className="font-mono text-xs text-muted-foreground">Read only</span>
          </div>
          {currentError === COMPARE_SIZE_ERROR ? (
            <p className="rounded-md border p-3 text-sm">Document too large to preview.</p>
          ) : (
            <CompareEditor value={current} />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex min-h-touch items-center justify-between gap-1">
            <h3 className="text-sm font-semibold md:text-base">Compare with</h3>
            <Button
              type="button"
              variant="link"
              className="min-h-touch px-0"
              onClick={() => fileInput.current?.click()}
            >
              Open file
            </Button>
            <input
              type="file"
              className="hidden"
              accept=".json,application/json,text/plain"
              ref={fileInput}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void openFile(file);
              }}
            />
          </div>
          <CompareEditor value={other} onChange={change} onLimit={tooLarge} />
        </div>
      </div>
      {currentError || otherError ? (
        <div role="status" className={cn("space-y-1 text-sm", STATUS_COLOR.removed)}>
          {currentError && <p>Current JSON: {currentError} Edit in Text.</p>}
          {otherError && <p>Compare with: {otherError}</p>}
        </div>
      ) : pending ? (
        <p role="status" className="text-sm text-muted-foreground">Comparing…</p>
      ) : result ? (
        <Differences result={result} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Up to 1 MiB per document. Object key order is ignored. Array order matters.
          The second document clears when you leave Compare.
        </p>
      )}
    </div>
  );
}
