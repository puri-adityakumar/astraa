import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { issueTicket, readTicket } from "./tickets";
import { GAME_IDS } from "./leaderboard";

const key = randomBytes(32).toString("hex");

describe("arcade tickets", () => {
  it.each(GAME_IDS)("binds a one-hour ticket to its %s run", (game) => {
    const { id, seed } = issueTicket(game, key, 1000);
    expect(readTicket(game, id, key, 1000)).toMatchObject({ seed, elapsed: 0 });
    expect(readTicket(game, id, key, 3_600_999)?.elapsed).toBe(3_599_999);
    expect(readTicket(game, id, key, 3_601_000)).toBeNull();
    expect(readTicket(game, id, key, 999)).toBeNull();
    expect(readTicket(game, id, key + "x", 1000)).toBeNull();
    expect(readTicket(game === "snake" ? "memory" : "snake", id, key, 1000)).toBeNull();
    expect(readTicket(game, "x" + id, key, 1000)).toBeNull();
    expect(readTicket(game, id + ".extra", key, 1000)).toBeNull();
    expect(readTicket(game, id.split(".")[0]!, key, 1000)).toBeNull();
  });
});
