import { controlTimer, formatTime, remainingTime, timerStatus } from "@/lib/music/session";
import { currentStudio, updateStudio } from "@/lib/music/studio-store";
import { makeComingSoonCommand } from "./coming-soon";
import type { CommandResult, TerminalCommand } from "../types";
import type { StudioSession } from "@/lib/music/session";

export const musicCommand = makeComingSoonCommand({
  name: "music",
  aliases: [],
  summary: "Stream lofi music with productivity tools",
  usage: ["/music"],
  category: "Utilities",
  slug: "music",
  displayName: "Music",
});

const USAGE = "/music --open | /music status | /music timer start|pause|reset";

type MusicAction = "usage" | "open" | "status" | "start" | "pause" | "reset" | "invalid";

export function parseMusicAction(args: string): MusicAction {
  const action = args.trim().toLowerCase().split(/\s+/).join(" ");
  if (!action || action === "help" || action === "--help") return "usage";
  if (action === "--open") return "open";
  if (action === "open" || action === "status") return action;
  if (action === "timer start") return "start";
  if (action === "timer pause") return "pause";
  if (action === "timer reset") return "reset";
  return "invalid";
}

function summarize(session: StudioSession, now: number): string {
  const { timer, tasks } = session;
  const phase = timer.phase === "focus" ? "Focus" : "Break";
  return `${phase} ${formatTime(remainingTime(timer, now))} · ${timerStatus(timer)} · ${
    tasks.filter((task) => task.completed).length
  }/${tasks.length} tasks complete.`;
}

function runMusic(args: string): CommandResult {
  const action = parseMusicAction(args);
  if (action === "usage") {
    return {
      type: "answer",
      output: [{ type: "text", text: USAGE },
        { type: "text", text: "Open the workspace to manage tasks or choose and play audio." }],
    };
  }
  if (action === "invalid") {
    return { type: "answer", output: [{ type: "error", text: `Usage: ${USAGE}` }] };
  }
  if (action === "open") return { type: "open", slug: "music" };
  if (typeof window === "undefined") {
    return { type: "answer", output: [{ type: "error", text: "Studio state needs a browser." }] };
  }
  const now = Date.now();
  const session = action === "status" ? currentStudio(now) : updateStudio((current) => {
    const timer = controlTimer(current.timer, action, now);
    return timer === current.timer ? current : { ...current, timer };
  });
  return { type: "answer", output: [{ type: "text", text: summarize(session, now) }] };
}

export const lofiCommand: TerminalCommand = {
  name: "music",
  aliases: ["lofi"],
  summary: "Focus timer, session tasks and optional ambient audio",
  usage: ["/music status", "/music timer start", "/music --open"],
  help: "Use /music timer start|pause|reset inline. Open the workspace for tasks and local audio.",
  flags: (args) => args.trim() === "" ? [
    { name: "--open", summary: "Open the focus workspace" },
    { name: "--help", summary: "Show timer and workspace usage" },
  ] : [],
  category: "Utilities",
  slug: "music",
  status: "live",
  run: runMusic,
};
