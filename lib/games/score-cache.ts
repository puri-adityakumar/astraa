import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

import { NAME_PATTERN, TOP, type GameId, type Leader } from "./leaderboard";
import { storedSocial } from "./social";
import type { getCache } from "@vercel/functions";

const BOARD_SECONDS = 300;
const LOCAL_MS = 15_000;
const RETRY_SECONDS = 5;
const CACHE_TIMEOUT_MS = 400;
const QUERY_TIMEOUT_MS = 4500;

const generation = z.object({ id: z.uuid(), createdAt: z.int() });
const board = z.array(z.object({
  name: z.string().regex(NAME_PATTERN),
  score: z.int().positive(),
  social: storedSocial.optional(),
})).max(TOP);

type SharedCache = Pick<ReturnType<typeof getCache>, "get" | "set" | "delete" | "expireTag">;
type Generation = z.infer<typeof generation> & { owner?: boolean };
type Read = { id: string; until: number; value: Promise<Leader[]> };

async function withDeadline<T>(operation: () => Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      operation(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Leaderboard timed out")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function bestEffort<T>(operation: () => Promise<T>): Promise<T | undefined> {
  return withDeadline(operation, CACHE_TIMEOUT_MS).catch(() => undefined);
}

export class ScoreCache {
  private readonly reads = new Map<GameId, Read>();
  private readonly opening = new Map<GameId, Promise<Generation | undefined>>();
  private readonly bypassUntil = new Map<GameId, number>();
  private readonly invalidatedAt = new Map<GameId, number>();

  constructor(
    private readonly namespace: string,
    private readonly cache?: SharedCache,
  ) {}

  private async open(game: GameId, cache: SharedCache): Promise<Generation> {
    const key = `${this.namespace}:${game}`;
    const current = generation.safeParse(await cache.get(key));
    const oldest = Math.max(Date.now() - BOARD_SECONDS * 1000, this.invalidatedAt.get(game) ?? 0);
    if (current.success && current.data.createdAt >= oldest) return current.data;

    const next = { id: randomUUID(), createdAt: Date.now() };
    await cache.set(key, next, { ttl: BOARD_SECONDS, tags: [key] });
    const winner = generation.parse(await cache.get(key));
    if (winner.createdAt < oldest) throw new Error("Cache generation expired");
    return { ...winner, owner: winner.id === next.id };
  }

  private async load(
    epoch: Generation | undefined, query: () => Promise<Leader[]>,
  ): Promise<Leader[]> {
    const cache = this.cache;
    if (!epoch || !cache) return withDeadline(query, QUERY_TIMEOUT_MS);
    const key = `${this.namespace}:${epoch.id}`;
    const backoff = `${key}:offline`;
    const cached = epoch.owner ? undefined : await bestEffort(async () => {
      const value = await cache.get(key);
      if (value != null) return value;
      await delay(250);
      const [filled, offline] = await Promise.all([cache.get(key), cache.get(backoff)]);
      return filled ?? (offline ? "offline" : undefined);
    });
    if (cached === "offline") throw new Error("Leaderboard offline");
    const hit = board.safeParse(cached);
    if (hit.success) return hit.data;

    let leaders;
    try {
      leaders = await withDeadline(query, QUERY_TIMEOUT_MS);
    } catch (error) {
      await bestEffort(() => cache.set(backoff, true, { ttl: RETRY_SECONDS }));
      throw error;
    }
    await bestEffort(() => cache.set(key, [...leaders], { ttl: BOARD_SECONDS }));
    return leaders;
  }

  async read(game: GameId, query: () => Promise<Leader[]>): Promise<Leader[]> {
    const cache = this.cache;
    let epoch;
    if (cache && (this.bypassUntil.get(game) ?? 0) <= Date.now()) {
      const opening = this.opening.get(game) ?? bestEffort(() => this.open(game, cache));
      this.opening.set(game, opening);
      epoch = await opening;
      if (this.opening.get(game) === opening) {
        this.opening.delete(game);
        if (!epoch) this.bypassUntil.set(game, Date.now() + LOCAL_MS);
      }
    }
    const id = epoch?.id ?? "local";
    const hit = this.reads.get(game);
    if (hit && (!epoch || hit.id === id) && hit.until > Date.now()) return hit.value;

    const read: Read = {
      id,
      until: Date.now() + QUERY_TIMEOUT_MS + 2 * CACHE_TIMEOUT_MS,
      value: this.load(epoch, query),
    };
    this.reads.set(game, read);
    try {
      const leaders = await read.value;
      const expiry = epoch ? epoch.createdAt + BOARD_SECONDS * 1000 : Infinity;
      read.until = Math.min(Date.now() + LOCAL_MS, expiry);
      return leaders;
    } catch (error) {
      read.until = Date.now() + RETRY_SECONDS * 1000;
      throw error;
    }
  }

  async invalidate(game: GameId): Promise<void> {
    this.reads.delete(game);
    this.opening.delete(game);
    this.bypassUntil.delete(game);
    const cache = this.cache;
    if (!cache) return;
    this.invalidatedAt.set(game, Date.now());
    const key = `${this.namespace}:${game}`;
    await Promise.all([
      bestEffort(() => cache.delete(key)),
      bestEffort(() => cache.expireTag(key)),
    ]);
  }
}
