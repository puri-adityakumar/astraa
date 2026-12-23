import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { GAME_IDS } from "./leaderboard";
import { getLeaders, postScore } from "./score-store";

const url = process.env.ARCADE_TEST_DATABASE_URL;

function receipt() {
  return { uuid: randomUUID(), expires: new Date(Date.now() + 60_000) };
}

function arcadeSchema(databaseUrl: string) {
  const schema = "test_" + randomUUID().replaceAll("-", "");
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(databaseUrl, {
      connection: { search_path: schema, client_min_messages: "warning" },
    });
    await sql`CREATE SCHEMA ${sql(schema)}`;
    const connection = await sql.reserve();
    try {
      await connection.unsafe(readFileSync(new URL("../../db/arcade.sql", import.meta.url), "utf8"));
    } finally {
      connection.release();
    }
  });

  afterAll(async () => {
    if (!sql) return;
    try {
      await sql`DROP SCHEMA IF EXISTS ${sql(schema)} CASCADE`;
    } finally {
      await sql.end();
    }
  });
  return { schema, get sql() { return sql; } };
}

describe.skipIf(!url)("PostgreSQL arcade rankings", () => {
  const rankings = arcadeSchema(url!);
  const { schema } = arcadeSchema(url!);

  it("shares reads across pools and only invalidates after committed changes", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", schema);
    vi.stubEnv("RUNTIME_CACHE_DISABLE_BUILD_CACHE", "true");
    const statements: string[] = [];
    const workers = Array.from({ length: 4 }, () => postgres(url!, {
      connection: { search_path: schema },
      fetch_types: false,
      prepare: false,
      debug: (_, query) => { statements.push(query); },
    }));
    const burst = () => Promise.all(workers.flatMap((worker) =>
      Array.from({ length: 10 }, () => getLeaders(worker, "snake"))));
    const entry = { name: "BEST", score: 5 };
    const run = receipt();
    try {
      expect(await burst()).toEqual(Array(40).fill([]));
      expect(statements).toHaveLength(1);
      expect(statements[0]).toMatch(/SELECT name, score FROM arcade_scores/);
      await burst();
      expect(statements).toHaveLength(1);

      const writer = workers[0]!;
      expect((await postScore(writer, "snake", entry, run))?.accepted).toBe(true);
      statements.length = 0;
      expect(await burst()).toEqual(Array(40).fill([entry]));
      expect(statements).toHaveLength(1);
      expect((await postScore(writer, "snake", entry, receipt()))?.accepted).toBe(false);
      expect(await postScore(writer, "snake", entry, run)).toBeNull();
      statements.length = 0;
      expect(await burst()).toEqual(Array(40).fill([entry]));
      expect(statements).toHaveLength(0);
    } finally {
      vi.unstubAllEnvs();
      await Promise.all(workers.map((worker) => worker.end()));
    }
  });

  it.each(GAME_IDS)("maintains nine independent %s scores under contention", async (game) => {
    const { sql } = rankings;
    expect(await getLeaders(sql, game)).toEqual([]);
    const first = receipt();
    await postScore(sql, game, { name: "FIRST", score: 1 }, first);
    await Promise.all(Array.from({ length: 14 }, (_, i) =>
      postScore(sql, game, { name: `P${i}`, score: i + 2 }, receipt())));
    const leaders = await getLeaders(sql, game);
    expect(leaders.map((row) => row.score)).toEqual([15, 14, 13, 12, 11, 10, 9, 8, 7]);
    expect(await postScore(sql, game, { name: "REUSE", score: 20 }, first)).toBeNull();
    const before = await sql`SELECT count(*) FROM arcade_redemptions`;
    expect((await postScore(sql, game, { name: "TIE", score: 7 }, receipt()))?.accepted)
      .toBe(false);
    const collision = receipt();
    expect((await postScore(sql, game, { name: "P13", score: 14 }, collision))?.accepted)
      .toBe(false);
    expect(await sql`SELECT count(*) FROM arcade_redemptions`).toEqual(before);
    const same = receipt();
    const results = await Promise.all([16, 17].map((score) =>
      postScore(sql, game, { name: "P5", score }, same)));
    expect(results.filter((result) => result?.accepted)).toHaveLength(1);
    expect((await getLeaders(sql, game))[0]?.name).toBe("P5");
    expect(await sql`SELECT name FROM arcade_scores WHERE game = ${game}`).toHaveLength(9);

    const retry = await postScore(sql, game, { name: "SECOND", score: 14 }, collision);
    expect(retry?.accepted).toBe(true);
    expect(retry?.leaders).toContainEqual({ name: "P13", score: 15 });
    expect(retry?.leaders).toContainEqual({ name: "SECOND", score: 14 });
    expect(await postScore(sql, game, { name: "THIRD", score: 14 }, collision)).toBeNull();
    expect(await sql`SELECT run_id FROM arcade_redemptions WHERE run_id = ${collision.uuid}`)
      .toHaveLength(1);
    expect(await sql`SELECT name FROM arcade_scores WHERE game = ${game}`).toHaveLength(9);
  });
});
