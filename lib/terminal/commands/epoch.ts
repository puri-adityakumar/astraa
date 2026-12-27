import { convertEpoch, epochEntries, type EpochUnit } from "@/lib/epoch/convert";
import { buildCommandHelp } from "../help";
import type { CommandResult, TerminalCommand } from "../types";

const FLAGS = [
  { name: "--s", summary: "Unix seconds (up to three decimal places)" },
  { name: "--ms", summary: "Whole Unix milliseconds" },
  { name: "--help", summary: "Show examples" },
];

function error(text: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text }] };
}

export const epochCommand: TerminalCommand = {
  name: "epoch",
  aliases: [],
  category: "Utilities",
  slug: "epoch",
  status: "live",
  summary: "Convert Unix timestamps and ISO 8601 dates",
  usage: [
    "/epoch 1700000000123 --ms",
    "/epoch 1700000000.123 --s",
    "/epoch 2023-11-15T03:43:20.123+05:30",
  ],
  flags: (args) => args.includes("--")
    ? []
    : FLAGS.filter(({ name }) => !args || name !== "--help"),
  run(args): CommandResult {
    const input = args.trim();
    if (!input || /^(?:help|--help|open|--open)$/i.test(input)) {
      return {
        type: "answer",
        ...(/^open$/i.test(input) ? { guide: "epoch" } : {}),
        output: [
          ...buildCommandHelp(epochCommand),
          {
            type: "text",
            text: "10 digits → seconds, 13 → milliseconds. Use --s or --ms to override. "
              + "ISO dates need Z or an offset.",
          },
        ],
      };
    }

    let unit: EpochUnit = "auto";
    let value = "";
    for (const token of input.split(/\s+/)) {
      if (token === "--s" || token === "--ms") {
        if (unit !== "auto") return error("Choose one unit: --s or --ms.");
        unit = token === "--s" ? "s" : "ms";
      } else if (value || token.startsWith("--")) {
        return error("Use /epoch <timestamp> [--s | --ms]. See /help epoch for examples.");
      } else {
        value = token;
      }
    }
    const iso = /^(?:\d{4}|[+-]\d{6})-/.test(value);
    if (iso && unit !== "auto") return error("Use --s or --ms only with a Unix timestamp.");
    const result = convertEpoch(value, iso ? "iso" : unit);
    if ("error" in result) {
      return error(iso || unit !== "auto"
        ? result.error
        : `${result.error} Use --s for seconds or --ms for milliseconds.`);
    }
    return {
      type: "answer",
      output: [
        { type: "text", text: result.hint },
        { type: "kv", entries: epochEntries(result) },
      ],
    };
  },
};
