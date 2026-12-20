import { randomInt, randomUUID } from "node:crypto";
import { z } from "zod";

import { MAX_TICKS, NAME_PATTERN, TOP, verifyRun, type Leader } from "@/lib/games/snake/run";
import { createRateLimiter } from "@/lib/rate-limit";
import { getRedis } from "@/lib/redis";

const KEY = `astraa:snake:v1:${process.env.VERCEL_ENV ?? "local"}`;
const limit = createRateLimiter({ prefix: `${KEY}:limit`, limit: 60, windowMs: 60_000 });
const submission = z.object({
  id: z.uuid(),
  name: z.string().trim().regex(NAME_PATTERN).toUpperCase(),
  moves: z.string().min(1).max(MAX_TICKS),
}).strict();

function reply(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function body(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > MAX_TICKS + 256) {
      await reader.cancel();
      return null;
    }
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

function leaders(rows: (string | number)[]): Leader[] {
  const result: Leader[] = [];
  for (let i = 0; i < rows.length; i += 2) {
    result.push({ name: String(rows[i]).slice(1), score: Number(rows[i + 1]) });
  }
  return result;
}

async function handle(request: Request): Promise<Response> {
  const redis = getRedis();
  if (!redis) return reply({ error: "Leaderboard offline" }, 503);
  if (!(await limit(request)).success) return reply({ error: "Try again in a minute" }, 429);
  const board = `${KEY}:top`;
  try {
    if (request.method === "GET") {
      const rows = await redis.zrange<(string | number)[]>(board, 0, TOP - 1, {
        rev: true, withScores: true,
      });
      return reply(leaders(rows));
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return reply({ error: "Expected JSON" }, 415);
    }
    const data = await body(request);
    if (data === "start") {
      const id = randomUUID();
      const seed = randomInt(2 ** 32);
      await redis.set(`${KEY}:${id}`, { seed, started: Date.now() }, { ex: 3600 });
      return reply({ id, seed });
    }
    const input = submission.safeParse(data);
    if (!input.success) return reply({ error: "Invalid run or nickname" }, 400);
    const { name, id, moves } = input.data;
    const run = await redis.getdel<{ seed: number; started: number }>(`${KEY}:${id}`);
    if (!run) return reply({ error: "Run expired or already posted" }, 409);
    const score = verifyRun(run.seed, moves, Date.now() - run.started);
    if (!score) return reply({ error: "Could not verify run" }, 422);
    const rows = await redis.eval<(string | number)[], (string | number)[]>(`
      redis.call('ZADD', KEYS[1], 'GT', ARGV[1], ARGV[2])
      redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -tonumber(ARGV[3]) - 1)
      return redis.call('ZREVRANGE', KEYS[1], 0, -1, 'WITHSCORES')
    `, [board], [score, `@${name}`, TOP]);
    return reply(leaders(rows));
  } catch {
    return reply({ error: "Leaderboard offline" }, 503);
  }
}

export { handle as GET, handle as POST };
