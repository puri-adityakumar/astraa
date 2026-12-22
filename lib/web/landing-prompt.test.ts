import { describe, expect, it } from "vitest";

import { WEB_ONLY_TOOLS } from "@/lib/terminal/slugs";
import { answerPrompt } from "./landing-prompt";

describe("landing prompt", () => {
  it("answers inline commands and plain arithmetic", async () => {
    expect(await answerPrompt("2 + 2")).toEqual({
      kind: "blocks",
      blocks: [expect.objectContaining({ text: "4" })],
    });
    expect((await answerPrompt("/base64 hello"))?.kind).toBe("blocks");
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
  });

  it("clears on /clear and points Terminal-only commands at the Terminal", async () => {
    expect(await answerPrompt("/clear")).toEqual({ kind: "clear" });
    expect(await answerPrompt("/theme")).toEqual({ kind: "terminal" });
  });
});
