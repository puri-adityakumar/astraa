import { describe, expect, it } from "vitest";
import { lofiCommand, musicCommand, parseMusicAction } from "@/lib/terminal/commands/music";
import type { CommandContext } from "@/lib/terminal/types";

const ctx: CommandContext = { theme: "auto", commands: [musicCommand] };

describe("musicCommand", () => {
  it("is registered under the music slug as coming soon", () => {
    expect(musicCommand.name).toBe("music");
    expect(musicCommand.aliases).toEqual([]);
    expect(musicCommand.slug).toBe("music");
    expect(musicCommand.status).toBe("coming-soon");
    expect(musicCommand.category).toBe("Utilities");
  });

  it("answers the coming-soon line for bare args", () => {
    expect(musicCommand.run("", ctx)).toEqual({
      type: "answer",
      output: [{ type: "text", text: "Music is coming soon." }],
    });
  });

  it("answers the same coming-soon line and ignores args", () => {
    expect(musicCommand.run("now please", ctx)).toEqual({
      type: "answer",
      output: [{ type: "text", text: "Music is coming soon." }],
    });
    expect(musicCommand.run("lofi beats 24/7", ctx)).toEqual({
      type: "answer",
      output: [{ type: "text", text: "Music is coming soon." }],
    });
  });

  it("never opens a panel or falls back", () => {
    for (const args of ["", "now please", "   "]) {
      const result = musicCommand.run(args, ctx);
      if (result instanceof Promise) throw new Error("unexpected async result");
      expect(result.type).toBe("answer");
    }
  });
});

describe("lofiCommand (not yet registered for discovery)", () => {
  it("keeps the music slug and adds a lofi alias", () => {
    expect(lofiCommand.name).toBe(musicCommand.name);
    expect(lofiCommand.slug).toBe(musicCommand.slug);
    expect(lofiCommand.aliases).toEqual(["lofi"]);
  });

  it("only opens on explicit open, without side effects on usage or errors", () => {
    expect(lofiCommand.run(" OPEN ", ctx)).toEqual({ type: "open", slug: "music" });
    expect(lofiCommand.run(" --open ", ctx)).toEqual({ type: "open", slug: "music" });
    expect(lofiCommand.run("--help", ctx)).toEqual(lofiCommand.run("", ctx));
    for (const args of ["", "help", "open please", "play", "timer wait", "timer switch"]) {
      expect(lofiCommand.run(args, ctx)).toMatchObject({ type: "answer" });
    }
  });

  it("accepts normalized status and timer actions only", () => {
    expect(parseMusicAction(" Status ")).toBe("status");
    expect(parseMusicAction("TIMER\tStart")).toBe("start");
    expect(parseMusicAction("timer pause")).toBe("pause");
    expect(parseMusicAction("timer reset")).toBe("reset");
    expect(parseMusicAction("timer")).toBe("invalid");
    expect(parseMusicAction("status now")).toBe("invalid");
  });

  it("does not fabricate timer state when run without a browser", () => {
    expect(lofiCommand.run("timer start", ctx)).toEqual({
      type: "answer", output: [{ type: "error", text: "Studio state needs a browser." }],
    });
  });
});
