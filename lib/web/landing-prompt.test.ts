import { describe, expect, it, vi } from "vitest";

import { getUserFriendlyError } from "@/lib/error-handler";
import { SECRET_LIVE_TEXT } from "@/lib/terminal/live-text";
import { WEB_ONLY_TOOLS } from "@/lib/terminal/slugs";
import { answerPrompt, nextPromptAns, promptAnnouncement } from "./landing-prompt";

describe("landing prompt", () => {
  it("answers inline commands and plain arithmetic", async () => {
    expect(await answerPrompt("2 + 2")).toEqual({
      kind: "blocks",
      blocks: [expect.objectContaining({ text: "4" })],
      value: 4,
    });
    expect((await answerPrompt("/base64 hello"))?.kind).toBe("blocks");
  });

  it("retains numeric answers across commands and resets them on /clear", async () => {
    let ans = 0;
    const run = async (input: string) => {
      const answer = await answerPrompt(input, ans);
      if (answer) ans = nextPromptAns(ans, answer);
      return answer ? promptAnnouncement(answer) : "";
    };
    expect(await run("2+2")).toBe("4");
    expect(await run("Ans * 3")).toBe("12");
    await run("/base64 hello");
    await run("/markdown");
    await run("/calc 1 / 0");
    expect(await run("/calc Ans - 12")).toBe("= 0");
    expect(await run("Ans + 5")).toBe("5");
    await run("/clear");
    expect(await run("Ans * 3")).toBe("0");
  });

  it("announces only the hidden status for output containing a secret", () => {
    expect(promptAnnouncement({
      kind: "blocks",
      blocks: [{ type: "secret", secret: "fixture" }, { type: "text", text: "hint" }],
    })).toBe(SECRET_LIVE_TEXT);
  });

  it("shows Web help without offering Terminal keyboard controls or a switch to Web", async () => {
    const answer = await answerPrompt("/HELP");
    if (answer?.kind !== "blocks") throw new Error("Expected inline help");
    const text = promptAnnouncement(answer);
    expect(text).not.toMatch(/Tab completes|recall previous|Ctrl\+L|\/legacy|switch to web/i);
    expect(text).toContain("Markdown Viewer");
    expect(text).toContain("/calc");
    expect(answer.blocks.some((block) => block.type === "list" && block.runnable)).toBe(true);
  });

  it.each([
    ...WEB_ONLY_TOOLS.flatMap(({ slug, aliases }) =>
      [slug, ...aliases].map((name) => [name, `/tools/${slug}`] as const),
    ),
    ["games", "/arcade"],
    ["arcade", "/arcade"],
  ] as const)("links Web help for %s with or without a slash", async (topic, href) => {
    const page = { kind: "page", href };
    expect(await answerPrompt(`/help ${topic}`)).toEqual(page);
    expect(await answerPrompt(` /HELP /${topic.toUpperCase()} `)).toEqual(page);
  });

  it("maps registry failures without logging the input or raw exception", async () => {
    const input = "/base64 synthetic-input";
    const failure = new TypeError(`Failed to fetch ${input} synthetic-detail`);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.doMock("@/lib/terminal/registry", () => ({
      getCommands: vi.fn(),
      get runInput() {
        throw failure;
      },
    }));
    try {
      const answer = await answerPrompt(input);
      expect(answer).toEqual({
        kind: "blocks",
        blocks: [{ type: "error", text: getUserFriendlyError(failure).message }],
      });
      expect(log).toHaveBeenCalledOnce();
      expect(log.mock.calls[0]?.[1]).toMatchObject({
        context: { context: "Web landing prompt", operation: "command registry" },
        technical: getUserFriendlyError(failure).title,
      });
      expect(JSON.stringify(log.mock.calls)).not.toMatch(/base64|synthetic/);
    } finally {
      vi.doUnmock("@/lib/terminal/registry");
      log.mockRestore();
    }
  });

  it("ignores empty input", async () => {
    expect(await answerPrompt("   ")).toBeNull();
  });

  it("links to the tool page when a command would open a panel", async () => {
    expect(await answerPrompt("/json --open")).toEqual({ kind: "page", href: "/tools/json" });
  });

  it.each([
    ...WEB_ONLY_TOOLS.map(({ slug }) => [`/${slug}`, `/tools/${slug}`]),
    ["/md notes", "/tools/markdown"],
    ["/Snippet const a = 1", "/tools/snippet-generator"],
    ["/arcade", "/arcade"],
    ["/games", "/arcade"],
  ])("opens the Web page for %s", async (input, href) => {
    expect(await answerPrompt(input)).toEqual({ kind: "page", href });
  });

  it("never sends someone on Web to Web", async () => {
    expect(await answerPrompt("/legacy")).toEqual({
      kind: "blocks",
      blocks: [{ type: "text", text: "You're on Web already." }],
    });
    expect(await answerPrompt("/help /legacy")).toEqual(await answerPrompt("/legacy"));
  });

  it("clears on /clear and points Terminal-only commands at the Terminal", async () => {
    expect(await answerPrompt("/clear")).toEqual({ kind: "clear" });
    expect(await answerPrompt("/theme")).toEqual({ kind: "terminal" });
  });
});
