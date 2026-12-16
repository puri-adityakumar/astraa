import { currencies } from "@/lib/currency-data";
import { cryptocurrencies } from "@/lib/crypto-data";
import { getExchangeRate } from "@/lib/api";
import { convertAmount, isUsableRate, parseConversionAmount } from "@/lib/currency/conversion";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const EXAMPLE = "/currency 100 USD to EUR";
const WORKSPACE = "/currency --open";
const QUOTE_TIMEOUT_MS = 8000;

function quoteError(text: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text }] };
}

/** Where a command gets its exchange rate — lib/api's getExchangeRate in production. */
export type RateFetcher = (from: string, to: string) => Promise<number | null>;

/** Case-insensitive check against the 25 fiat ISO codes in lib/currency-data.ts. */
export function isFiatCode(code: string): boolean {
  const needle = code.toUpperCase();
  return currencies.some((c) => c.code === needle);
}

/** Case-insensitive check against the crypto symbols in lib/crypto-data.ts. */
export function isCryptoCode(code: string): boolean {
  const needle = code.toUpperCase();
  return cryptocurrencies.some((c) => c.symbol === needle);
}

/** Canonical amount echo: trims zeroes and normalises "100.0" → "100". */
function formatAmount(value: number): string {
  return String(value);
}

export async function runCurrency(
  args: string,
  fetchRate: RateFetcher,
): Promise<CommandResult> {
  const input = args.trim();
  if (input === "--open") {
    return { type: "open", slug: "currency" };
  }
  if (input === "" || /^(help|--help)$/i.test(input)) {
    return {
      type: "answer",
      output: [
        { type: "text", text: `Use fiat codes, e.g. ${EXAMPLE}.` },
        { type: "text", text: `For comparisons, swaps, or crypto-to-fiat, use ${WORKSPACE}.` },
      ],
    };
  }
  const tokens = input.split(/\s+/);
  if (tokens.length !== 4 || tokens[2]?.toLowerCase() !== "to") {
    return quoteError(`Use an amount, a source code, then “to” and a target code. Try ${EXAMPLE}.`);
  }
  const amount = parseConversionAmount(tokens[0] ?? "");
  const from = (tokens[1] ?? "").toUpperCase();
  const to = (tokens[3] ?? "").toUpperCase();
  if (amount === null) {
    return quoteError(`Enter a finite numeric amount. Try ${EXAMPLE}.`);
  }
  const sourceIsCrypto = isCryptoCode(from);
  const targetIsCrypto = isCryptoCode(to);
  if ((!sourceIsCrypto && !isFiatCode(from)) || (!targetIsCrypto && !isFiatCode(to))) {
    return quoteError(`Unknown currency code. Try ${EXAMPLE} or browse codes with ${WORKSPACE}.`);
  }
  if (targetIsCrypto) {
    return quoteError(`Astraa only quotes crypto into fiat. Use ${WORKSPACE} → Cryptocurrency.`);
  }
  if (sourceIsCrypto) {
    return quoteError(
      `For crypto-to-fiat, run ${WORKSPACE}, select Cryptocurrency, then set ${from} and ${to}.`,
    );
  }

  let rate: number | null | "timeout";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    rate = await Promise.race([
      fetchRate(from, to),
      new Promise<"timeout">((resolve) => {
        timer = setTimeout(() => resolve("timeout"), QUOTE_TIMEOUT_MS);
      }),
    ]);
  } catch {
    rate = null;
  } finally {
    clearTimeout(timer);
  }
  if (rate === "timeout") return quoteError(`The ${from} → ${to} quote timed out. Try again.`);
  if (!isUsableRate(rate)) {
    return quoteError(`No usable ${from} → ${to} quote. Check your connection and try again.`);
  }

  const value = convertAmount(amount, rate, "fiat");
  if (value === null) {
    return quoteError("The conversion exceeds the supported number range. Try a smaller amount.");
  }
  return {
    type: "answer",
    output: [
      {
        type: "text",
        text: `${formatAmount(amount)} ${from} = ${value} ${to}`,
      },
    ],
  };
}

export const currencyCommand: TerminalCommand = {
  name: "currency",
  aliases: ["fx"],
  summary: "Quick fiat quote, or open Currency for comparisons and crypto",
  usage: [EXAMPLE, "/currency 250 GBP to JPY", "/fx help", WORKSPACE],
  category: "Utilities",
  slug: "currency",
  status: "live",
  run(args: string, _ctx: CommandContext): Promise<CommandResult> {
    return runCurrency(args, getExchangeRate);
  },
};
