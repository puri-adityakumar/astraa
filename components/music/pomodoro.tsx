"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { controlTimer, formatTime, remainingTime, timerStatus } from "@/lib/music/session";
import { currentStudio, updateStudio } from "@/lib/music/studio-store";
import { studioControl, studioMuted } from "./studio-styles";
import type { StudioVariant } from "./studio-styles";
import type { FocusTimer } from "@/lib/music/session";

export function Pomodoro({ timer, variant }: { timer: FocusTimer; variant: StudioVariant }) {
  const [now, setNow] = useState(0);
  const running = timer.endsAt !== null;
  const panel = variant === "panel";
  const phase = timer.phase === "focus" ? "Focus" : "Break";

  useEffect(() => {
    function tick() {
      const time = Date.now();
      currentStudio(time);
      setNow(time);
    }
    tick();
    if (!running) return;
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running]);

  function act(action: "start" | "pause" | "reset") {
    const time = Date.now();
    setNow(time);
    updateStudio((current) => ({ ...current, timer: controlTimer(current.timer, action, time) }));
  }

  return (
    <section aria-labelledby="lofi-timer" className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="lofi-timer" className={panel ? "text-sm font-medium" : "text-lg font-semibold"}>
          {panel ? "timer" : "Focus timer"}
        </h2>
        <p role="status" className={cn("text-xs", studioMuted(variant))}>
          {phase} · {timerStatus(timer)}
        </p>
      </div>
      <div className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2",
        panel ? "sm:gap-x-6" : "justify-between",
      )}>
        <span role="timer" aria-label={`${phase} time remaining`} className={cn(
          "font-mono leading-none tabular-nums",
          panel ? "text-3xl text-term-accent" : "text-[2.5rem] text-primary sm:text-6xl",
        )}>
          {formatTime(remainingTime(timer, now))}
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={studioControl(variant, true)}
            onClick={() => act(running ? "pause" : "start")}
          >
            {running ? "Pause timer" : "Start timer"}
          </button>
          <button type="button" className={studioControl(variant)} onClick={() => act("reset")}>
            Reset
          </button>
        </div>
      </div>
      {!panel && (
        <p className={cn("text-xs", studioMuted(variant))}>
          25 min focus · 5 min break. Start each interval when you’re ready.
        </p>
      )}
    </section>
  );
}
