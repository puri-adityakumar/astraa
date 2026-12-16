import {
  decodeToText,
  encodeText,
  validateBase64,
} from "@/lib/base64";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const WORKSPACE = "/base64 --open";
const ENCODE_EXAMPLE = "/base64 encode hello";
const DECODE_EXAMPLE = "/base64 decode aGVsbG8=";

function base64Error(text: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text }] };
}

export const base64Command: TerminalCommand = {
  name: "base64",
  aliases: ["b64"],
  summary: "Encode or decode inline; use /base64 --open for files or private text",
  usage: [
    "/base64 hello",
    ENCODE_EXAMPLE,
    DECODE_EXAMPLE,
    "/base64 -d aGVsbG8=",
    WORKSPACE,
  ],
  category: "Developer Tools",
  slug: "base64",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    const input = args.trim();
    if (input === "--open") {
      return { type: "open", slug: "base64" };
    }
    if (input === "") {
      return {
        type: "answer",
        output: [
          { type: "text", text: `Try ${ENCODE_EXAMPLE} or ${DECODE_EXAMPLE}.` },
          { type: "text", text: `For files, URL-safe Base64, or private text, use ${WORKSPACE}.` },
        ],
      };
    }

    const encoding = (text: string): CommandResult => ({
      type: "answer",
      output: [{ type: "code", code: encodeText(text, { urlSafe: false, wrap76: false }) }],
    });

    const firstSpace = input.indexOf(" ");
    const keyword = firstSpace === -1 ? input : input.slice(0, firstSpace);
    const rest =
      firstSpace === -1 ? "" : input.slice(firstSpace + 1).trimStart();
    // Keywords are case-insensitive; the payload after them keeps its case.
    const keywordLower = keyword.toLowerCase();

    if (keywordLower === "encode") {
      if (rest === "") {
        return base64Error(`Add text to encode. Try ${ENCODE_EXAMPLE}.`);
      }
      return encoding(rest);
    }
    if (keywordLower === "decode" || keywordLower === "-d") {
      if (rest === "") return base64Error(`Add Base64 to decode. Try ${DECODE_EXAMPLE}.`);
      const validation = validateBase64(rest, { urlSafe: false });
      if (!validation.ok) {
        const reason = validation.reason === "bad padding"
          ? "Check the Base64 length and trailing = padding."
          : `Use standard Base64 characters. For URL-safe input, use ${WORKSPACE}.`;
        return base64Error(`${reason} Try ${DECODE_EXAMPLE}.`);
      }
      return {
        type: "answer",
        output: [
          { type: "code", code: decodeToText(rest, { urlSafe: false, wrap76: false }) },
        ],
      };
    }

    return encoding(input);
  },
};
