import { describe, expect, it } from "vitest";
import { SQL_CHECKED } from "@/lib/sql/format-sql";
import { sqlCommand, sqlReadyCommand } from "./sql";
import type { CommandContext } from "../types";

const ctx: CommandContext = { theme: "auto", commands: [sqlReadyCommand] };

describe("SQL activation candidate", () => {
  it("keeps its name, aliases and route, with activation independent of the stub", () => {
    expect(sqlReadyCommand).toMatchObject({
      name: sqlCommand.name, aliases: sqlCommand.aliases, slug: sqlCommand.slug, status: "live",
    });
    expect(sqlCommand.status).toBe("coming-soon");
  });

  it("opens only for standalone --open", () => {
    expect(sqlReadyCommand.run("--open", ctx)).toEqual({ type: "open", slug: "sql" });
    for (const input of ["", "format", "--open select 1", "select 1", "--invalid"]) {
      expect(sqlReadyCommand.run(input, ctx)).toMatchObject({
        type: "answer", output: [{ text: expect.stringContaining("/sql --open") }],
      });
    }
  });

  it("returns byte-faithful inline text, including a final line comment's spaces", () => {
    const result = sqlReadyCommand.run("format select 'candy  and  salt' -- comment  ", ctx);
    expect(result).toEqual({
      type: "answer",
      output: [{
        type: "code", code: "SELECT\n  'candy  and  salt' -- comment  ", language: "sql",
      }],
    });
  });

  it.each([
    ["select :from + :FROM as total", "SELECT\n  :from + :FROM AS total"],
    ["select :from", "SELECT\n  :from"],
    ["select @where, t.select from t", "SELECT\n  @where, t.select\nFROM\n  t"],
    ["select .5", "SELECT\n  .5"],
    ["select select.name, \"t\".select", "SELECT\n  select.name, \"t\".select"],
    ["insert into t select .5", "INSERT INTO t select .5"],
    ["insert into t select (select 1)", "INSERT INTO t select (select 1)"],
    ["select t.update from [t]", "SELECT\n  t.update\nFROM\n  [t]"],
    ["insert into t select 'x] from [y'", "INSERT INTO t select 'x] from [y'"],
  ])("keeps inline names and allowed SELECT contexts for %s", (sql, code) => {
    expect(sqlReadyCommand.run(`format ${sql}`, ctx)).toEqual({
      type: "answer", output: [{ type: "code", code, language: "sql" }],
    });
    expect(sqlReadyCommand.run(`check ${sql}`, ctx)).toEqual({
      type: "answer", output: [{ type: "text", text: SQL_CHECKED }],
    });
  });

  it.each([
    ["select array ['x] from t [y']", "bracket syntax"],
    ["select ['x] from [y']", "bracket syntax"],
    ["select [$$x] from [y$$]", "bracket syntax"],
    ["select [$tag$x] from [y$tag$]", "bracket syntax"],
    ["select [1 /* ] from [ */ ]", "bracket syntax"],
    ["SELECT 1 UPDATE t SET n = 2", "one statement at a time"],
    ["update t set n = 2 select n from t", "one statement at a time"],
    ["select array /* start */ ['x] from t [y']", "bracket syntax"],
    ["select 2--1", "space after --"],
    ["select 1 select 2", "one top-level SELECT"],
    ["select 1 select .5", "one top-level SELECT"],
    ["select .5 select 1", "one top-level SELECT"],
    ["select 1. select 2", "one top-level SELECT"],
    ["select 1 select 0.5", "one top-level SELECT"],
  ])("returns an unchecked answer without code or a panel for %s", (sql, reason) => {
    const message = new RegExp(`^Not checked.*${reason}`);
    for (const action of ["format", "check"]) {
      expect(sqlReadyCommand.run(`${action} ${sql}`, ctx)).toEqual({
        type: "answer",
        output: [{ type: "text", text: expect.stringMatching(message) }],
      });
    }
  });

  it("distinguishes checked, unchecked and incomplete statements, then recovers", () => {
    expect(sqlReadyCommand.run("check this is not sql", ctx)).toMatchObject({
      type: "answer", output: [{ type: "text", text: expect.stringMatching(/^Not checked/) }],
    });
    expect(sqlReadyCommand.run("check select id from", ctx)).toMatchObject({
      type: "answer", output: [{ type: "error", text: expect.stringContaining("after FROM") }],
    });
    expect(sqlReadyCommand.run("validate select 1", ctx)).toEqual({
      type: "answer", output: [{ type: "text", text: SQL_CHECKED }],
    });
  });

  it.each([
    "select 'a\r\nb'", "select 1 -- comment\nfrom t", "select 1 -- note\rignored where 1=0",
    "select 2--1, 'a\nfrom t -- b'", `select ${"1".repeat(2042)}`,
  ])(
    "sends multiline or oversized input to explicit editor usage only",
    (source) => {
      expect(sqlReadyCommand.run(`format ${source}`, ctx)).toMatchObject({
        type: "answer", output: [{ type: "error", text: expect.stringContaining("/sql --open") }],
      });
    },
  );
});
