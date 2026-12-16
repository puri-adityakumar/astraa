import { createHashResult, hashAlgorithms } from "@/lib/hash";
import type { HashAlgorithm } from "@/lib/hash";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const ALGORITHM_ALIASES: Readonly<Record<string, string>> = {
  "sha-1": "sha1",
  "sha-256": "sha256",
  "sha-512": "sha512",
  sha3256: "sha3-256",
  sha3512: "sha3-512",
};
const WORKSPACE = "/hash --open";

function findAlgorithm(value: string): HashAlgorithm | undefined {
  const token = value.toLowerCase();
  const id = Object.hasOwn(ALGORITHM_ALIASES, token) ? ALGORITHM_ALIASES[token] : token;
  return hashAlgorithms.find((algorithm) => algorithm.id === id);
}

function splitFirst(input: string): [string, string] {
  const boundary = input.search(/\s/);
  return boundary === -1
    ? [input, ""]
    : [input.slice(0, boundary), input.slice(boundary).trimStart()];
}

export const hashCommand: TerminalCommand = {
  name: "hash",
  aliases: [],
  summary: "Hash public text inline; use /hash --open for private text or files",
  usage: ["/hash sha512 hello", "/hash hello", "/hash --help", WORKSPACE],
  category: "Utilities",
  slug: "hash",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    const input = args.trim();
    if (input === "--open") return { type: "open", slug: "hash" };

    if (input === "") {
      return {
        type: "answer",
        output: [
          { type: "text", text: "Try /hash hello or /hash sha512 hello. See /hash --help." },
          { type: "text", text: `Use ${WORKSPACE} for private text or files, not the prompt.` },
        ],
      };
    }
    const [first, rest] = splitFirst(input);
    if (first === "--help" && !rest) {
      return {
        type: "answer",
        output: [
          { type: "text", text: "Use only public, single-line text at the prompt." },
          { type: "text", text: `Use ${WORKSPACE} for the private text and file editor.` },
          {
            type: "list",
            items: [
              "/hash sha512 hello — choose an algorithm",
              "/hash hello — defaults to SHA-256",
              "/hash --algorithm sha512 hello — require a supported algorithm",
              "/hash -- sha512 hello — hash the literal text “sha512 hello”",
              `Algorithms: ${hashAlgorithms.map((algorithm) => algorithm.id).join(", ")}`,
            ],
          },
        ],
      };
    }

    const [token, payload] = first === "--algorithm" ? splitFirst(rest) : [first, rest];
    const named = first === "--" ? undefined : findAlgorithm(token);
    if (first === "--algorithm" && !named) {
      return {
        type: "answer",
        output: [{
          type: "error",
          text: "Choose a supported algorithm. See /hash --help for the names and examples.",
        }],
      };
    }

    const text = first === "--" || named ? payload : input;
    if (!text) {
      return {
        type: "answer",
        output: [{
          type: "error",
          text: `Add public text, e.g. /hash sha512 hello. For private text, use ${WORKSPACE}.`,
        }],
      };
    }

    const algorithm = named ?? hashAlgorithms.find((choice) => choice.id === "sha256");
    if (!algorithm) {
      return {
        type: "answer",
        output: [{ type: "error", text: "SHA-256 is unavailable. See /hash --help for options." }],
      };
    }
    const result = createHashResult(text, algorithm);
    return {
      type: "answer",
      output: [
        {
          type: "text",
          text: `${result.algorithm.name} · text · ${result.byteLength} ` +
            (result.byteLength === 1 ? "byte" : "bytes"),
        },
        { type: "code", code: result.digest },
      ],
    };
  },
};
