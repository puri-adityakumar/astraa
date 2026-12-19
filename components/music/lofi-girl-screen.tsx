"use client";

import { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { BatteryScreen } from "./battery-screen";
import { studioControl } from "./studio-styles";
import type { StudioVariant } from "./studio-styles";

export const LOFI_GIRL = {
  title: "lofi hip hop radio – beats to relax/study to",
  channel: "Lofi Girl",
  // Lofi Girl restarts this stream under a new video ID now and then; when the embed says
  // "Video unavailable", copy the new ID from the channel's streams page.
  embed: "https://www.youtube-nocookie.com/embed/rFZHOHl-L8A?autoplay=1&playsinline=1&rel=0",
  streams: "https://www.youtube.com/@LofiGirl/streams",
} as const;

/**
 * Click-to-load YouTube player. Nothing is drawn over the loaded player, it stays at least
 * 200x200 and it unmounts when hidden, per YouTube's embedded player rules.
 */
export function LofiGirlScreen({
  loaded, onLoad, variant, screenClass,
}: {
  loaded: boolean;
  onLoad: () => void;
  variant: StudioVariant;
  screenClass: string;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const panel = variant === "panel";

  useEffect(() => {
    if (loaded) frameRef.current?.focus();
  }, [loaded]);

  if (loaded) {
    return (
      <iframe
        ref={frameRef}
        src={LOFI_GIRL.embed}
        title="Lofi Girl live radio on YouTube"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 size-full border-0"
      />
    );
  }

  return (
    <>
      <BatteryScreen analyser={null} active={false} className={cn(screenClass, "opacity-40")} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
        <p className={cn("text-sm", panel ? "text-term-fg" : "font-semibold text-white")}>
          Lofi Girl · 24/7 radio
        </p>
        <p className={cn("max-w-[18rem] text-xs", panel ? "text-term-muted" : "text-white/70")}>
          Plays YouTube’s live lofi hip hop stream here. Loading it connects to YouTube.
        </p>
        <button
          type="button"
          onClick={onLoad}
          className={panel
            ? cn(studioControl(variant, true), "bg-term-bg")
            : cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm",
              "font-semibold text-black hover:bg-white/90 focus-visible:outline-2",
              "focus-visible:outline-offset-2 focus-visible:outline-white",
            )}
        >
          {!panel && <Play aria-hidden="true" className="size-4" />}
          Load from YouTube
        </button>
      </div>
    </>
  );
}
