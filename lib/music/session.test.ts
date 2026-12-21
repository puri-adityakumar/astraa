import { describe, expect, it } from "vitest";
import {
  BREAK_MS, INITIAL_SESSION, INITIAL_TIMER, TASK_LENGTH, TASK_LIMIT, WORK_MS,
  controlTimer, formatTime, remainingTime, restoreSession, settleTimer, taskText, timerStatus,
} from "./session";

describe("focus timer", () => {
  const now = 5_000_000;

  it("pauses with the fractional second retained and resumes from that instant", () => {
    const running = controlTimer(INITIAL_TIMER, "start", now);
    expect(controlTimer(running, "start", now + 500)).toBe(running);
    const paused = controlTimer(running, "pause", now + 1520);
    expect(paused).toEqual({ phase: "focus", remainingMs: WORK_MS - 1520, endsAt: null });
    expect(timerStatus(paused)).toBe("Paused");
    expect(formatTime(remainingTime(paused, now + 20_000))).toBe("24:59");
    expect(controlTimer(paused, "start", now + 20_000).endsAt).toBe(now + 20_000 + WORK_MS - 1520);
  });

  it("moves to a stopped break and then stopped focus, even after a late check", () => {
    const focus = controlTimer(INITIAL_TIMER, "start", now);
    expect(settleTimer(focus, now + WORK_MS - 1)).toBe(focus);
    const rest = settleTimer(focus, now + WORK_MS);
    expect(rest).toEqual({ phase: "break", remainingMs: BREAK_MS, endsAt: null });
    expect(timerStatus(rest)).toBe("Ready");
    const runningBreak = controlTimer(rest, "start", now + WORK_MS);
    expect(settleTimer(runningBreak, now + WORK_MS + BREAK_MS + 999_000)).toBe(INITIAL_TIMER);
    expect(controlTimer(runningBreak, "reset", now + WORK_MS + 1)).toBe(INITIAL_TIMER);
  });

  it("rounds countdown display up, never negative or greater after a clock rollback", () => {
    const focus = controlTimer(INITIAL_TIMER, "start", now);
    expect(remainingTime(focus, now - 100_000)).toBe(WORK_MS);
    expect(formatTime(1)).toBe("00:01");
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(-300)).toBe("00:00");
  });

  it("restores expired and paused timers safely and rejects a malformed deadline", () => {
    const expired = { phase: "focus", remainingMs: WORK_MS, endsAt: now - 500_000 };
    expect(restoreSession({ timer: expired }, now).timer.phase).toBe("break");
    const paused = { phase: "break" as const, remainingMs: 1250, endsAt: null };
    expect(restoreSession({ timer: paused }, now).timer).toEqual(paused);
    expect(restoreSession({ timer: { ...paused, endsAt: now + WORK_MS } }, now).timer)
      .toBe(INITIAL_TIMER);
    expect(restoreSession({ timer: { ...paused, remainingMs: 0 } }, now).timer)
      .toBe(INITIAL_TIMER);
  });
});

describe("local workspace storage", () => {
  it("keeps only bounded, valid tasks and clips a finite saved volume", () => {
    const task = { id: "1", text: "  Synthetic outline  ", completed: false };
    const restored = restoreSession({
      tasks: [task, { ...task, completed: true }, {}, { ...task, id: "2", text: "  " }],
      volume: 115,
      muted: "true",
      source: "remote",
      playing: true,
    }, 0);
    expect(restored).toEqual({
      ...INITIAL_SESSION,
      tasks: [{ ...task, text: "Synthetic outline" }],
      volume: 100,
    });
    expect(restoreSession({
      tasks: Array.from({ length: TASK_LIMIT + 1 }, (_, id) => ({ ...task, id: String(id) })),
    }, 0).tasks).toHaveLength(TASK_LIMIT);
  });

  it("restores the music source and clamps noise levels, ignoring junk", () => {
    expect(restoreSession({ source: "lofi-girl" }, 0).source).toBe("lofi-girl");
    expect(restoreSession({ source: "spotify" }, 0).source).toBe("beat");
    expect(restoreSession({ noise: { white: 140, pink: -5, brown: "loud" } }, 0).noise)
      .toEqual({ white: 100, pink: 0, brown: INITIAL_SESSION.noise.brown });
    expect(restoreSession({ noise: [1, 2, 3] }, 0).noise).toEqual(INITIAL_SESSION.noise);
    expect(restoreSession({ noise: { white: 12.6, rain: 90 } }, 0).noise)
      .toEqual({ ...INITIAL_SESSION.noise, white: 13 });
  });

  it("rejects blank and overlong tasks without truncating the limit", () => {
    expect(taskText("\t\n ")).toBeNull();
    expect(taskText("x".repeat(TASK_LENGTH + 1))).toBeNull();
    expect(taskText(` ${"x".repeat(TASK_LENGTH)} `)).toHaveLength(TASK_LENGTH);
  });
});
