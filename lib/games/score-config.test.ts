import { randomBytes } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/games/[game]/route";
import { connectScores } from "./score-store";
import { readTicket } from "./tickets";

afterEach(() => vi.unstubAllEnvs());

it("uses verified TLS and only pool-compatible parameters for Neon", async () => {
  const host = "ep-example-pooler.us-east-2.aws.neon.tech";
  const sql = connectScores(`postgresql://${host}/arcade?sslmode=require&channel_binding=require`);
  try {
    expect(sql.options).toMatchObject({
      host: [host], ssl: "verify-full", prepare: false, fetch_types: false, max: 4,
    });
    expect(sql.options.connection).not.toHaveProperty("channel_binding");
    expect(sql.options.connection).not.toHaveProperty("statement_timeout");
    expect(() => connectScores("postgresql://ep-example.us-east-2.aws.neon.tech/arcade"))
      .toThrow("pooled endpoint");
  } finally {
    await sql.end();
  }
});

it("never uses production credentials on Preview, and starts without a connection", async () => {
  const secret = randomBytes(32).toString("hex");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("ARCADE_DATABASE_URL", "not-a-url");
  vi.stubEnv("ARCADE_TICKET_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("ARCADE_PREVIEW_DATABASE_URL", undefined);
  vi.stubEnv("ARCADE_PREVIEW_TICKET_SECRET", undefined);
  const url = "https://example.org/api/games/memory";
  const context = { params: Promise.resolve({ game: "memory" }) };
  const start = () => POST(new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify("start"),
  }), context);
  expect((await GET(new Request(url), context)).status).toBe(503);
  expect((await start()).status).toBe(503);
  vi.stubEnv("ARCADE_PREVIEW_DATABASE_URL", "not-a-url");
  vi.stubEnv("ARCADE_PREVIEW_TICKET_SECRET", secret);
  const response = await start();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  const ticket = await response.json();
  expect(readTicket("memory", ticket.id, secret)?.seed).toBe(ticket.seed);
  expect((await GET(new Request(url), context)).status).toBe(503);
});
