export interface PresenceCounts {
  today: number;
  active: number;
}

export function isPresenceCounts(value: unknown): value is PresenceCounts {
  if (!value || typeof value !== "object") return false;
  const { today, active } = value as Record<string, unknown>;
  return [today, active].every((n) => typeof n === "number" && Number.isSafeInteger(n) && n > 0);
}
