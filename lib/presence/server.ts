import { createHash, randomUUID } from "node:crypto";

import { isPresenceCounts } from "./counts";
import type { PresenceCounts } from "./counts";
import type { Redis } from "@upstash/redis";

const DAY = 86_400_000;
const WINDOW = 300_000;
const RECORD_VISIT = `
redis.call("ZADD", KEYS[1], "GT", ARGV[1], ARGV[2])
redis.call("PEXPIREAT", KEYS[1], ARGV[3])
local active = redis.call("ZCOUNT", KEYS[1], "(" .. ARGV[4], "+inf")
if KEYS[2] then
  if ARGV[5] ~= "" then redis.call("ZREM", KEYS[2], ARGV[5]) end
  active = active + redis.call("ZCOUNT", KEYS[2], "(" .. ARGV[4], "+inf")
end
return {redis.call("ZCARD", KEYS[1]), active}
`;

function digest(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

interface Visit {
  counts: PresenceCounts;
  cookie: string;
  expires: Date;
}

export async function recordVisit(
  redis: Pick<Redis, "eval">,
  cookie: string | undefined,
  now = Date.now(),
): Promise<Visit> {
  const day = Math.floor(now / DAY);
  const cutoff = now - WINDOW;
  const rollover = cutoff < day * DAY;
  const match = cookie?.match(/^(\d{1,8})\.([a-f0-9]{64})$/);
  const previous = rollover && Number(match?.[1]) === day - 1 ? match?.[2] : undefined;
  const current = Number(match?.[1]) === day ? match?.[2] : undefined;
  const id = current ?? digest(`${day}:${previous ?? randomUUID()}`);
  const expires = new Date((day + 1) * DAY + WINDOW);
  const key = "astraa:{presence}:";
  const keys = [`${key}${day}`];
  if (rollover) keys.push(`${key}${day - 1}`);

  const result = await redis.eval(RECORD_VISIT, keys, [
    now, digest(id), expires.getTime(), cutoff, previous ? digest(previous) : "",
  ]);
  if (!Array.isArray(result)) throw new Error("Invalid presence response");
  const counts = { today: result[0], active: result[1] };
  if (!isPresenceCounts(counts)) throw new Error("Invalid presence counts");
  return { counts, cookie: `${day}.${id}`, expires };
}
