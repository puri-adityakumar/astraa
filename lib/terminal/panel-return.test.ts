import { describe, expect, it } from "vitest";
import { closePanelTransition, initialPanel, popstatePanel, toolDocTitle } from "./panel-history";
import { TERMINAL_TOOL_SLUGS, WEB_ONLY_TOOLS } from "./slugs";

describe("returning to a terminal history entry", () => {
  it("recovers pushed workspaces and command guides before the shell hears popstate", () => {
    for (const slug of TERMINAL_TOOL_SLUGS) {
      const marker = { termPanel: slug, termPushOrigin: 42 };
      const entry = initialPanel(undefined, marker, `/tools/${slug}`, 42);
      expect(entry).toEqual({ panel: slug, pushed: true, title: toolDocTitle(slug) });
      expect(closePanelTransition(entry.pushed).kind).toBe("back");
    }
  });

  it("keeps direct links and replacements on the replace-to-home close path", () => {
    const replaced = { termPanel: "json" };
    for (const entry of [
      initialPanel("sql", null, "/tools/sql", 42),
      initialPanel("sql", replaced, "/tools/json", 42),
      popstatePanel(replaced, "/tools/json", 42),
      initialPanel("sql", { termPanel: "sql", termPushOrigin: 41 }, "/tools/sql", 42),
    ]) {
      expect(entry.panel).not.toBeNull();
      expect(closePanelTransition(entry.pushed)).toMatchObject({ kind: "replace", url: "/" });
    }
    expect(initialPanel("sql", replaced, "/tools/json").panel).toBe("json");
    expect(initialPanel("sql", {}, "/").panel).toBeNull();
  });

  it("never restores Web-only tools from old bookmarks or history entries", () => {
    for (const { slug } of WEB_ONLY_TOOLS) {
      const path = `/tools/${slug}`;
      const marker = { termPanel: slug, termPushOrigin: 42 };
      expect(initialPanel(slug, null, path).panel).toBeNull();
      expect(initialPanel(undefined, marker, path, 42).panel).toBeNull();
      expect(popstatePanel(marker, path, 42).panel).toBeNull();
    }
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
