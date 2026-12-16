import type { OutputBlock } from "./types";

export const SCROLLBACK_ENTRY_LIMIT = 200;

export interface ScrollbackEntry {
  id: number;
  input: string;
  output: Exclude<OutputBlock, { type: "secret" }>[];
}

export interface PrivateResult {
  id: number;
  output: OutputBlock[];
}

export function rememberedOutput(output: OutputBlock[]): ScrollbackEntry["output"] {
  return output.map((block) => block.type === "secret"
    ? { type: "text", text: "Hidden result cleared." }
    : block);
}

export function appendScrollbackEntry(
  entries: readonly ScrollbackEntry[],
  entry: ScrollbackEntry,
): ScrollbackEntry[] {
  return [...entries, entry].slice(-SCROLLBACK_ENTRY_LIMIT);
}

export function completeScrollbackEntry(
  entries: readonly ScrollbackEntry[],
  id: number,
  output: OutputBlock[],
  input?: string,
): ScrollbackEntry[] {
  return entries.map((entry) =>
    entry.id === id ? { id, input: input ?? entry.input, output: rememberedOutput(output) } : entry,
  );
}
