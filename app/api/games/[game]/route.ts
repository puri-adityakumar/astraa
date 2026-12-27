import { z } from "zod";

import { verifyRun as dino } from "@/lib/games/dino/run";
import { GAME_IDS, MAX_MOVES, NAME_PATTERN } from "@/lib/games/leaderboard";
import { verifyRun as memory } from "@/lib/games/memory/run";
import { getLeaders, postScore, scoreStore } from "@/lib/games/score-store";
import { verifyRun as snake } from "@/lib/games/snake/run";
import { socialSchema } from "@/lib/games/social";
import { verifyRun as sudoku } from "@/lib/games/sudoku/run";
import { issueTicket, readTicket } from "@/lib/games/tickets";
import { verifyRun as wayfinder } from "@/lib/games/wayfinder/run";
import { verifyRun as wordSearch } from "@/lib/games/word-search/run";
import { clientIdentifier, MemoryFixedWindow } from "@/lib/rate-limit";

const games = z.enum(GAME_IDS);
const verifiers = { snake, dino, memory, wayfinder, sudoku, "word-search": wordSearch };
const limit = new MemoryFixedWindow(60, 60_000, 10_000);
const submission = z.object({
  id: z.string().max(256),
  name: z.string().trim().regex(NAME_PATTERN).toUpperCase(),
  social: socialSchema.optional(),
  moves: z.string().min(1).max(MAX_MOVES),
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
    if (text.length > MAX_MOVES + 512) {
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

async function handle(
  request: Request, context: { params: Promise<{ game: string }> },
): Promise<Response> {
  const parsed = games.safeParse((await context.params).game);
  if (!parsed.success) return reply({ error: "Unknown game" }, 404);
  const game = parsed.data;
  const preview = process.env.VERCEL_ENV === "preview" ||
    (process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "production");
  const url = preview ? process.env.ARCADE_PREVIEW_DATABASE_URL : process.env.ARCADE_DATABASE_URL;
  const secret = preview
    ? process.env.ARCADE_PREVIEW_TICKET_SECRET
    : process.env.ARCADE_TICKET_SECRET;
  if (!url || !secret || secret.length < 32) return reply({ error: "Leaderboard offline" }, 503);
  if (!limit.check(`${game}:${clientIdentifier(request)}`)) {
    return reply({ error: "Try again in a minute" }, 429);
  }
  try {
    if (request.method === "GET") {
      return reply(await getLeaders(scoreStore(url), game));
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return reply({ error: "Expected JSON" }, 415);
    }
    const data = await body(request);
    if (data === "start") return reply(issueTicket(game, secret));
    const input = submission.safeParse(data);
    if (!input.success) return reply({ error: "Invalid run, name or social handle" }, 400);
    const { name, social, id, moves } = input.data;
    const run = readTicket(game, id, secret);
    if (!run) return reply({ error: "Run expired or already posted" }, 409);
    const score = verifiers[game](run.seed, moves, run.elapsed);
    if (!score) return reply({ error: "Could not verify run" }, 422);
    const result = await postScore(scoreStore(url), game, { name, score, social }, run);
    return result ? reply(result) : reply({ error: "Run expired or already posted" }, 409);
  } catch {
    return reply({ error: "Leaderboard offline" }, 503);
  }
}

export { handle as GET, handle as POST };
