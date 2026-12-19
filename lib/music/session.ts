import { NOISE_KINDS } from "./noise";
import type { NoiseKind } from "./noise";

export const WORK_MS = 25 * 60_000;
export const BREAK_MS = 5 * 60_000;
export const TASK_LIMIT = 100;
export const TASK_LENGTH = 160;

export interface FocusTimer {
  phase: "focus" | "break";
  remainingMs: number;
  endsAt: number | null;
}

export interface FocusTask {
  id: string;
  text: string;
  completed: boolean;
}

export type MusicSource = "beat" | "lofi-girl";
export type NoiseLevels = Record<NoiseKind, number>;

export interface StudioSession {
  timer: FocusTimer;
  tasks: FocusTask[];
  volume: number;
  muted: boolean;
  source: MusicSource;
  noise: NoiseLevels;
}

export const INITIAL_TIMER: FocusTimer = { phase: "focus", remainingMs: WORK_MS, endsAt: null };
export const INITIAL_SESSION: StudioSession = {
  timer: INITIAL_TIMER,
  tasks: [],
  volume: 50,
  muted: false,
  source: "beat",
  noise: { white: 40, pink: 40, brown: 40 },
};

export function settleTimer(timer: FocusTimer, now: number): FocusTimer {
  if (timer.endsAt === null || timer.endsAt > now) return timer;
  return timer.phase === "focus"
    ? { phase: "break", remainingMs: BREAK_MS, endsAt: null }
    : INITIAL_TIMER;
}

export function remainingTime(timer: FocusTimer, now: number): number {
  return timer.endsAt === null
    ? timer.remainingMs
    : Math.max(0, Math.min(timer.remainingMs, timer.endsAt - now));
}

export function timerStatus(timer: FocusTimer): "Running" | "Ready" | "Paused" {
  if (timer.endsAt !== null) return "Running";
  return timer.remainingMs === (timer.phase === "focus" ? WORK_MS : BREAK_MS)
    ? "Ready"
    : "Paused";
}

export function controlTimer(
  timer: FocusTimer,
  action: "start" | "pause" | "reset",
  now: number,
): FocusTimer {
  const current = settleTimer(timer, now);
  if (action === "reset") return INITIAL_TIMER;
  if (action === "start" && current.endsAt === null) {
    return { ...current, endsAt: now + current.remainingMs };
  }
  if (action === "pause" && current.endsAt !== null) {
    return { ...current, remainingMs: remainingTime(current, now), endsAt: null };
  }
  return current;
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${
    (seconds % 60).toString().padStart(2, "0")
  }`;
}

export function taskText(input: string): string | null {
  const text = input.trim();
  return text.length > 0 && text.length <= TASK_LENGTH ? text : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function percent(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(Math.max(0, Math.min(100, value)))
    : fallback;
}

function restoreNoise(value: unknown): NoiseLevels {
  const saved = isRecord(value) ? value : {};
  const levels = { ...INITIAL_SESSION.noise };
  for (const kind of NOISE_KINDS) levels[kind] = percent(saved[kind], levels[kind]);
  return levels;
}

export function restoreSession(value: unknown, now: number): StudioSession {
  if (!isRecord(value)) return INITIAL_SESSION;
  const saved = value.timer;
  let timer = INITIAL_TIMER;
  if (isRecord(saved) && (saved.phase === "focus" || saved.phase === "break")) {
    const { phase, remainingMs, endsAt } = saved;
    const duration = phase === "focus" ? WORK_MS : BREAK_MS;
    if (typeof remainingMs === "number" && Number.isFinite(remainingMs) &&
        remainingMs > 0 && remainingMs <= duration &&
        (endsAt === null || (typeof endsAt === "number" &&
          Number.isFinite(endsAt) && endsAt <= now + duration))) {
      timer = settleTimer({ phase, remainingMs, endsAt }, now);
    }
  }
  const tasks: FocusTask[] = [];
  const ids = new Set<string>();
  if (Array.isArray(value.tasks)) {
    for (const item of value.tasks.slice(0, TASK_LIMIT)) {
      if (!isRecord(item) || typeof item.id !== "string" || item.id.length > 64 ||
          !item.id || ids.has(item.id) ||
          typeof item.text !== "string" || typeof item.completed !== "boolean") continue;
      const text = taskText(item.text);
      if (text === null) continue;
      ids.add(item.id);
      tasks.push({ id: item.id, text, completed: item.completed });
    }
  }
  return {
    timer,
    tasks,
    volume: percent(value.volume, INITIAL_SESSION.volume),
    muted: value.muted === true,
    source: value.source === "lofi-girl" ? "lofi-girl" : "beat",
    noise: restoreNoise(value.noise),
  };
}
