export type ConversionMode = "fiat" | "crypto";

export function parseConversionAmount(input: string): number | null {
  if (input.trim() === "") return null;
  const amount = Number(input);
  return Number.isFinite(amount) ? amount : null;
}

export function isUsableRate(rate: unknown): rate is number {
  return typeof rate === "number" && Number.isFinite(rate) && rate >= 0;
}

export function convertAmount(
  amount: number,
  rate: number | null,
  mode: ConversionMode,
): string | null {
  if (!isUsableRate(rate)) return null;
  const result = amount * rate;
  return Number.isFinite(result) ? result.toFixed(mode === "fiat" ? 2 : 6) : null;
}
