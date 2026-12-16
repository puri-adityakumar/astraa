import { describe, expect, it } from "vitest";
import { checkSql, formatSql } from "./format-sql";

describe("local SQL formatting and basic checks", () => {
  it("formats the #222 example without rewriting the literal", () => {
    expect(formatSql("select 'candy  and  salt' as value")).toEqual({
      kind: "formatted", text: "SELECT\n  'candy  and  salt' AS value", changed: true,
    });
  });

  it("formats SELECT clauses and is idempotent", () => {
    const input = "select a.id from a left outer join b on a.id=b.id where a.id=1 group by a.id " +
      "having count(*) > 1 order by a.id limit 5;";
    const text = "SELECT\n  a.id\nFROM\n  a\nLEFT OUTER JOIN\n  b on a.id=b.id\nWHERE\n  a.id=1" +
      "\nGROUP BY\n  a.id\nHAVING\n  count(*) > 1\nORDER BY\n  a.id\nLIMIT\n  5;";
    expect(formatSql(input)).toEqual({ kind: "formatted", text, changed: true });
    expect(formatSql(text)).toEqual({ kind: "formatted", text, changed: false });
  });

  it("keeps BETWEEN together when splitting top-level conditions", () => {
    expect(formatSql("select id from t where id between 1 and 3 and label = 'a  or  b' or id=5"))
      .toEqual({
        kind: "formatted",
        changed: true,
        text: "SELECT\n  id\nFROM\n  t\nWHERE\n  id between 1 AND 3" +
          "\n  AND label = 'a  or  b'\n  OR id=5",
      });
  });

  it.each([
    "'it''s  FROM , (  )'",
    "\"AND  \"\"JOIN\"\"\"",
    "`ORDER  ``BY`` (`",
    "[GROUP  ]] WHERE ]",
    "'line  one\r\nand  two'",
    "'🍋  and  salt'",
    String.raw`E'one\'  FROM \\ two'`,
    String.raw`'C:\path\file  and notes'`,
    "N'wide  SELECT'",
    "'--  literal'  '/* not a block */'",
    "'left'\r\n  'right'",
  ])("keeps the exact protected bytes of %s", (fragment) => {
    const expected = `SELECT\n  ${fragment} AS sample\nFROM\n  t;`;
    const result = formatSql(`select ${fragment} as sample from t;`);
    expect(result).toEqual({ kind: "formatted", text: expected, changed: true });
  });

  it.each(["\n", "\r\n"])("keeps -- comment boundaries with %j", (newline) => {
    const comment = "-- FROM  'untouched'  \t";
    const source = `select a  ${comment}${newline}from a where id=1; -- trailing  \t`;
    expect(formatSql(source)).toEqual({
      kind: "formatted",
      text: `SELECT\n  a  ${comment}${newline}FROM\n  a\nWHERE\n  id=1; -- trailing  \t`,
      changed: true,
    });
  });

  it("keeps block comments, their neighboring spaces and embedded line breaks", () => {
    const source = "/* before  SELECT */\r\nselect /* +  'join'\n FROM anything */  1;";
    expect(formatSql(source)).toEqual({
      kind: "formatted",
      text: "/* before  SELECT */\r\nSELECT /* +  'join'\n FROM anything */  1;",
      changed: true,
    });
  });

  it("does not treat semicolons or brackets inside protected tokens as syntax", () => {
    expect(checkSql("select ';(]', [a;]],b] from t /* )( ; */; -- ) ;")).toEqual({
      kind: "checked",
    });
  });

  it.each([
    ["select :from + :FROM as total", "SELECT\n  :from + :FROM AS total"],
    ["select :from", "SELECT\n  :from"],
    ["select @where, @WHERE, @@order, :1", "SELECT\n  @where, @WHERE, @@order, :1"],
    ["select :select, @select, t.select from t", "SELECT\n  :select, @select, t.select\nFROM\n  t"],
    ["select select.name from t", "SELECT\n  select.name\nFROM\n  t"],
    ["select \"t\".select, select.\"name\"", "SELECT\n  \"t\".select, select.\"name\""],
    ["select .5", "SELECT\n  .5"],
    ["select 1.", "SELECT\n  1."],
    ["select (select 1) as nested", "SELECT\n  (select 1) AS nested"],
    ["select (select .5)", "SELECT\n  (select .5)"],
    ["select t.update, delete.id, t.[insert] from t",
      "SELECT\n  t.update, delete.id, t.[insert]\nFROM\n  t"],
    ["update t set n = (select n from u)", "UPDATE t\nSET\n  n = (select n from u)"],
    ["insert into t (n) select a.delete from a", "INSERT INTO t (n) select a.delete\nFROM\n  a"],
    ["insert into t select .5", "INSERT INTO t select .5"],
    [
      "insert into t select (select v from inner_t) from outer_t",
      "INSERT INTO t select (select v from inner_t)\nFROM\n  outer_t",
    ],
    [
      "select [x]] from t [y] from /* label */ [table]",
      "SELECT\n  [x]] from t [y]\nFROM /* label */ [table]",
    ],
    ["select [col] from [t] order by [col]", "SELECT\n  [col]\nFROM\n  [t]\nORDER BY\n  [col]"],
    ["select [unit$price] from [items]", "SELECT\n  [unit$price]\nFROM\n  [items]"],
    ["update [t] set [col] = :from", "UPDATE [t]\nSET\n  [col] = :from"],
    ["select 2 - -1, '--1\rtext'", "SELECT\n  2 - -1, '--1\rtext'"],
    ["select 1--  keep  ", "SELECT\n  1--  keep  "],
  ])("keeps significant token boundaries in %s", (input, text) => {
    expect(checkSql(input)).toEqual({ kind: "checked" });
    expect(formatSql(input)).toEqual({ kind: "formatted", text, changed: true });
    expect(formatSql(text)).toEqual({ kind: "formatted", text, changed: false });
  });

  it.each([
    ["insert into t (label) values ('and  or');", "INSERT INTO t (label)\nVALUES\n  ('and  or');"],
    ["update t set label = 'from' where id=1;", "UPDATE t\nSET\n  label = 'from'\nWHERE\n  id=1;"],
    ["delete from t where id=1;", "DELETE FROM\n  t\nWHERE\n  id=1;"],
    ["select t.limit, limit from t", "SELECT\n  t.limit, limit\nFROM\n  t"],
  ])("keeps the shape of %s", (input, text) => {
    expect(formatSql(input)).toEqual({ kind: "formatted", text, changed: true });
    expect(checkSql(input)).toEqual({ kind: "checked" });
  });

  it.each(["", " \t\r\n", "/* only */\n-- nothing to do  "])("reports empty input", (input) => {
    expect(checkSql(input)).toMatchObject({ kind: "empty" });
    expect(formatSql(input)).toMatchObject({ kind: "empty" });
  });

  it.each([
    ["select ", "Add the rest"],
    ["select a from", "after FROM"],
    ["select a from t where", "after WHERE"],
    ["select a from t order by", "after ORDER BY"],
    ["select a from t where id=1 and", "after AND"],
    ["insert into", "after INTO"],
    ["select (1", "Unclosed parenthesis"],
    ["select 1)", "Unexpected )"],
    ["select 'unterminated", "Unclosed '"],
    ["select \");", "Unclosed \""],
    ["select `unclosed", "Unclosed `"],
    ["select [unclosed", "Unclosed ["],
    ["select 1 /* not closed", "Unclosed block comment"],
  ])("reports a confined, actionable error for %s", (input, message) => {
    const result = checkSql(input);
    expect(result).toMatchObject({ kind: "error" });
    expect(result).toEqual(formatSql(input));
    expect("message" in result && result.message).toContain(message);
  });

  it.each([
    ["this is not sql", "Unrecognized statement start"],
    ["WITH x AS (SELECT 1) SELECT 1 FROM x", "outside"],
    ["select 1 /* nested /* comment */", "Nested block comments"],
    ["select $$foo  FROM bar$$", "delimiter"],
    ["select q'[one '' two]'", "dialect-specific"],
    [String.raw`select 'one\' two'`, "Backslash-escaped delimiters"],
    ["select ARRAY[ARRAY[1,2]]", "dialect-specific"],
    ["select ['x] from [y']", "bracket syntax"],
    ["select [$$x] from [y$$]", "bracket syntax"],
    ["select [$tag$x] from [y$tag$]", "bracket syntax"],
    ["select [1 /* ] from [ */ ]", "bracket syntax"],
    ["select [1 -- ] from [\n]", "bracket syntax"],
    ["select [1, '🍋] where [two']", "bracket syntax"],
    ["select [ /* list */ 'x] as [y']", "bracket syntax"],
    ["select array ['x] from t [y']", "dialect-specific"],
    ["select array \t/* before */\n ['x] from t [y']", "dialect-specific"],
    ["select arr /* index */ ['x] from t [y']", "dialect-specific"],
    ["select f(a) ['x] from t [y']", "dialect-specific"],
    ["select t.from ['x] from t [y']", "dialect-specific"],
    ["select by ['x] from t [y']", "dialect-specific"],
    ["select set ['x] from t [y']", "dialect-specific"],
    ["select update ['x] from t [y']", "dialect-specific"],
    ["update t set x = set ['x] from t [y']", "dialect-specific"],
    ["select value::from", "Double-colon casts"],
    ["select value:: from", "Double-colon casts"],
    ["select 2--1, 'a\nfrom t -- b'", "space after --"],
    ["select 2---1", "space after --"],
    ["select 1 --note\nfrom t", "space after --"],
    ["select 1 --", "space after --"],
    ["select 1 -- note\rignored where 1=0", "bare carriage return"],
    ["select 1 -- note\r", "bare carriage return"],
    ["select 1 --\rignored\r\nfrom t", "bare carriage return"],
    ["select 1; select 2", "one statement at a time"],
    ["SELECT 1 UPDATE t SET n = 2", "one statement at a time"],
    ["UPDATE t SET n = 2 /* next */ DELETE FROM t", "one statement at a time"],
    ["delete from t insert into u values (1)", "one statement at a time"],
    ["delete from t select 2", "one statement at a time"],
    ["insert into t values (1) select 2", "one statement at a time"],
    ["insert into t select 1 drop table t", "one statement at a time"],
    ["select 1 select 2", "one top-level SELECT"],
    ["select 1 select .5", "one top-level SELECT"],
    ["select .5 select 1", "one top-level SELECT"],
    ["select 1. select 2", "one top-level SELECT"],
    ["select 1 select 0.5", "one top-level SELECT"],
    ["insert into t select .5 select 1", "one top-level SELECT"],
    ["select 1 /* next */ \n SeLeCt 2", "one top-level SELECT"],
    ["insert into t select 1 select 2", "one top-level SELECT"],
    ["select 1 union select 2", "not checked"],
  ])("keeps %s unchecked rather than calling it valid or rewriting it", (input, message) => {
    const result = checkSql(input);
    expect(result).toMatchObject({ kind: "unchecked" });
    expect(result).toEqual(formatSql(input));
    expect("message" in result && result.message).toContain(message);
  });
});
