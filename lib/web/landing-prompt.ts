import { WEB_ONLY_TOOLS } from "@/lib/terminal/slugs";
import type { OutputBlock } from "@/lib/terminal/types";

export type PromptAnswer =
  | { kind: "blocks"; blocks: OutputBlock[] }
  | { kind: "page"; href: string }
  | { kind: "terminal" }
  | { kind: "clear" };

/** The page behind a command the Terminal refuses because it only exists on Web. */
function webOnlyPage(input: string): string | null {
  const name = /^\s*\/([\w-]+)/.exec(input)?.[1]?.toLowerCase();
  if (!name) return null;
  if (name === "arcade" || name === "games") return "/arcade";
  const tool = WEB_ONLY_TOOLS.find(
    ({ slug, aliases }) => slug === name || aliases.some((alias) => alias === name),
  );
  return tool ? `/tools/${tool.slug}` : null;
}

/** Runs one line of the landing prompt through the Terminal's command engine. */
export async function answerPrompt(input: string): Promise<PromptAnswer | null> {
  const page = webOnlyPage(input);
  if (page) return { kind: "page", href: page };
  try {
    // Loaded on first use so the command engine stays out of the landing bundle.
    const { runInput } = await import("@/lib/terminal/registry");
    const result = await runInput(input, "foldout");
    if (!result) return null;
    switch (result.type) {
      case "answer":
        return { kind: "blocks", blocks: result.output };
      case "open":
      case "fallback":
        return { kind: "page", href: `/tools/${result.slug}` };
      case "builtin":
        if (result.action.kind === "clear") return { kind: "clear" };
        if (result.action.kind === "legacy") {
          return { kind: "blocks", blocks: [{ type: "text", text: "You're on Web already." }] };
        }
        return { kind: "terminal" };
      case "browser":
        return { kind: "terminal" };
    }
  } catch {
    const text = "The prompt didn't load. Check your connection and try again.";
    return { kind: "blocks", blocks: [{ type: "error", text }] };
  }
}
