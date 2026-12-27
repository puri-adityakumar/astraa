import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/games/[game]/route";
import { GAME_IDS } from "./leaderboard";
import { deal } from "./memory/run";
import * as store from "./score-store";
import { getLeaders, postScore } from "./score-store";
import { issueTicket } from "./tickets";
import * as photos from "./x-photo";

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
      expect(statements[0]).toMatch(/SELECT name, score, .* AS social\s+FROM arcade_scores/);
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

describe.skipIf(!url)("Arcade score attribution", () => {
  const rankings = arcadeSchema(url!);
  const x = { platform: "x", handle: "player" } as const;
  const instagram = { platform: "instagram", handle: "my.game" } as const;

  it("only looks up accepted X runs and never reuses a previous score's social", async () => {
    const { sql } = rankings;
    const entry = { name: "PLAYER", score: 20, social: x };
    const lookup = vi.spyOn(photos, "xPhoto").mockResolvedValue("YWJj");
    try {
      const run = receipt();
      expect((await postScore(sql, "snake", entry, run))?.accepted).toBe(true);
      const board = [{ ...entry, social: { ...x, photo: "YWJj" } }];
      expect(await getLeaders(sql, "snake")).toEqual(board);
      expect(await postScore(sql, "snake", entry, run)).toBeNull();
      const retry = receipt();
      const tied = await postScore(sql, "snake", { ...entry, social: instagram }, retry);
      expect(tied).toEqual({ accepted: false, leaders: board });
      expect((await postScore(sql, "snake", entry, receipt()))?.accepted).toBe(false);
      const better = { ...entry, social: instagram, score: 21 };
      expect((await postScore(sql, "snake", better, retry))?.leaders).toEqual([better]);
      const plain = { name: entry.name, score: 22 };
      expect((await postScore(sql, "snake", plain, receipt()))?.leaders).toEqual([plain]);
      expect(await getLeaders(sql, "snake")).toEqual([plain]);
      expect(lookup).toHaveBeenCalledExactlyOnceWith("player");
    } finally {
      lookup.mockRestore();
    }
  });

  it("cannot attach a late X photo to a newer run or a legacy update", async () => {
    const { sql } = rankings;
    const entry = { name: "PLAYER", score: 1, social: x };
    let complete!: (photo: string) => void;
    const lookup = vi.spyOn(photos, "xPhoto").mockImplementationOnce(
      () => new Promise((resolve) => { complete = resolve; }),
    );
    try {
      const first = postScore(sql, "dino", entry, receipt());
      await vi.waitFor(() => expect(lookup).toHaveBeenCalledOnce());
      const better = { ...entry, score: 2, social: instagram };
      expect((await postScore(sql, "dino", better, receipt()))?.accepted).toBe(true);
      complete("YWJj");
      await first;
      expect(await getLeaders(sql, "dino")).toEqual([better]);
      await sql`UPDATE arcade_scores SET score = 3 WHERE game = 'dino'`;
      const legacy = { name: "PLAYER", score: 3 };
      expect((await postScore(sql, "dino", legacy, receipt()))?.leaders).toEqual([legacy]);
    } finally {
      lookup.mockRestore();
    }
  });

  it("accepts old clients and verifies the ticket and replay before any lookup", async () => {
    const secret = randomUUID();
    vi.stubEnv("ARCADE_DATABASE_URL", url);
    vi.stubEnv("ARCADE_TICKET_SECRET", secret);
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("VERCEL_ENV", undefined);
    const pool = vi.spyOn(store, "scoreStore").mockReturnValue(rankings.sql);
    const lookup = vi.spyOn(photos, "xPhoto").mockResolvedValue(null);
    const submit = (data: unknown) => POST(new Request("https://example.org/api/games/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }), { params: Promise.resolve({ game: "memory" }) });
    function validRun() {
      const { id, seed } = issueTicket("memory", secret, Date.now() - 5000);
      const moves = deal(seed).cards.sort((a, b) => a.value.localeCompare(b.value))
        .map((card) => card.id.toString(16)).join("");
      return { id, moves };
    }
    try {
      const first = { ...validRun(), name: "One" };
      expect((await submit({ ...first, social: { ...x, photo: "fake" } })).status).toBe(400);
      expect((await submit({ ...first, id: "bad", social: x })).status).toBe(409);
      expect((await submit({ ...first, moves: "abc", social: x })).status).toBe(422);
      expect(await (await submit(first)).json()).toEqual({
        accepted: true, leaders: [{ name: "ONE", score: 1000 }],
      });
      expect((await submit({ ...first, social: x })).status).toBe(409);
      expect(lookup).not.toHaveBeenCalled();
      const next = { ...validRun(), name: "Two", social: { ...x, handle: "@Player" } };
      const result = await submit(next);
      expect((await result.json()).leaders[1]).toEqual({ name: "TWO", score: 1000, social: x });
      expect(lookup).toHaveBeenCalledExactlyOnceWith("player");
    } finally {
      pool.mockRestore();
      lookup.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
