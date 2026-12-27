import { createHash } from "node:crypto";
import { getCache } from "@vercel/functions";
import postgres from "postgres";

import { qualifies, TOP, type GameId, type Leader } from "./leaderboard";
import { ScoreCache } from "./score-cache";
import { storedSocial } from "./social";
import { xPhoto } from "./x-photo";

let pool: postgres.Sql | undefined;
const caches = new WeakMap<postgres.Sql, ScoreCache>();

function cacheFor(sql: postgres.Sql): ScoreCache {
  const existing = caches.get(sql);
  if (existing) return existing;
  const { host, port, database } = sql.options;
  const scope = createHash("sha256").update(JSON.stringify([host, port, database])).digest("hex");
  const cache = new ScoreCache(
    `arcade:v2:${process.env.VERCEL_ENV}:${scope}`,
    process.env.VERCEL === "1" ? getCache({ keyHashFunction: (key) => key }) : undefined,
  );
  caches.set(sql, cache);
  return cache;
}

export function connectScores(url: string): postgres.Sql {
  const uri = new URL(url);
  const neon = uri.hostname.endsWith(".neon.tech");
  if (neon) {
    if (!uri.hostname.includes("-pooler.")) throw new Error("Use the Neon pooled endpoint");
    uri.search = "?sslmode=verify-full";
  }
  return postgres(uri.href, {
    max: 4, idle_timeout: 20, connect_timeout: 4, prepare: false, fetch_types: false,
    connection: neon ? {} : { statement_timeout: 4000 },
  });
}

export function scoreStore(url: string): postgres.Sql {
  pool ??= connectScores(url);
  return pool;
}

async function standings(
  sql: postgres.Sql | postgres.TransactionSql, game: GameId,
): Promise<Leader[]> {
  const rows = await sql<{ name: string; score: number; social: unknown }[]>`
    SELECT name, score, CASE WHEN social->>'score' = score::text THEN social - 'score' END AS social
    FROM arcade_scores
    WHERE game = ${game}
    ORDER BY score DESC, achieved_at, name LIMIT ${TOP}
  `;
  return rows.map(({ name, score, social }) => {
    if (!social) return { name, score };
    const profile = storedSocial.safeParse(social);
    return profile.success ? { name, score, social: profile.data } : { name, score };
  });
}

export async function getLeaders(sql: postgres.Sql, game: GameId): Promise<Leader[]> {
  return cacheFor(sql).read(game, () => standings(sql, game));
}

export async function postScore(
  sql: postgres.Sql, game: GameId, entry: Leader, run: { uuid: string; expires: Date },
) {
  const result = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('astraa:arcade'), hashtext(${game}))`;
    const leaders = await standings(tx, game);
    const used = await tx`SELECT 1 FROM arcade_redemptions WHERE run_id = ${run.uuid}`;
    if (used.length || run.expires.getTime() <= Date.now()) return null;
    const { name, score, social } = entry;
    if (!qualifies(leaders, score, name)) return { leaders, accepted: false };

    await tx`DELETE FROM arcade_redemptions WHERE expires_at <= NOW()`;
    await tx`
      INSERT INTO arcade_redemptions (run_id, expires_at) VALUES (${run.uuid}, ${run.expires})
    `;
    const last = leaders[TOP - 1];
    if (last && !leaders.some((leader) => leader.name === name)) {
      await tx`DELETE FROM arcade_scores WHERE game = ${game} AND name = ${last.name}`;
    }
    await tx`
      INSERT INTO arcade_scores (game, name, score, social)
      VALUES (${game}, ${name}, ${score}, ${social
        ? tx.json({ platform: social.platform, handle: social.handle, score }) : null})
      ON CONFLICT (game, name) DO UPDATE
      SET score = EXCLUDED.score, achieved_at = EXCLUDED.achieved_at, social = EXCLUDED.social
    `;
    return { leaders: await standings(tx, game), accepted: true };
  });
  if (result?.accepted) {
    const posted = result.leaders.find((leader) => leader.name === entry.name);
    if (posted?.social?.platform === "x") {
      const photo = await xPhoto(posted.social.handle);
      if (photo) {
        const saved = await sql`
          UPDATE arcade_scores SET social = social || jsonb_build_object('photo', ${photo}::text)
          WHERE game = ${game} AND name = ${posted.name} AND score = ${posted.score}
            AND social->>'platform' = 'x' AND social->>'handle' = ${posted.social.handle}
        `.catch(() => null);
        if (saved?.count) posted.social.photo = photo;
      }
    }
    await cacheFor(sql).invalidate(game);
  }
  return result;
}
