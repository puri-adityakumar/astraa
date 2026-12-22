/**
 * Pure /help output builders used by builtins.ts without importing the registry.
 */
import { WEB_ONLY_TOOLS } from "./slugs";
import type { OutputBlock, TerminalCommand } from "./types";

/** Category grouping the built-in commands. */
export const BUILTIN_CATEGORY = "Built-ins";

export function webOnlyHelp(topic: string): OutputBlock | undefined {
  const name = topic.trim().replace(/^\//, "").toLowerCase();
  const label = name === "arcade" || name === "games"
    ? "Arcade"
    : WEB_ONLY_TOOLS.find(
        (tool) => tool.slug === name || tool.aliases.some((alias) => alias === name),
      )?.label;
  if (!label) return undefined;
  return { type: "text", text: `${label} · Web only. Switch with /legacy.` };
}

/** "/calculator, /calc" — the row key used in /help listings. */
export function commandKey(command: TerminalCommand): string {
  const names = ["/" + command.name, ...command.aliases.map((a) => `/${a}`)];
  return names.join(", ");
}

/** "Evaluate arithmetic expressions · live" — the row value used in /help. */
export function commandValue(command: TerminalCommand): string {
  const marker = command.status === "coming-soon" ? "coming soon" : "live";
  return `${command.summary} · ${marker}`;
}

/** Case-insensitive lookup by command name or alias. */
export function findHelpTopic(
  commands: readonly TerminalCommand[],
  topic: string,
): TerminalCommand | undefined {
  const needle = topic.trim().replace(/^\//, "").toLowerCase();
  if (needle === "") return undefined;
  return commands.find(
    (c) =>
      c.name.toLowerCase() === needle ||
      c.aliases.some((a) => a.toLowerCase() === needle),
  );
}

/**
 * Full /help output: one heading + one kv block per category (Built-ins
 * first), then keyboard tips.
 */
export function buildHelpOutput(
  commands: readonly TerminalCommand[],
  surface: "terminal" | "web" = "terminal",
): OutputBlock[] {
  const blocks: OutputBlock[] = [];
  const order: string[] = [];
  const byCategory = new Map<string, TerminalCommand[]>();
  for (const command of commands) {
    if (surface === "web" && command.name === "legacy") continue;
    const category = surface === "web" && ["theme", "tools", "browser"].includes(command.name)
      ? "In the Terminal"
      : command.category;
    let group = byCategory.get(category);
    if (!group) {
      group = [];
      byCategory.set(category, group);
      order.push(category);
    }
    group.push(command);
  }
  const categories = [...order].sort((a, b) => {
    if (a === BUILTIN_CATEGORY) return -1;
    if (b === BUILTIN_CATEGORY) return 1;
    return 0;
  });
  for (const category of categories) {
    const group = byCategory.get(category) ?? [];
    blocks.push({ type: "text", text: category });
    blocks.push({
      type: "kv",
      entries: group.map((command) => ({ key: commandKey(command), value: commandValue(command) })),
    });
  }
  if (surface === "terminal") {
    blocks.push(
      { type: "text", text: "Keyboard" },
      {
        type: "list",
        items: [
          "↑ / ↓ recall previous inputs",
          "Tab completes commands and flags",
          "Ctrl+L clears the screen",
        ],
      },
      { type: "text", text: "Web only · switch with /legacy" },
      { type: "list", items: ["Arcade", ...WEB_ONLY_TOOLS.map((tool) => tool.label)] },
    );
  } else {
    blocks.push(
      { type: "text", text: "Web pages" },
      {
        type: "kv",
        entries: [
          { key: "/arcade, /games", value: "Arcade" },
          ...WEB_ONLY_TOOLS.map(({ slug, aliases, label }) => ({
            key: [slug, ...aliases].map((name) => `/${name}`).join(", "),
            value: label,
          })),
        ],
      },
    );
  }
  blocks.push({
    type: "text",
    text: "Run /help <command> for usage, e.g. /help JSON. Try an example:",
  });
  const examples = commands
    .filter((command) => ["calculator", "units", "base64", "json"].includes(command.name))
    .flatMap((command) => {
      const example = inlineExample(command);
      return example ? [example] : [];
    });
  if (examples.length) blocks.push({ type: "list", items: examples, runnable: true });
  return blocks;
}

export function inlineExample(command: TerminalCommand): string | undefined {
  if (!command.slug || command.status !== "live") return undefined;
  return command.usage.find((usage) => usage.startsWith(`/${command.name} `));
}

/** /help <command> output: the command row plus its usage examples. */
export function buildCommandHelp(command: TerminalCommand): OutputBlock[] {
  if (command.help) {
    return [
      { type: "text", text: commandKey(command) },
      { type: "text", text: command.help },
      { type: "text", text: command.usage.join("\n") },
    ];
  }
  return [
    { type: "kv", entries: [{ key: commandKey(command), value: commandValue(command) }] },
    command.slug && command.status === "live"
      ? { type: "list", items: command.usage, runnable: true }
      : { type: "list", items: command.usage },
  ];
}
