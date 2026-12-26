import { MAX_DOCUMENT_BYTES } from "../defaults";
import { isSourceNumber } from "../numbers";
import type { JsonValue } from "../types";

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_COLUMNS = 256;
const MAX_CELLS = 250_000;

export type CsvResult =
  | { ok: true; headers: string[]; value: Record<string, string>[] }
  | { ok: false; error: string };

export function isCsvCompatible(value: JsonValue): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every(
    (item) =>
      item !== null &&
      typeof item === "object" &&
      !isSourceNumber(item) &&
      !Array.isArray(item) &&
      Object.values(item).every(
        (v) => v === null || typeof v !== "object" || isSourceNumber(v),
      ),
  );
}

export async function jsonToCsv(value: JsonValue): Promise<string> {
  if (!isCsvCompatible(value)) {
    throw new Error("JSON is not CSV-compatible (must be an array of flat objects)");
  }
  const Papa = await import("papaparse");
  const rows = value as Record<string, JsonValue>[];
  const columns = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) columns.add(key);
  }
  const data = rows.map((row) =>
    Object.assign(Object.create(null) as Record<string, JsonValue>, row),
  );
  return Papa.unparse(data, columns.size ? { columns: [...columns] } : {});
}

export async function csvToJson(text: string): Promise<CsvResult> {
  const encoder = new TextEncoder();
  if (text.length > MAX_CSV_BYTES || encoder.encode(text).length > MAX_CSV_BYTES) {
    return { ok: false, error: "CSV exceeds 5 MiB. Split it into smaller files." };
  }
  if (!text.trim()) return { ok: false, error: "Add a header and at least one data row." };

  const field = /(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r\n?|\n|$)/y;
  field.lastIndex = text.startsWith("\uFEFF") ? 1 : 0;
  const headers: string[] = [];
  const columns = new Map<string, number>();
  const value: Record<string, string>[] = [];
  let keyBytes = 0;

  while (field.lastIndex < text.length) {
    const row = headers.length ? value.length + 2 : 1;
    const cells: string[] = [];
    let match;
    do {
      match = field.exec(text);
      if (!match) {
        const column = cells.length + 1;
        const location = row === 1 ? `Header ${column}` : `Row ${row}, column ${column}`;
        return { ok: false, error: `${location}: malformed quotes. Escape a quote with "".` };
      }
      cells.push(match[1]?.replaceAll("\"\"", "\"") ?? match[2] ?? "");
      if (cells.length > MAX_COLUMNS) {
        return { ok: false, error: `Row ${row} exceeds the ${MAX_COLUMNS}-column limit.` };
      }
    } while (match[3] === ",");

    if (row === 1) {
      for (const header of cells) {
        const name = header.trim();
        const column = headers.length + 1;
        if (!name) return { ok: false, error: `Header ${column} is blank.` };
        const previous = columns.get(name);
        if (previous) {
          return { ok: false, error: `Header ${column} duplicates header ${previous}.` };
        }
        columns.set(name, column);
        headers.push(header);
      }
      keyBytes = encoder.encode(JSON.stringify(headers)).length;
      continue;
    }
    if (cells.length !== headers.length) {
      return {
        ok: false,
        error: `Row ${row}: expected ${headers.length} ${
          headers.length === 1 ? "field" : "fields"
        }, found ${cells.length}.`,
      };
    }
    const count = value.length + 1;
    if (count * headers.length > MAX_CELLS) {
      return { ok: false, error: "CSV exceeds 250,000 cells. Split it into smaller files." };
    }
    if (count * keyBytes > MAX_DOCUMENT_BYTES) {
      return { ok: false, error: "JSON exceeds 50 MiB. Split the CSV into smaller files." };
    }
    const record: Record<string, string> = Object.create(null);
    headers.forEach((header, index) => {
      record[header] = cells[index]!;
    });
    value.push(record);
  }
  if (!value.length) return { ok: false, error: "Add a data row below the headers." };
  return { ok: true, headers, value };
}
