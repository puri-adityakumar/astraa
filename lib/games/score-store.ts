import postgres from "postgres";

import { qualifies, TOP, type GameId, type Leader } from "./leaderboard";

let pool: postgres.Sql | undefined;

export function scoreStore(url: string): postgres.Sql {
  pool ??= postgres(url, {
    max: 4, idle_timeout: 20, connect_timeout: 4, prepare: false,
    connection: { statement_timeout: 4000 },
  });
  return pool;
}

async function standings(
  sql: postgres.Sql | postgres.TransactionSql, game: GameId,
): Promise<Leader[]> {
  return sql<Leader[]>`
    SELECT name, score FROM arcade_scores
    WHERE game = ${game}
    ORDER BY score DESC, achieved_at, name LIMIT ${TOP}
  `;
}

const cache = new Map<GameId, { leaders: Promise<Leader[]>; until: number }>();

export async function getLeaders(sql: postgres.Sql, game: GameId): Promise<Leader[]> {
  const hit = cache.get(game);
  if (hit && hit.until > Date.now()) return hit.leaders;
  const leaders = standings(sql, game);
  cache.set(game, { leaders, until: Date.now() + 15_000 });
  try {
    return await leaders;
  } catch (error) {
    if (cache.get(game)?.leaders === leaders) cache.delete(game);
    throw error;
  }
}

export async function postScore(
  sql: postgres.Sql, game: GameId, entry: Leader, run: { uuid: string; expires: Date },
) {
  const result = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('astraa:arcade'), hashtext(${game}))`;
    const leaders = await standings(tx, game);
    const used = await tx`SELECT 1 FROM arcade_redemptions WHERE run_id = ${run.uuid}`;
    if (used.length || run.expires.getTime() <= Date.now()) return null;
    const { name, score } = entry;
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
      INSERT INTO arcade_scores (game, name, score)
      VALUES (${game}, ${name}, ${score})
      ON CONFLICT (game, name) DO UPDATE
      SET score = EXCLUDED.score, achieved_at = EXCLUDED.achieved_at
    `;
    return { leaders: await standings(tx, game), accepted: true };
  });
  cache.delete(game);
  return result;
}
