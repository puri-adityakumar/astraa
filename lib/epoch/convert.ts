export type EpochUnit = "auto" | "s" | "ms";

type Instant = {
  milliseconds: number;
  seconds: string;
  iso: string;
  source: "s" | "ms" | "iso";
  hint: string;
};

type Conversion = Instant | { error: string };

const LIMIT = 8_640_000_000_000_000;
const RANGE_ERROR = "Outside the date range. Use up to ±8,640,000,000,000,000 milliseconds.";
const PRECISION_ERROR = "Use at most three fractional digits for seconds.";
const DATE = /^(\d{4}|[+-]\d{6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/i;

function instant(milliseconds: number, source: Instant["source"], hint: string): Conversion {
  if (!Number.isSafeInteger(milliseconds) || Math.abs(milliseconds) > LIMIT) {
    return { error: RANGE_ERROR };
  }
  const digits = String(Math.abs(milliseconds)).padStart(4, "0");
  const fraction = digits.slice(-3).replace(/0+$/, "");
  const whole = (milliseconds < 0 ? "-" : "") + digits.slice(0, -3);
  return {
    milliseconds,
    seconds: fraction ? `${whole}.${fraction}` : whole,
    iso: new Date(milliseconds).toISOString(),
    source,
    hint,
  };
}

function fromIso(input: string): Conversion {
  const zone = input.match(/(Z|[+-]\d{2}:?\d{2})$/i)?.[0];
  if (!zone) return { error: "Include a time and a zone: Z for UTC or an offset like +05:30." };
  const date = input.slice(0, -zone.length);
  const match = DATE.exec(date);
  if (!match) return { error: "Use ISO 8601, for example 2023-11-14T22:13:20.123Z." };
  const [, year, month, day, hour, minute, second = "00", fraction = ""] = match;
  const calendar = new Date(0);
  const yearInGregorianCycle = Number(year) % 400;
  calendar.setUTCFullYear(yearInGregorianCycle, Number(month) - 1, Number(day));
  if (year === "-000000" || calendar.getUTCMonth() + 1 !== Number(month) ||
      calendar.getUTCDate() !== Number(day)) {
    return { error: "Invalid calendar date. Check the year, month and day." };
  }
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) {
    return { error: "Invalid time. Use hours 00–23 and minutes and seconds 00–59." };
  }
  if (fraction.length > 3) return { error: PRECISION_ERROR };
  const offset = zone.replace(/^([+-]\d{2})(\d{2})$/, "$1:$2").toUpperCase();
  if (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4)) > 59) {
    return { error: "Invalid UTC offset. Use Z or an offset like +05:30." };
  }
  const timestamp = Date.parse(`${date.toUpperCase()}${offset}`);
  return instant(timestamp, "iso", offset === "Z" ? "UTC · Z" : `UTC${offset} · explicit offset`);
}

export function convertEpoch(value: string, source: EpochUnit | "iso"): Conversion {
  const input = value.trim();
  if (!input) return { error: "Enter a timestamp to convert." };
  if (source === "iso") return fromIso(input);

  const match = /^[+-]?(\d+)(?:\.(\d+))?$/.exec(input);
  if (!match) return { error: "Enter a Unix number or switch to ISO 8601 for a date." };
  const [, digits = "", fraction = ""] = match;
  if (source === "ms" && fraction) return { error: "Use whole milliseconds." };
  if (fraction.length > 3) return { error: PRECISION_ERROR };
  if (Number(digits) > LIMIT) return { error: RANGE_ERROR };

  let unit = source;
  if (unit === "auto") {
    if (fraction || Number(digits) === 0 || /^[1-9]\d{9}$/.test(digits)) unit = "s";
    else if (/^[1-9]\d{12}$/.test(digits)) unit = "ms";
    else return { error: "Ambiguous timestamp. Choose seconds or milliseconds." };
  }

  const magnitude = unit === "s" ? Number(digits + fraction.padEnd(3, "0")) : Number(digits);
  const milliseconds = input.startsWith("-") && magnitude ? -magnitude : magnitude;
  const basis = fraction
    ? "Fractional input"
    : `${digits.length} digit${digits.length === 1 ? "" : "s"}`;
  const name = unit === "s" ? "seconds" : "milliseconds";
  const hint = !magnitude && source === "auto"
    ? "Epoch zero · both units agree"
    : `${basis} · ${name} ${source === "auto" ? "inferred" : "selected"}`;
  return instant(milliseconds, unit, hint);
}

export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function epochEntries(
  result: Instant | null,
  timeZone: string | null = localTimeZone(),
): { key: string; value: string; copyText: string }[] {
  const iso = result?.iso ?? "";
  const seconds = result?.seconds ?? "";
  const milliseconds = result ? String(result.milliseconds) : "";
  const local = result && timeZone ? new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(/^(?:-|000[01])/.test(iso) ? { era: "short" } : {}),
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hourCycle: "h23",
  }).format(result.milliseconds) : "";
  return [
    { key: "ISO 8601 · UTC", value: iso, copyText: iso },
    {
      key: timeZone ? `Local · ${timeZone}` : "Local time",
      value: local,
      copyText: local ? `${local} ${timeZone}` : "",
    },
    { key: "Unix seconds", value: seconds, copyText: seconds },
    { key: "Unix milliseconds", value: milliseconds, copyText: milliseconds },
  ];
}
