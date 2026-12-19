"use client";

import { useSyncExternalStore } from "react";
import { initialStudio, studioSnapshot, subscribeStudio } from "@/lib/music/studio-store";
import { cn } from "@/lib/utils";
import { MusicPlayer } from "./player";
import { Pomodoro } from "./pomodoro";
import { TodoList } from "./todo";
import type { StudioVariant } from "./studio-styles";

export function LofiStudioClient({ variant = "page" }: { variant?: StudioVariant } = {}) {
  const { timer, tasks, volume, muted, source, noise } = useSyncExternalStore(
    subscribeStudio, studioSnapshot, initialStudio,
  );
  const panel = variant === "panel";
  const player = (
    <MusicPlayer variant={variant} volume={volume} muted={muted} source={source} noise={noise} />
  );
  const savedNote = "Timer, tasks and sound levels are saved in this browser.";

  if (panel) {
    return (
      <div data-lofi-studio={variant} className="min-w-0 font-mono text-term-fg">
        <p className="pb-3 text-xs text-term-muted">
          <code className="text-term-accent">/music status</code> ·{" "}
          <code className="text-term-accent">/music timer start|pause|reset</code>
        </p>
        <div className="grid grid-cols-1 border-y border-term-border">
          <div className="py-3">
            <Pomodoro timer={timer} variant={variant} />
          </div>
          <div className="border-t border-term-border py-3">{player}</div>
          <div className="border-t border-term-border py-3">
            <TodoList tasks={tasks} variant={variant} />
          </div>
          <p className="border-t border-term-border py-2 text-xs text-term-muted">{savedNote}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-lofi-studio={variant}
      className="container max-w-5xl space-y-6 px-4 pt-24 pb-10 sm:space-y-8 sm:px-6"
    >
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Lofi Focus Studio
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
          Pair a focus timer and tasks with a lofi beat, Lofi Girl or soft noise.
        </p>
      </header>
      <div className={cn(
        "grid grid-cols-1 overflow-hidden rounded-2xl border bg-card text-card-foreground",
        "shadow-sm dark:shadow-none md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]",
      )}>
        {/* Size containment lets the player column set the row height; tasks scroll inside. */}
        <div className="flex min-w-0 flex-col md:[contain:size]">
          <div className="border-b p-4 sm:p-5">
            <Pomodoro timer={timer} variant={variant} />
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
            <TodoList tasks={tasks} variant={variant} />
          </div>
        </div>
        <div className="min-w-0 border-t p-4 sm:p-5 md:border-l md:border-t-0">{player}</div>
        <p className="col-span-full border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">
          {savedNote}
        </p>
      </div>
    </div>
  );
}
