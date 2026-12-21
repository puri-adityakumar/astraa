"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { documentState, useJsonEditor } from "@/lib/stores/json-editor";
import { serialize } from "@/lib/json/serialize";
import { jsonToYaml, yamlToJson } from "@/lib/json/convert/yaml";
import { jsonToCsv, isCsvCompatible } from "@/lib/json/convert/csv";
import { jsonToMarkdown } from "@/lib/json/convert/markdown";
import { logError } from "@/lib/error-handler";
import { copyToClipboard } from "@/lib/clipboard";
import { ResultActions } from "./result-actions";
import type { ConvertFormat } from "@/lib/json/types";

const FORMATS: { id: ConvertFormat; label: string; ext: string }[] = [
  { id: "yaml", label: "YAML", ext: "yaml" },
  { id: "csv", label: "CSV", ext: "csv" },
  { id: "markdown", label: "Markdown", ext: "md" },
];

export function ConvertView({ panel }: { panel: boolean }) {
  const parsedValue = useJsonEditor((s) => s.parsedValue);
  const state = useJsonEditor(documentState);
  const convertFormat = useJsonEditor((s) => s.convertFormat);
  const setConvertFormat = useJsonEditor((s) => s.setConvertFormat);
  const setText = useJsonEditor((s) => s.setText);
  const { toast } = useToast();
  const [output, setOutput] = useState("");
  const [yamlInput, setYamlInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const yamlInputId = useId();
  const formatLabel =
    FORMATS.find((f) => f.id === convertFormat)?.label ?? convertFormat;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setOutput("");
      if (state !== "valid") {
        setError(state === "invalid" ? "Fix the JSON in Text before converting." : null);
        return;
      }
      setError(null);
      try {
        let out = "";
        if (convertFormat === "yaml") {
          out = await jsonToYaml(parsedValue);
        } else if (convertFormat === "csv") {
          if (!isCsvCompatible(parsedValue)) {
            setError("CSV requires an array of flat objects.");
            setOutput("");
            return;
          }
          out = await jsonToCsv(parsedValue);
        } else {
          out = jsonToMarkdown(parsedValue);
        }
        if (!cancelled) setOutput(out);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setOutput("");
          logError(e, { context: "json-editor/convert" });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [parsedValue, state, convertFormat]);

  const ext = FORMATS.find((f) => f.id === convertFormat)?.ext ?? "txt";

  const onCopy = async () => {
    const result = await copyToClipboard(output);
    toast(
      result.success
        ? { title: "Copied", description: `${convertFormat.toUpperCase()} copied.` }
        : { title: "Copy failed", description: result.error, variant: "destructive" },
    );
  };
  const onDownload = () => {
    const blob = new Blob([output], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data.${ext}`;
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
            onClick={() => setConvertFormat(f.id)}
            aria-pressed={convertFormat === f.id}
            className={cn(
              "px-3 py-1.5 text-sm rounded-sm min-h-touch",
              "transition-colors duration-100 ease-out",
              convertFormat === f.id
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
            panel
              ? "h-[50dvh]"
              : "block h-[max(14rem,calc(var(--json-document-height)-7rem))]"
                + " max-sm:whitespace-pre-wrap max-sm:break-words",
          )}
        />
      )}

      <ResultActions
        panel={panel}
        label={formatLabel}
        disabled={!output}
        onCopy={onCopy}
        onDownload={onDownload}
      />

      {convertFormat === "yaml" && (
        <div className="space-y-2 pt-2 border-t">
          <label
            htmlFor={yamlInputId}
            className="block text-sm text-muted-foreground"
          >
            Or paste YAML to convert into JSON:
          </label>
          <textarea
            id={yamlInputId}
            value={yamlInput}
            onChange={(e) => setYamlInput(e.target.value)}
            placeholder="key: value"
            className={cn(
              "w-full h-32 p-3 rounded-md border bg-background",
              "font-mono text-xs",
            )}
          />
          <Button
            size="sm"
            onClick={async () => {
              const r = await yamlToJson(yamlInput);
              if (r.ok) {
                setText(serialize(r.value, { indent: 2, sortKeys: false }));
                toast({ title: "YAML imported" });
              } else {
                toast({
                  title: "Invalid YAML",
                  description: r.error,
                  variant: "destructive",
                });
              }
            }}
            disabled={!yamlInput.trim()}
          >
            Import YAML
          </Button>
        </div>
      )}
    </div>
  );
}
