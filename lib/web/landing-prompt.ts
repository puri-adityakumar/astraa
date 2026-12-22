import { getUserFriendlyError, logError } from "@/lib/error-handler";
import { buildHelpOutput } from "@/lib/terminal/help";
import { outputToLiveText } from "@/lib/terminal/live-text";
import { parseInput } from "@/lib/terminal/parse";
import { WEB_ONLY_TOOLS } from "@/lib/terminal/slugs";
import type { OutputBlock } from "@/lib/terminal/types";

export type PromptAnswer =
  | { kind: "blocks"; blocks: OutputBlock[]; value?: number | undefined }
  | { kind: "page"; href: string }
  | { kind: "terminal" }
  | { kind: "clear" };

/** The page behind a command the Terminal refuses because it only exists on Web. */
function webOnlyPage(name: string): string | null {
  if (name === "arcade" || name === "games") return "/arcade";
  const tool = WEB_ONLY_TOOLS.find(
    ({ slug, aliases }) => slug === name || aliases.some((alias) => alias === name),
  );
  return tool ? `/tools/${tool.slug}` : null;
}

export function nextPromptAns(previous: number, answer: PromptAnswer): number {
  if (answer.kind === "clear") return 0;
  return answer.kind === "blocks" ? answer.value ?? previous : previous;
}

export function promptAnnouncement(answer: PromptAnswer): string {
  if (answer.kind === "clear") return "";
  if (answer.kind === "blocks") return outputToLiveText(answer.blocks);
  return answer.kind === "page" ? "Open the linked page." : "Switch to Terminal for this command.";
}

/** Runs one line of the landing prompt through the Terminal's command engine. */
export async function answerPrompt(input: string, ans = 0): Promise<PromptAnswer | null> {
  const parsed = parseInput(input);
  if (parsed.kind === "empty") return null;
  const name = parsed.kind === "command" ? parsed.name.toLowerCase() : "";
  const topic = parsed.kind === "command" && name === "help"
    ? parsed.args.trim().replace(/^\//, "").toLowerCase()
    : null;
  const page = webOnlyPage(topic ?? name);
  if (page) return { kind: "page", href: page };
  if (topic === "legacy" || name === "legacy") {
    return { kind: "blocks", blocks: [{ type: "text", text: "You're on Web already." }] };
  }
  try {
    // Loaded on first use so the command engine stays out of the landing bundle.
    const { getCommands, runInput } = await import("@/lib/terminal/registry");
    if (topic === "") return { kind: "blocks", blocks: buildHelpOutput(getCommands(), "web") };
    const result = await runInput(input, "foldout", ans);
    if (!result) return null;
    switch (result.type) {
      case "answer":
        return { kind: "blocks", blocks: result.output, value: result.value };
      case "open":
      case "fallback":
        return { kind: "page", href: `/tools/${result.slug}` };
      case "builtin":
        if (result.action.kind === "clear") return { kind: "clear" };
        return { kind: "terminal" };
      case "browser":
        return { kind: "terminal" };
    }
  } catch (error) {
    const { title, message } = getUserFriendlyError(error);
    logError(new Error(title), { context: "Web landing prompt", operation: "command registry" });
    return { kind: "blocks", blocks: [{ type: "error", text: message }] };
  }
}
