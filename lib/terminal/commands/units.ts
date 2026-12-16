import {
  evaluateUnitConversion,
  UNIT_RANGE_ERROR,
  unitCategories,
  type Unit,
} from "@/lib/unit-conversions";
import type { CommandContext, CommandResult, TerminalCommand } from "../types";

const EXAMPLE = "/units 10 km to mi";
const WORKSPACE = "/units --open";

function usageError(reason: string): CommandResult {
  return { type: "answer", output: [{ type: "error", text: `${reason} Try ${EXAMPLE}.` }] };
}

/**
 * Temperature aliases are pinned deliberately: the lib's symbol "c" is the
 * speed of light, so plain "c"/"f"/"k" must map to °C/°F/K before any
 * generic symbol matching runs.
 */
const TOKEN_ALIASES: Record<string, { category: string; symbol: string }> = {
  c: { category: "Temperature", symbol: "°C" },
  f: { category: "Temperature", symbol: "°F" },
  k: { category: "Temperature", symbol: "K" },
  celsius: { category: "Temperature", symbol: "°C" },
  fahrenheit: { category: "Temperature", symbol: "°F" },
  kelvin: { category: "Temperature", symbol: "K" },
  meters: { category: "Length", symbol: "m" },
  kilometers: { category: "Length", symbol: "km" },
  miles: { category: "Length", symbol: "mi" },
  feet: { category: "Length", symbol: "ft" },
  inches: { category: "Length", symbol: "in" },
  yards: { category: "Length", symbol: "yd" },
  grams: { category: "Mass", symbol: "g" },
  kilograms: { category: "Mass", symbol: "kg" },
  pounds: { category: "Mass", symbol: "lb" },
  ounces: { category: "Mass", symbol: "oz" },
  liters: { category: "Volume", symbol: "L" },
  gallons: { category: "Volume", symbol: "gal" },
};

interface ResolvedUnit {
  unit: Unit;
  category: string;
}

/** Case-insensitive lookup by symbol, name or pluralised name. */
function resolveUnitToken(token: string): ResolvedUnit | undefined {
  const trimmed = token.trim();
  if (trimmed === "") return undefined;
  const needle = trimmed.toLowerCase();

  const aliased = TOKEN_ALIASES[needle];
  if (aliased) {
    const category = unitCategories.find((c) => c.name === aliased.category);
    const unit = category?.units.find((u) => u.symbol === aliased.symbol);
    if (category && unit) return { unit, category: category.name };
  }

  for (const category of unitCategories) {
    const exact = category.units.find(
      (u) => u.symbol === trimmed || u.name.toLowerCase() === needle,
    );
    if (exact) return { unit: exact, category: category.name };
  }
  for (const category of unitCategories) {
    const loose = category.units.find(
      (u) =>
        u.symbol.toLowerCase() === needle ||
        u.name.toLowerCase() === needle ||
        u.name.toLowerCase() === `${needle}s`,
    );
    if (loose) return { unit: loose, category: category.name };
  }
  return undefined;
}

function formatNumber(value: number): string {
  if (value !== 0 && Math.abs(value) < 1e-4) return value.toExponential();
  return String(Number(value.toFixed(4)));
}

export const unitsCommand: TerminalCommand = {
  name: "units",
  aliases: ["unit", "convert"],
  summary: "Convert inline or open the Units panel",
  usage: [EXAMPLE, "/units 100 c to f", WORKSPACE],
  category: "Utilities",
  slug: "units",
  status: "live",
  run(args: string, _ctx: CommandContext): CommandResult {
    const input = args.trim();
    if (input === "--open") {
      return { type: "open", slug: "units" };
    }
    if (input === "") {
      return {
        type: "answer",
        output: [
          { type: "text", text: `Try ${EXAMPLE}. Browse unit categories with ${WORKSPACE}.` },
        ],
      };
    }
    const tokens = input.split(/\s+/);
    if (tokens.length !== 4 || tokens[2]?.toLowerCase() !== "to") {
      return usageError("Use an amount, a source unit, then “to” and a target unit.");
    }
    const from = resolveUnitToken(tokens[1] ?? "");
    const to = resolveUnitToken(tokens[3] ?? "");
    if (!from || !to) {
      return usageError(`Unknown unit. Browse unit categories with ${WORKSPACE}.`);
    }
    if (from.category !== to.category) {
      return usageError("Choose two units from the same category.");
    }
    const result = evaluateUnitConversion(tokens[0] ?? "", from.unit, to.unit, from.category);
    if (result.type === "range") {
      return { type: "answer", output: [{ type: "error", text: UNIT_RANGE_ERROR }] };
    }
    if (result.type !== "result") {
      return usageError("Enter a numeric amount.");
    }
    const source = `${formatNumber(result.amount)} ${from.unit.symbol}`;
    const target = `${formatNumber(result.value)} ${to.unit.symbol}`;
    return {
      type: "answer",
      output: [{ type: "text", text: `${source} = ${target}` }],
    };
  },
};
