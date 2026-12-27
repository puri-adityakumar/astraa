/**
 * Pure command grammar for the JSON terminal command line: an input string
 * becomes a discriminated result — empty, a parsed command with a canonical
 * name and normalized args, or an unknown head carrying a suggestion. No
 * React, no store access; execution lives in use-json-actions.ts.
 */

export type JsonCommandName =
  | "fmt"
  | "min"
  | "validate"
  | "repair"
  | "sort"
  | "copy"
  | "download"
  | "upload"
  | "tree"
  | "text"
  | "compare"
  | "gen"
  | "conv"
  | "panes"
  | "help"
  | "clear";

export type JsonCommand = {
  name: JsonCommandName;
  args: readonly string[];
  raw: string;
};

export type JsonCommandResult =
  | { kind: "empty" }
  | { kind: "ok"; command: JsonCommand }
  | { kind: "unknown"; input: string; suggestion: string | null };

export type JsonCommandSpec = {
  name: JsonCommandName;
  aliases: readonly string[];
  usage: string;
  summary: string;
};

export const JSON_COMMANDS: readonly JsonCommandSpec[] = [
  { name: "fmt", aliases: ["format"], usage: "fmt", summary: "pretty print the document" },
  { name: "min", aliases: ["minify"], usage: "min", summary: "collapse to one line" },
  { name: "validate", aliases: ["check"], usage: "validate", summary: "parse check the document" },
  { name: "repair", aliases: [], usage: "repair", summary: "fix broken JSON" },
  { name: "sort", aliases: ["sortkeys"], usage: "sort", summary: "sort object keys" },
  { name: "copy", aliases: [], usage: "copy", summary: "copy to clipboard" },
  { name: "download", aliases: ["dl", "save"], usage: "download", summary: "save as a .json file" },
  { name: "upload", aliases: ["open"], usage: "upload", summary: "load a .json file" },
  { name: "tree", aliases: [], usage: "tree", summary: "show the tree view" },
  { name: "text", aliases: [], usage: "text", summary: "show the text view" },
  { name: "compare", aliases: [], usage: "compare", summary: "compare with another JSON document" },
  { name: "gen", aliases: ["generate"], usage: "gen ts|zod|json-schema", summary: "generate types" },
  { name: "conv", aliases: ["convert"], usage: "conv yaml|csv|md", summary: "convert the document" },
  { name: "panes", aliases: [], usage: "panes", summary: "toggle the tree pane" },
  { name: "help", aliases: ["?"], usage: "help", summary: "list commands" },
  { name: "clear", aliases: ["cls"], usage: "clear confirm", summary: "reset everything (needs confirm)" },
];

const NAME_TO_SPEC = new Map<string, JsonCommandSpec>();
for (const spec of JSON_COMMANDS) {
  NAME_TO_SPEC.set(spec.name, spec);
  for (const alias of spec.aliases) {
    NAME_TO_SPEC.set(alias, spec);
  }
}

const GEN_ARGS = new Map<string, string>([
  ["ts", "typescript"],
  ["typescript", "typescript"],
  ["zod", "zod"],
  ["json-schema", "json-schema"],
  ["schema", "json-schema"],
]);

const CONV_ARGS = new Map<string, string>([
  ["yaml", "yaml"],
  ["yml", "yaml"],
  ["csv", "csv"],
  ["md", "markdown"],
  ["markdown", "markdown"],
]);

function normalizeArgs(name: JsonCommandName, args: readonly string[]): string[] {
  const head = args[0];
  if (head === undefined) return [];
  if (name === "gen") {
    const mapped = GEN_ARGS.get(head.toLowerCase());
    return mapped === undefined ? [head, ...args.slice(1)] : [mapped, ...args.slice(1)];
  }
  if (name === "conv") {
    const mapped = CONV_ARGS.get(head.toLowerCase());
    return mapped === undefined ? [head, ...args.slice(1)] : [mapped, ...args.slice(1)];
  }
  return [...args];
}

function suggest(head: string): string | null {
  for (const spec of JSON_COMMANDS) {
    if (spec.name.startsWith(head)) return spec.usage;
    if (spec.aliases.some((alias) => alias.startsWith(head))) return spec.usage;
  }
  return null;
}

/**
 * Parses "$ fmt" / "CONV md" / "clear confirm" into a discriminated result.
 * The leading `$` sigil is optional, the head is case-insensitive, aliases
 * resolve to canonical names and gen/conv args are normalized to the store's
 * format ids.
 */
export function parseJsonCommand(input: string): JsonCommandResult {
  const trimmed = input.trim().replace(/^\$+/, "").trim();
  if (trimmed === "") return { kind: "empty" };
  const parts = trimmed.split(/\s+/);
  const head = (parts[0] ?? "").toLowerCase();
  const spec = NAME_TO_SPEC.get(head);
  if (!spec) return { kind: "unknown", input: trimmed, suggestion: suggest(head) };
  const args = normalizeArgs(spec.name, parts.slice(1));
  return { kind: "ok", command: { name: spec.name, args, raw: trimmed } };
}

/** Help rows, left-padded so descriptions align in the monospace grid. */
export function jsonCommandHelp(): string {
  const width = Math.max(...JSON_COMMANDS.map((command) => command.usage.length));
  return JSON_COMMANDS.map(
    (command) => `${command.usage.padEnd(width)}  ${command.summary}`,
  ).join("\n");
}
