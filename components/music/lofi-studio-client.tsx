"use client";

import { useSyncExternalStore } from "react";
import { initialStudio, studioSnapshot, subscribeStudio } from "@/lib/music/studio-store";
import { cn } from "@/lib/utils";
import { MusicPlayer } from "./player";
import { Pomodoro } from "./pomodoro";
import { TodoList } from "./todo";
import { studioMuted } from "./studio-styles";
import type { StudioStream } from "./player";
import type { StudioVariant } from "./studio-styles";

export function LofiStudioClient({
  variant = "page", stream,
}: { variant?: StudioVariant; stream?: StudioStream } = {}) {
  const { timer, tasks, volume, muted } = useSyncExternalStore(
    subscribeStudio, studioSnapshot, initialStudio,
  );
  const panel = variant === "panel";
  const rule = panel ? "border-term-border" : "border-border";

  return (
    <div
      data-lofi-studio={variant}
      className={panel
        ? "min-w-0 font-mono text-term-fg"
        : "mx-auto mt-[4.5rem] max-w-4xl sm:mt-16 lg:mt-12"}
    >
      {panel ? (
        <p className="pb-3 text-xs text-term-muted">
          <code className="text-term-accent">/music status</code> ·{" "}
          <code className="text-term-accent">/music timer start|pause|reset</code>
        </p>
      ) : (
        <header className="mb-5 sm:mb-7">
          <p className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
            <span aria-hidden="true" className="size-2 bg-primary" /> Focus / Studio
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Lofi Focus Studio</h1>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            Make a little room for focused work. Use the timer and tasks with or without sound.
          </p>
        </header>
      )}
      <div className={cn(
        "grid grid-cols-1 border-y",
        rule,
        !panel && "bg-background md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]",
      )}>
        <div className={panel ? "py-3" : "p-3 sm:p-5"}>
          <Pomodoro timer={timer} variant={variant} />
        </div>
        <div className={cn(
          rule,
          panel ? "border-t py-3" : "border-t p-3 sm:p-5 md:border-l md:border-t-0",
        )}>
          <MusicPlayer variant={variant} volume={volume} muted={muted} {...(stream && { stream })} />
        </div>
        <div className={cn(
          "border-t",
          rule,
          panel ? "py-3" : "p-3 sm:p-5 md:col-span-2",
        )}>
          <TodoList tasks={tasks} variant={variant} />
        </div>
      </div>
      <p className={cn("pt-3 text-xs", studioMuted(variant))}>
        Timer, tasks and audio levels stay in this browser when storage is available.
      </p>
    </div>
  );
}
