import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import type { GameId, Ticket } from "./leaderboard";

const LIFETIME = 3_600_000;
const payload = z.object({
  uuid: z.uuid(),
  seed: z.uint32(),
  started: z.int().nonnegative(),
});

function sign(game: GameId, text: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${game}:${text}`).digest();
}

export function issueTicket(game: GameId, secret: string, now = Date.now()): Ticket {
  const seed = randomInt(2 ** 32);
  const data = JSON.stringify({ uuid: randomUUID(), seed, started: now });
  const text = Buffer.from(data).toString("base64url");
  const tag = sign(game, text, secret).toString("base64url");
  return { id: `${text}.${tag}`, seed };
}

export function readTicket(game: GameId, id: string, secret: string, now = Date.now()) {
  const [text, tag, ...extra] = id.split(".");
  if (!text || !tag || extra.length) return null;
  const expected = sign(game, text, secret);
  const actual = Buffer.from(tag, "base64url");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const { uuid, seed, started } = payload.parse(JSON.parse(Buffer.from(text, "base64url").toString()));
  const elapsed = now - started;
  if (elapsed < 0 || elapsed >= LIFETIME) return null;
  return { uuid, seed, elapsed, expires: new Date(started + LIFETIME) };
}
