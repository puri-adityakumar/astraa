"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { documentState, useJsonEditor } from "@/lib/stores/json-editor";
import { generateTypeScript } from "@/lib/json/generate/typescript";
import { generateZod } from "@/lib/json/generate/zod";
import { generateJsonSchema } from "@/lib/json/generate/json-schema";
import { logError } from "@/lib/error-handler";
import { copyToClipboard } from "@/lib/clipboard";
import { ResultActions } from "./result-actions";
import type { GenerateFormat } from "@/lib/json/types";

const FORMATS: { id: GenerateFormat; label: string; ext: string }[] = [
  { id: "typescript", label: "TypeScript", ext: "ts" },
  { id: "zod", label: "Zod", ext: "ts" },
  { id: "json-schema", label: "JSON Schema", ext: "json" },
];

export function GenerateView({ panel }: { panel: boolean }) {
  const text = useJsonEditor((s) => s.text);
  const parsedValue = useJsonEditor((s) => s.parsedValue);
  const state = useJsonEditor(documentState);
  const generateFormat = useJsonEditor((s) => s.generateFormat);
  const setGenerateFormat = useJsonEditor((s) => s.setGenerateFormat);
  const { toast } = useToast();
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formatLabel =
    FORMATS.find((f) => f.id === generateFormat)?.label ?? generateFormat;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(null);
      setPending(true);
      try {
        let out = "";
        setOutput("");
        if (state !== "valid") {
          if (state === "invalid") setError("Fix the JSON in Text before generating.");
          return;
        }
        if (generateFormat === "typescript") {
          out = await generateTypeScript(text, "Root");
        } else if (generateFormat === "zod") {
          out = await generateZod(text, "Root");
        } else {
          out = JSON.stringify(generateJsonSchema(parsedValue), null, 2);
        }
        if (!cancelled) setOutput(out);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          logError(e, { context: "json-editor/generate" });
        }
      } finally {
        if (!cancelled) setPending(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text, parsedValue, state, generateFormat]);

  const ext = FORMATS.find((f) => f.id === generateFormat)?.ext ?? "txt";
  const resultHeight = panel
    ? "h-[50dvh]"
    : "h-[max(14rem,calc(var(--json-document-height)-7rem))]";

  const onCopy = async () => {
    const result = await copyToClipboard(output);
    toast(
      result.success
        ? { title: "Copied" }
        : { title: "Copy failed", description: result.error, variant: "destructive" },
    );
  };
  const onDownload = () => {
    const blob = new Blob([output], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Root.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className={panel ? "space-y-3" : "space-y-2"}>
      <div className="inline-flex max-w-full flex-wrap rounded-md border bg-muted p-0.5">
        {FORMATS.map((f) => (
          <button
            key={f.id}
            onClick={() => setGenerateFormat(f.id)}
            aria-pressed={generateFormat === f.id}
            className={cn(
              "px-3 py-1.5 text-sm rounded-sm min-h-touch",
              "transition-colors duration-100 ease-out",
              generateFormat === f.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error ? (
        <div
          className={cn(
            "flex items-start gap-2 p-3 rounded-md border",
            "border-destructive/40 bg-destructive/10 text-destructive text-sm",
          )}
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      ) : pending ? (
        <div
          className={cn(
            "flex min-h-[220px] items-center gap-2 rounded-md border p-3",
            "bg-muted/30 text-sm text-muted-foreground",
            resultHeight,
          )}
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          <span>Generating…</span>
        </div>
      ) : (
        <textarea
          readOnly
          value={output}
          spellCheck={false}
          aria-label={`${formatLabel} output`}
          placeholder={state === "empty" ? "Paste JSON in Text first." : "Preparing output…"}
          wrap="off"
          className={cn(
            "w-full min-h-[220px] overflow-x-auto rounded-md border bg-muted/30",
            "p-3 font-mono text-xs",
            resultHeight,
            !panel && "block max-sm:whitespace-pre-wrap max-sm:break-words",
          )}
        />
      )}

      <ResultActions
        panel={panel}
        label={formatLabel}
        disabled={!output || pending}
        onCopy={onCopy}
        onDownload={onDownload}
      />
    </div>
  );
}
