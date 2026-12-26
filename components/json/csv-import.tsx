"use client";

import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { AlertCircle, Table2 } from "lucide-react";
import { previewCsv, replaceWithCsv, type CsvPreview } from "@/lib/json/convert/csv-import";
import { useJsonEditor } from "@/lib/stores/json-editor";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FileDropzone } from "./dropzone-overlay";
import { useJsonTerminal } from "./terminal/json-terminal-context";

function cellText(value: string): string {
  return value.length > 160 ? `${value.slice(0, 160)}…` : value;
}

function PreviewTable({ headers, sample }: Extract<CsvPreview, { ok: true }>): ReactElement {
  const cell = "max-w-72 whitespace-pre-wrap break-words px-2 py-1.5 text-left sm:px-3 sm:py-2.5";
  return (
    <div
      role="region"
      aria-label="CSV preview"
      tabIndex={0}
      className={cn(
        "h-32 overflow-auto rounded-md border bg-background px-1 sm:h-44 sm:px-2",
        "focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <table className="w-full font-mono text-xs sm:text-sm">
        <thead className="sticky top-0 bg-background text-primary">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className={cn(cell, "font-normal")}>
                <span className="line-clamp-2">{cellText(header)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sample.map((row, index) => (
            <tr key={index} className="border-t">
              {headers.map((header) => (
                <td
                  key={header}
                  className={cn(
                    cell, "align-top",
                    "first:text-[color-mix(in_srgb,hsl(var(--success))_70%,currentColor)]",
                  )}
                >
                  {cellText(row[header]!)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type CsvImportProps = { hidden: boolean; onOpen: () => void };

export function CsvImport({ hidden, onOpen }: CsvImportProps): ReactElement {
  const inputId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState<string | File>("");
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const indent = useJsonEditor((s) => s.indent);
  const draftReady = useJsonEditor((s) => s.draftReady);
  const { setLastMessage } = useJsonTerminal();
  const source = typeof input === "string" ? input : preview?.source ?? "";
  const valid = preview?.ok ? preview : null;
  const error = preview && !preview.ok ? preview.error : null;
  const rows = valid ? `${valid.count} ${valid.count === 1 ? "row" : "rows"}` : "";

  useEffect(() => {
    if (!input) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const next = await previewCsv(input, indent);
      if (!cancelled) setPreview(next);
    }, typeof input === "string" ? 150 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [input, indent]);

  const edit = (next: string | File) => {
    setInput(next);
    setPreview(null);
  };

  const openFiles = (files: FileList) => {
    onOpen();
    if (files.length === 1 && files[0]) {
      edit(files[0]);
    } else {
      setInput("");
      setPreview({ ok: false, source: "", error: "Choose one CSV file at a time." });
    }
  };

  const cancel = () => {
    edit("");
    textarea.current?.focus();
  };

  const replace = () => {
    if (!replaceWithCsv(valid)) return;
    setLastMessage(`Imported ${rows} from CSV.`);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("#json-panel-text .cm-content")?.focus();
    });
  };

  return (
    <>
      <FileDropzone title="Drop to preview" hint=".csv file · up to 5 MiB" onFiles={openFiles} />
      <div
        hidden={hidden}
        data-csv-import={hidden ? undefined : ""}
        className="space-y-2"
      >
        <div className="grid min-w-0 gap-2 md:grid-cols-2 md:gap-5">
          <div className="min-w-0 space-y-1.5 sm:space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={inputId} className="text-sm font-semibold">Import CSV</label>
              <input
                ref={picker}
                type="file"
                accept=".csv,text/csv"
                hidden
                onChange={(event) => {
                  const files = event.currentTarget.files;
                  if (files?.length) openFiles(files);
                  event.currentTarget.value = "";
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-touch font-normal"
                onClick={() => picker.current?.click()}
              >
                Open file
              </Button>
            </div>
            <textarea
              ref={textarea}
              id={inputId}
              value={source}
              onChange={(event) => edit(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && /^[smk]$/i.test(event.key)) {
                  event.preventDefault();
                  event.stopPropagation();
                }
              }}
              aria-invalid={!!error}
              aria-describedby={`${inputId}-hint${error ? ` ${inputId}-status` : ""}`}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              placeholder={'sku,item,stock\n007,"Tea, mint",12'}
              wrap="off"
              className={cn(
                "block h-[6.5rem] w-full rounded-md border bg-background p-2.5 font-mono",
                "text-base leading-5 placeholder:text-muted-foreground sm:text-sm",
                "sm:h-44 sm:p-4 sm:leading-6",
                "focus-visible:ring-2 focus-visible:ring-ring",
                error && "border-destructive",
              )}
            />
            <p id={`${inputId}-hint`} className="font-mono text-xs text-muted-foreground">
              Paste or drop a CSV file · 5 MiB max
            </p>
          </div>
          <div className="min-w-0 space-y-1.5 sm:space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 md:min-h-touch">
              <h2 className="text-sm font-semibold">Preview</h2>
              <span role="status" className="font-mono text-xs text-muted-foreground">
                {valid && `${rows} · ${valid.headers.length} ${
                  valid.headers.length === 1 ? "column" : "columns"
                }`}
              </span>
            </div>
            {valid ? (
              <PreviewTable {...valid} />
            ) : (
              <div
                className={cn(
                  "flex h-32 flex-col items-center justify-center gap-2 rounded-md border",
                  "px-4 text-center text-sm text-muted-foreground sm:h-44",
                  error ? "border-destructive/50 bg-destructive/5" : "border-dashed bg-muted/30",
                )}
              >
                {error ? (
                  <AlertCircle
                    aria-hidden
                    className="text-[color-mix(in_srgb,hsl(var(--destructive)),currentColor)]"
                  />
                ) : <Table2 aria-hidden />}
                <span id={`${inputId}-status`} role="status" className="text-foreground">
                  {error ?? (input ? "Reading CSV…" : "The first row sets the JSON keys.")}
                </span>
              </div>
            )}
            <p className="font-mono text-xs text-muted-foreground">
              {valid && valid.count > valid.sample.length && `First ${valid.sample.length} rows. `}
              Values will be imported as strings.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-sm text-muted-foreground">
            This replaces the current JSON.
            {valid?.exceedsDraft && (
              <strong className="block text-foreground">
                Too large to autosave in full. Download the JSON before reloading.
              </strong>
            )}
          </p>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {(input || preview) && (
              <Button
                type="button"
                variant="ghost"
                className="min-h-touch px-3 font-normal"
                onClick={cancel}
              >
                Cancel
              </Button>
            )}
            <Button
              type="button"
              className="min-h-touch font-semibold"
              disabled={!valid || !draftReady}
              onClick={replace}
            >
              {valid ? `Replace with ${rows}` : "Replace JSON"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
