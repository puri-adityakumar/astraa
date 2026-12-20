/**
 * Split the command name from the args at the first whitespace. Most
 * commands trim their outer whitespace; Regex and SQL can end with
 * significant whitespace.
 */
export type ParsedInput =
  | { kind: "empty" }
  | { kind: "text"; text: string }
  | { kind: "command"; name: string; args: string; raw: string };

const RAW_COMMAND_NAMES = new Set(["regex", "re", "sql"]);

export function isSqlPrompt(value: string): boolean {
  return /^\s*\/sql(?:\s|$)/i.test(value);
}

export function rejectsSqlInsertion(
  value: string, start: number, end: number, text: string, drop = false,
): boolean {
  if (!/[\r\n]/.test(text)) return false;
  const flattened = text.replace(/[\r\n]/g, "");
  const isSqlAt = (from: number, to: number) => {
    const prefix = value.slice(0, from);
    const suffix = value.slice(to);
    return isSqlPrompt(prefix + text + suffix) || isSqlPrompt(prefix + flattened + suffix);
  };
  if (isSqlAt(start, end)) return true;
  if (!drop) return false;
  if (isSqlPrompt(value)) return true;
  const commandStart = value.length - value.trimStart().length;
  for (let offset = commandStart; offset <= Math.min(commandStart + 4, value.length); offset++) {
    if (isSqlAt(offset, offset)) return true;
  }
  return false;
}

export function parseInput(raw: string): ParsedInput {
  const input = raw.trimStart();
  const trimmed = input.trimEnd();
  if (trimmed === "") return { kind: "empty" };
  if (trimmed.toLowerCase() === "about") {
    return { kind: "command", name: trimmed, args: "", raw: trimmed };
  }
  if (!trimmed.startsWith("/")) return { kind: "text", text: trimmed };
  const body = trimmed.slice(1);
  const name = body.split(/\s/, 1)[0] ?? "";
  const command =
    body.length > name.length && RAW_COMMAND_NAMES.has(name.toLowerCase())
      ? input
      : trimmed;
  const args = command.slice(name.length + 1).trimStart();
  return { kind: "command", name, args, raw: command };
}
