import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL, GITHUB_SPONSORS_URL } from "@/lib/web/github";
import { OVERLAYS } from "@/lib/web/welcome";
import {
  Toast, ToastClose, ToastProvider, ToastTitle, ToastViewport,
} from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import styles from "./announcements.module.css";

interface AnnouncementProps {
  terminal: boolean;
  preview: boolean;
  showSupport: boolean;
}

function NightSky(
  { terminal, support }: { terminal: boolean; support: boolean },
): React.JSX.Element {
  return (
    <svg aria-hidden className={styles.art} viewBox="0 0 160 72" preserveAspectRatio="none">
      <defs>
        <path id="spark" d="M0 0h1v2h2v1H1v2H0V3h-2V2h2z" />
        <pattern id="stars" width="39" height="29" patternUnits="userSpaceOnUse" fill="white">
          <path d="M2 8h1v1H2zm16 11h.5v.5H18zm15 5h1v1h-1zM26 4h.5v.5H26z" />
        </pattern>
      </defs>
      <g fill="currentColor" shapeRendering="crispEdges">
        <rect width="160" height="72" fill="url(#stars)" opacity=".65" />
        <use href="#spark" x="21" y="20" />
        <use href="#spark" x="139" y="45" />
        <use href="#spark" x="98" y="11" />
        {!terminal && <use href="#spark" x="52" y="55" />}
      </g>
      {terminal && (
        <g stroke="currentColor" strokeWidth=".45" fill="none">
          <path d="M0 50H160 M0 54H160 M0 60H160 M0 69H160" />
          {Array.from({ length: 17 }, (_, i) => (
            <path key={i} d={`M${i * 10} 50l${(i - 8) * 16} 24`} />
          ))}
        </g>
      )}
      {support && (
        <path
          transform="translate(73 5)"
          fill="#ff8195"
          d="M2 0h4v2h2V0h4v2h2v4h-2v2h-2v2H8v2H6v-2H4V8H2V6H0V2h2z"
        />
      )}
    </svg>
  );
}

export function Announcements({
  terminal, preview, showSupport,
}: AnnouncementProps): React.ReactNode {
  const [support, setSupport] = useState(showSupport);
  const [closed, setClosed] = useState(false);
  const viewport = useRef<HTMLOListElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const { toasts } = useToast();
  const busy = toasts.some((toast) => toast.open);

  useEffect(() => {
    if (closed) return;
    function onInteraction(event: Event): void {
      if (event.target instanceof Element && !viewport.current?.contains(event.target)) {
        setClosed(true);
      }
    }
    function onFocus(event: FocusEvent): void {
      if (event.target instanceof Element && event.target.closest(OVERLAYS)) setClosed(true);
    }
    function onShortcut(event: KeyboardEvent): void {
      if (event.key === "F8") {
        event.preventDefault();
        event.stopPropagation();
        viewport.current?.querySelector("a")?.focus();
      } else if (event.ctrlKey || event.metaKey) onInteraction(event);
    }
    document.addEventListener("pointerdown", onInteraction);
    document.addEventListener("input", onInteraction);
    document.addEventListener("focusin", onFocus, true);
    window.addEventListener("keydown", onShortcut, true);
    return () => {
      document.removeEventListener("pointerdown", onInteraction);
      document.removeEventListener("input", onInteraction);
      document.removeEventListener("focusin", onFocus, true);
      window.removeEventListener("keydown", onShortcut, true);
    };
  }, [closed]);

  if (busy && !closed) setClosed(true);
  if (closed || busy) return null;

  function change(): void {
    if (document.activeElement?.closest("a")) next.current?.focus();
    setSupport((previous) => !previous);
  }

  function dismiss(): void {
    if (viewport.current?.contains(document.activeElement)) {
      document.getElementById(terminal ? "term-prompt" : "main-content")
        ?.focus({ preventScroll: true });
    }
    setClosed(true);
  }

  return (
    <ToastProvider duration={Infinity}>
      <ToastViewport
        ref={viewport}
        label="Astraa announcements (F8)"
        className={cn("top-auto right-0 max-w-[352px] md:max-w-[352px]", styles.viewport)}
        data-release-toast=""
      />
      <Toast
        onKeyDown={(event) => {
          if (event.altKey || event.metaKey || event.ctrlKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            change();
          }
        }}
        onOpenChange={(open) => { if (!open) dismiss(); }}
        className={cn(
          "block space-x-0 border p-0",
          styles.card,
          terminal ? styles.terminal : styles.web,
          support && styles.support,
        )}
      >
        <div className={styles.story} aria-live="polite" aria-atomic>
          <div className={styles.hero}>
            <NightSky terminal={terminal} support={support} />
            <ToastTitle className={styles.title}>
              {support ? "Support Astraa" : "Astraa 2.0"}
            </ToastTitle>
          </div>
          <div className={styles.meta}>
            {terminal && <span aria-hidden>&gt;_</span>}
            {support ? "Community" : "Release"}
            <span className={styles.tag}>
              {support ? "Open source" : preview ? "Preview" : "New"}
            </span>
          </div>
          <p className={styles.copy}>
            {support
              ? "Star the project or help fund the next release."
              : "Try a Terminal command right on the redesigned Web home."}
          </p>
        </div>
        <div className={styles.footer}>
          {support ? (
            <>
              <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
                <Star size={15} aria-hidden /> Star
              </a>
              <a href={GITHUB_SPONSORS_URL} target="_blank" rel="noopener noreferrer">
                <Heart size={15} aria-hidden /> Sponsor
              </a>
            </>
          ) : (
            <a href="/changelog">Changelog <ArrowUpRight size={16} aria-hidden /></a>
          )}
          <div className={styles.pager} role="group" aria-label="Announcements">
            <button aria-label="Previous announcement" onClick={change}>
              <ArrowLeft size={16} aria-hidden />
            </button>
            <span>{support ? 2 : 1}/2</span>
            <button ref={next} aria-label="Next announcement" onClick={change}>
              <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </div>
        <ToastClose className={styles.close} aria-label="Dismiss announcements" />
      </Toast>
    </ToastProvider>
  );
}
