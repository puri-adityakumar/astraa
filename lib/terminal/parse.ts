/**
 * Split the command name from the args at the first whitespace. Most
 * commands trim their outer whitespace, but a Regex test string can end
 * with significant whitespace.
 */
export type ParsedInput =
  | { kind: "empty" }
  | { kind: "text"; text: string }
  | { kind: "command"; name: string; args: string; raw: string };

const REGEX_COMMAND_NAMES = new Set(["regex", "re"]);

export function parseInput(raw: string): ParsedInput {
  const input = raw.trimStart();
  const trimmed = input.trimEnd();
  if (trimmed === "") return { kind: "empty" };
  if (!trimmed.startsWith("/")) return { kind: "text", text: trimmed };
  const body = trimmed.slice(1);
  const name = body.split(/\s/, 1)[0] ?? "";
  const command =
    body.length > name.length && REGEX_COMMAND_NAMES.has(name.toLowerCase())
      ? input
      : trimmed;
  const args = command.slice(name.length + 1).trimStart();
  return { kind: "command", name, args, raw: command };
}
