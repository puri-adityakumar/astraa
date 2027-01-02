import { useJsonEditor } from "@/lib/stores/json-editor";
import { MAX_DOCUMENT_BYTES, MAX_PERSIST_BYTES } from "../defaults";
import { csvToJson, MAX_CSV_BYTES } from "./csv";
import type { IndentOption } from "../types";

const SAMPLE_ROWS = 5;

export type CsvPreview =
  | { ok: false; source: string; error: string }
  | {
    ok: true;
    source: string;
    headers: string[];
    sample: Record<string, string>[];
    count: number;
    json: string;
    exceedsDraft: boolean;
  };

export async function previewCsv(input: string | File, indent: IndentOption): Promise<CsvPreview> {
  let source: string;
  if (typeof input === "string") {
    source = input;
  } else {
    if (!input.name.toLowerCase().endsWith(".csv") && input.type !== "text/csv") {
      return { ok: false, source: "", error: "Choose a .csv file." };
    }
    if (input.size > MAX_CSV_BYTES) {
      return { ok: false, source: "", error: "Choose a CSV file up to 5 MiB." };
    }
    try {
      source = new TextDecoder("utf-8", { fatal: true }).decode(await input.arrayBuffer());
    } catch {
      return { ok: false, source: "", error: "Could not read this file. Use UTF-8 CSV." };
    }
  }

  const parsed = await csvToJson(source);
  if (!parsed.ok) return { ...parsed, source };
  const json = JSON.stringify(parsed.value, null, indent === "tab" ? "\t" : indent);
  if (new TextEncoder().encode(json).length > MAX_DOCUMENT_BYTES) {
    return { ok: false, source, error: "JSON exceeds 50 MiB. Split the CSV into smaller files." };
  }
  return {
    ok: true,
    source,
    headers: parsed.headers,
    sample: parsed.value.slice(0, SAMPLE_ROWS),
    count: parsed.value.length,
    json,
    exceedsDraft: json.length > MAX_PERSIST_BYTES,
  };
}

export function replaceWithCsv(preview: CsvPreview | null): boolean {
  const editor = useJsonEditor.getState();
  if (!editor.draftReady || !preview?.ok) return false;
  editor.setText(preview.json);
  editor.setView("text");
  return true;
}
