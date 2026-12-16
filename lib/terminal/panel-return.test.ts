import { describe, expect, it } from "vitest";
import { closePanelTransition, initialPanel, popstatePanel, toolDocTitle } from "./panel-history";

describe("returning to a terminal history entry", () => {
  it("recovers pushed workspaces and command guides before the shell hears popstate", () => {
    for (const slug of ["sql", "music", "json", "password", "calculator"] as const) {
      const marker = { termPanel: slug, termPushOrigin: 42 };
      const entry = initialPanel(undefined, marker, `/tools/${slug}`, 42);
      expect(entry).toEqual({ panel: slug, pushed: true, title: toolDocTitle(slug) });
      expect(closePanelTransition(entry.pushed).kind).toBe("back");
    }
  });

  it("keeps direct links and replacements on the replace-to-home close path", () => {
    const replaced = { termPanel: "music" };
    for (const entry of [
      initialPanel("sql", null, "/tools/sql", 42),
      initialPanel("sql", replaced, "/tools/music", 42),
      popstatePanel(replaced, "/tools/music", 42),
      initialPanel("sql", { termPanel: "sql", termPushOrigin: 41 }, "/tools/sql", 42),
    ]) {
      expect(entry.panel).not.toBeNull();
      expect(closePanelTransition(entry.pushed)).toMatchObject({ kind: "replace", url: "/" });
    }
    expect(initialPanel("sql", replaced, "/tools/music").panel).toBe("music");
    expect(initialPanel("sql", {}, "/").panel).toBeNull();
  });

  it("ignores stale or malformed markers instead of opening an unrelated tool", () => {
    for (const path of ["/", "/tools", "/tools/json", "/games/snake"]) {
      expect(popstatePanel({ termPanel: "sql" }, path).panel).toBeNull();
    }
    for (const marker of [
      null, {}, { termPanel: 1 }, { termPanel: "unknown" },
      { termPanel: "sql", termPushOrigin: "yes" },
    ]) {
      expect(initialPanel(undefined, marker, "/tools/sql").panel).toBeNull();
    }
    expect(initialPanel("json", { termPanel: "sql" }, "/tools/json").panel).toBe("json");
  });
});
