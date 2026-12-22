import { checkSql, formatSql, SQL_CHECKED, SQL_SCOPE } from "@/lib/sql/format-sql";
import type { CommandResult, TerminalCommand } from "../types";
import { makeComingSoonCommand } from "./coming-soon";

/**
 * /sql: coming soon — it answers the coming-soon line, ignores args and
 * never opens a panel (architecture §5 rule 5).
 */
export const sqlCommand = makeComingSoonCommand({
  name: "sql",
  aliases: [],
  summary: "Format and validate SQL queries",
  usage: ["/sql"],
  category: "Developer Tools",
  slug: "sql",
  displayName: "SQL",
});

const FORMAT = "/sql format select id from samples";
const CHECK = "/sql check select 1";
const OPEN = "/sql --open";
const USAGE = `Try ${FORMAT}, ${CHECK}, or ${OPEN} for the editor.`;
const INLINE_LIMIT = 2_048;

function answer(text: string, type: "text" | "error" = "text"): CommandResult {
  return { type: "answer", output: [{ type, text }] };
}

export const sqlReadyCommand: TerminalCommand = {
  ...sqlCommand,
  status: "live",
  summary: "Format or check one statement inline. Use /sql --open to edit.",
  usage: [FORMAT, CHECK, OPEN],
  help: `${SQL_SCOPE} Use the editor for multiline or private SQL. ` +
    "Terminal keeps input in history.",
  flags: (args) => args.trim() === "" ? [{ name: "--open", summary: "Open the SQL editor" }] : [],
  run(args): CommandResult {
    if (args.trim() === "--open") return { type: "open", slug: "sql" };
    if (args.trim() === "") return answer(USAGE);
    const prefix = /^(format|fmt|check|validate)(?:[ \t]+|$)/i.exec(args);
    if (!prefix) return answer(USAGE, "error");
    const input = args.slice(prefix[0].length);
    if (!input.trim()) return answer(`Add one SQL statement. ${USAGE}`, "error");
    if (input.length > INLINE_LIMIT || /[\r\n]/.test(input)) {
      return answer(`Use ${OPEN} for multiline SQL or more than 2,048 characters.`, "error");
    }
    const action = prefix[1]?.toLowerCase();
    const result = action === "check" || action === "validate" ? checkSql(input) : formatSql(input);
    if (result.kind === "checked") return answer(SQL_CHECKED);
    if (result.kind === "formatted") {
      return { type: "answer", output: [{ type: "code", code: result.text, language: "sql" }] };
    }
    if (result.kind === "unchecked") return answer(`Not checked. ${result.message}`);
    return answer(result.message, "error");
  },
};
