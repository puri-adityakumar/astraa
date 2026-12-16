type SqlIssue = { kind: "empty" | "error" | "unchecked"; message: string };
type SqlInspection = SqlIssue | { kind: "checked"; tokens: Token[]; top: number[] };

export type SqlFormatResult = SqlIssue | {
  kind: "formatted";
  text: string;
  changed: boolean;
};

type Token = {
  kind: "space" | "word" | "quoted" | "parameter" | "comment" | "symbol";
  text: string;
};

export const SQL_SCOPE =
  "One plain SELECT, INSERT INTO, UPDATE … SET or DELETE FROM statement. " +
  "Checks delimiters and common missing clauses, not expressions or database syntax.";
export const SQL_EXAMPLE = "select 'candy  and  salt' as value from samples where id = 1;";
export const SQL_CHECKED = "Basic checks passed. Not database validation.";

const STATEMENTS = new Set(["SELECT", "INSERT", "UPDATE", "DELETE"]);
const OTHER_STATEMENTS = new Set([
  "ALTER", "BEGIN", "CALL", "COMMIT", "CREATE", "DECLARE", "DO", "DROP", "EXEC", "EXECUTE",
  "EXPLAIN", "GRANT", "MERGE", "PRAGMA", "REVOKE", "ROLLBACK", "SET", "SHOW", "TRUNCATE",
  "USE", "VALUES", "WITH",
]);
const CLAUSES = new Set(["FROM", "WHERE", "HAVING", "JOIN"]);
const NEEDS_OPERAND = new Set(["AS", "AND", "OR"]);
const JOIN_STARTS = new Set(["LEFT", "RIGHT", "INNER", "FULL", "CROSS"]);
const QUOTE_PREFIXES = new Set(["E", "N", "B", "X"]);
const WORDS_BEFORE_QUOTES = new Set([
  "SELECT", "WHERE", "HAVING", "THEN", "ELSE", "WHEN", "LIKE", "AND", "OR",
]);
const WORDS_BEFORE_BRACKET_IDENTIFIER = new Set([
  ...WORDS_BEFORE_QUOTES, "ALL", "AS", "DISTINCT", "FROM", "INTO", "JOIN", "ON",
]);
const SYMBOLS_BEFORE_BRACKET_IDENTIFIER = new Set(["(", ",", ".", "=", "+", "-", "*", "/"]);
const BRACKET_DELIMITER = /['"`]|\$[^\s$]*\$|\/\*|--/;
const SPACE = /[ \t\r\n]+/y;
const WORD = /[A-Za-z_][A-Za-z_0-9$]*/y;
const PARAMETER = /(?::|@@?)[A-Za-z_0-9][A-Za-z_0-9$]*/y;

function issue(kind: SqlIssue["kind"], message: string): SqlIssue {
  return { kind, message };
}

function readDelimited(
  source: string,
  start: number,
  end: string,
  escape: "backslash" | "ambiguous" | "double",
): number | SqlIssue {
  let i = start + 1;
  while (i < source.length) {
    const ch = source.charAt(i);
    if (ch === "\\" && escape === "backslash") {
      i += 2;
    } else if (ch === "\\" && escape === "ambiguous") {
      const first = i;
      while (source.charAt(i) === "\\") i += 1;
      if ((i - first) % 2 !== 0 && source.charAt(i) === end) {
        return issue(
          "unchecked",
          "Backslash-escaped delimiters here are dialect-specific. Left the SQL unchecked.",
        );
      }
    } else if (ch === end) {
      if (source.charAt(i + 1) !== end) return i + 1;
      i += 2;
    } else {
      i += 1;
    }
  }
  return issue("error", `Unclosed ${source[start]} quote or identifier. Add the closing ${end}.`);
}

function scan(source: string): Token[] | SqlIssue {
  const tokens: Token[] = [];
  let first: Token | undefined;
  let beforePrevious: Token | undefined;
  let previous: Token | undefined;
  let previousWasQualified = false;
  let previousWasUpdateSet = false;
  let updateSetSeen = false;
  let i = 0;
  while (i < source.length) {
    const start = i;
    const ch = source.charAt(i);
    const last = tokens.at(-1);
    let kind: Token["kind"] = "symbol";
    SPACE.lastIndex = WORD.lastIndex = PARAMETER.lastIndex = i;
    if (SPACE.test(source)) {
      i = SPACE.lastIndex;
      kind = "space";
    } else if (source.startsWith("--", i)) {
      i += 2;
      if (!/^[ \t\r\n]$/.test(source.charAt(i))) {
        return issue("unchecked", "Use a space after -- for a comment, or separate two minuses.");
      }
      while (i < source.length && source[i] !== "\r" && source[i] !== "\n") i += 1;
      if (source[i] === "\r" && !source.startsWith("\r\n", i)) {
        return issue("unchecked", "A bare carriage return may not end a -- comment. Use LF/CRLF.");
      }
      i += source.startsWith("\r\n", i) ? 2 : i < source.length ? 1 : 0;
      kind = "comment";
    } else if (source.startsWith("/*", i)) {
      const close = source.indexOf("*/", i + 2);
      const nested = source.indexOf("/*", i + 2);
      if (nested !== -1 && (close === -1 || nested < close)) {
        return issue("unchecked", "Nested block comments are dialect-specific.");
      }
      if (close === -1) return issue("error", "Unclosed block comment. Add */ to close it.");
      i = close + 2;
      kind = "comment";
    } else if (ch === "'" || ch === '"' || ch === "`" || ch === "[") {
      const prefix = last?.kind === "word" ? last.text.toUpperCase() : "";
      const word = previous?.kind === "word" ? previous.text.toUpperCase() : "";
      const bracketIdentifier = previous === undefined ||
        (!previousWasQualified && (
          WORDS_BEFORE_BRACKET_IDENTIFIER.has(word) ||
          (word === "UPDATE" && previous === first) || previousWasUpdateSet ||
          (word === "BY" && ["ORDER", "GROUP"].includes(beforePrevious?.text.toUpperCase() ?? ""))
        )) ||
        (previous.kind === "symbol" && SYMBOLS_BEFORE_BRACKET_IDENTIFIER.has(previous.text));
      if (ch === "[" && (prefix || !bracketIdentifier)) {
        return issue("unchecked", "This bracket syntax is dialect-specific: array or subscript.");
      }
      if (
        ch === "'" &&
        ((prefix && !QUOTE_PREFIXES.has(prefix) && !WORDS_BEFORE_QUOTES.has(prefix)) ||
          source.slice(Math.max(0, i - 2), i).toUpperCase() === "U&")
      ) {
        return issue("unchecked", "This quote prefix is dialect-specific.");
      }
      const escape = ch === "'" && prefix === "E" ? "backslash"
        : ch === "[" ? "double" : "ambiguous";
      const end = readDelimited(source, i, ch === "[" ? "]" : ch, escape);
      if (typeof end !== "number") return end;
      if (ch === "[" && BRACKET_DELIMITER.test(source.slice(i + 1, end - 1))) {
        return issue("unchecked", "This bracket syntax is dialect-specific: list or identifier.");
      }
      i = end;
      kind = "quoted";
    } else if (source.startsWith("::", i)) {
      return issue("unchecked", "Double-colon casts are dialect-specific.");
    } else if ((ch === ":" || ch === "@") && PARAMETER.test(source)) {
      i = PARAMETER.lastIndex;
      kind = "parameter";
    } else if (WORD.test(source)) {
      i = WORD.lastIndex;
      kind = "word";
    } else {
      if (
        ch === "$" || ch === "#" || ch === "\\" || source.startsWith("//", i) ||
        source.startsWith("*/", i) || !/^[\x21-\x7e]$/.test(ch)
      ) {
        return issue(
          "unchecked",
          "This delimiter or character is outside the editor’s basic SQL scope.",
        );
      }
      i += 1;
    }
    const token = { kind, text: source.slice(start, i) };
    tokens.push(token);
    if (kind !== "space" && kind !== "comment") {
      previousWasQualified = previous?.text === ".";
      previousWasUpdateSet = !updateSetSeen && !previousWasQualified && previous !== first &&
        first?.text.toUpperCase() === "UPDATE" && token.text.toUpperCase() === "SET";
      updateSetSeen ||= previousWasUpdateSet;
      first ??= token;
      beforePrevious = previous;
      previous = token;
    }
  }
  return tokens;
}

function wordAt(tokens: Token[], at: number | undefined): string {
  const token = at === undefined ? undefined : tokens[at];
  return token?.kind === "word" ? token.text.toUpperCase() : "";
}

function inspect(source: string): SqlInspection {
  if (!source.trim()) return issue("empty", "Enter SQL to format or check.");
  const tokens = scan(source);
  if (!Array.isArray(tokens)) return tokens;
  const significant = tokens.flatMap((token, i) =>
    token.kind === "space" || token.kind === "comment" ? [] : [i]);
  const head = wordAt(tokens, significant[0]);
  if (significant.length === 0) {
    return issue("empty", "Only comments found. Add a SQL statement to check.");
  }
  if (!STATEMENTS.has(head)) {
    const start = OTHER_STATEMENTS.has(head) ? `${head} is outside this editor’s scope.`
      : "Unrecognized statement start.";
    return issue("unchecked", `${start} Try SELECT, INSERT INTO, UPDATE or DELETE FROM.`);
  }

  let depth = 0;
  let insertSource = "";
  let updateSet = false;
  const top: number[] = [];
  for (const [index, i] of significant.entries()) {
    const text = tokens[i]?.text;
    if (text === ";") {
      if (depth > 0 || index !== significant.length - 1) {
        return issue(
          "unchecked",
          "Check one statement at a time, with an optional final semicolon.",
        );
      }
      continue;
    }
    if (text === ")") {
      if (depth === 0) return issue("error", "Unexpected ). Remove it or add the matching (.");
      depth -= 1;
    }
    if (depth === 0) {
      const word = wordAt(tokens, i);
      if (index > 0 && (STATEMENTS.has(word) || OTHER_STATEMENTS.has(word))) {
        const hasQualifier = (direction: -1 | 1) => {
          const dot = tokens[significant[index + direction] ?? -1];
          const name = tokens[significant[index + 2 * direction] ?? -1];
          return dot?.text === "." &&
            (name?.kind === "word" || (name?.kind === "quoted" && !name.text.startsWith("'")));
        };
        if (!hasQualifier(-1) && !hasQualifier(1)) {
          if (
            head === "INSERT" && !insertSource && index >= 3 &&
            (word === "SELECT" || word === "VALUES")
          ) {
            insertSource = word;
          } else if (head === "UPDATE" && word === "SET" && !updateSet) {
            updateSet = true;
          } else if (word === "SELECT" && (head === "SELECT" || insertSource === "SELECT")) {
            return issue("unchecked", "Statement form not checked. Use one top-level SELECT.");
          } else {
            return issue("unchecked", "Check one statement at a time. Found another SQL verb.");
          }
        }
      }
      top.push(i);
    }
    if (text === "(") depth += 1;
  }
  if (depth !== 0) return issue("error", "Unclosed parenthesis. Add the matching ).");

  const second = wordAt(tokens, top[1]);
  const tail = wordAt(tokens, top.at(-1));
  if (top.length === 1) return issue("error", `Add the rest of the ${head} statement.`);
  if (
    (head === "INSERT" && second !== "INTO") ||
    (head === "DELETE" && second !== "FROM") ||
    (head === "UPDATE" && !updateSet) ||
    top.some((i) => ["UNION", "INTERSECT", "EXCEPT", "GO"].includes(wordAt(tokens, i)))
  ) {
    return issue("unchecked", `Statement form not checked. ${SQL_SCOPE}`);
  }
  const beforeTail = top.at(-2);
  const previousWord = wordAt(tokens, beforeTail);
  const endsWithBy = tail === "BY" && (previousWord === "ORDER" || previousWord === "GROUP");
  if (
    (beforeTail === undefined || tokens[beforeTail]?.text !== ".") &&
    (CLAUSES.has(tail) || NEEDS_OPERAND.has(tail) || endsWithBy ||
      (head === "INSERT" && ["INTO", "VALUES"].includes(tail)) ||
      (head === "UPDATE" && tail === "SET"))
  ) {
    const clause = endsWithBy ? `${previousWord} BY` : tail;
    return issue("error", `Add the missing SQL after ${clause}.`);
  }
  return { kind: "checked", tokens, top };
}

export function checkSql(source: string): SqlIssue | { kind: "checked" } {
  const result = inspect(source);
  return result.kind === "checked" ? { kind: "checked" } : result;
}

export function formatSql(source: string): SqlFormatResult {
  const inspection = inspect(source);
  if (inspection.kind !== "checked") return inspection;
  const { tokens, top } = inspection;
  const keywords = new Map<number, string>();
  const before = new Set<number>();
  const after = new Set<number>();
  const condition = new Set<number>();
  const head = wordAt(tokens, top[0]);
  let inPredicate = false;
  let between = false;
  for (let t = 0; t < top.length; t += 1) {
    const i = top[t]!;
    const word = wordAt(tokens, i);
    if (t === 0) {
      keywords.set(i, head);
      if (head === "SELECT" && !["DISTINCT", "ALL"].includes(wordAt(tokens, top[t + 1]))) {
        after.add(i);
      }
      continue;
    }
    const previous = top[t - 1]!;
    const next = top[t + 1];
    if (tokens[previous]?.text === "." || (next !== undefined && tokens[next]?.text === ".")) {
      continue;
    }
    const nextWord = wordAt(tokens, next);
    const thirdWord = wordAt(tokens, top[t + 2]);
    const width =
      (word === "ORDER" || word === "GROUP") && nextWord === "BY" ? 2
      : JOIN_STARTS.has(word) && nextWord === "JOIN" ? 2
      : JOIN_STARTS.has(word) && nextWord === "OUTER" && thirdWord === "JOIN" ? 3
      : CLAUSES.has(word) || (head === "INSERT" && word === "VALUES") ||
        (head === "UPDATE" && word === "SET") ||
        (head === "SELECT" && word === "LIMIT" && next !== undefined &&
          /^\d$/.test(tokens[next]?.text ?? "")) ? 1 : 0;
    if (width) {
      for (const k of top.slice(t, t + width)) keywords.set(k, wordAt(tokens, k));
      if (!(t === 1 && word === "FROM" && head === "DELETE")) before.add(i);
      after.add(top[t + width - 1]!);
      inPredicate = word === "WHERE" || word === "HAVING";
      between = false;
      t += width - 1;
    } else if (inPredicate && word === "BETWEEN") {
      between = true;
    } else if (inPredicate && (word === "AND" || word === "OR")) {
      keywords.set(i, word);
      if (!between || word === "OR") condition.add(i);
      between = false;
    } else if (word === "AS" || (t === 1 && head === "INSERT" && word === "INTO")) {
      keywords.set(i, word);
    } else if (t === 1 && head === "SELECT" && (word === "DISTINCT" || word === "ALL")) {
      keywords.set(i, word);
      if (nextWord !== "ON") after.add(i);
    }
  }

  const text = tokens.map((token, i) => {
    if (token.kind !== "space") return keywords.get(i) ?? token.text;
    const left = tokens[i - 1];
    const right = tokens[i + 1];
    if (!left || !right || /[\r\n]/.test(token.text)) return token.text;
    if (left.kind === "comment" || right.kind === "comment") return token.text;
    if (before.has(i + 1)) return "\n";
    if (after.has(i - 1) || condition.has(i + 1)) return "\n  ";
    return token.text;
  }).join("");
  return { kind: "formatted", text, changed: text !== source };
}
