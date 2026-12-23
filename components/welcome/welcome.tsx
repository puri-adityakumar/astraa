"use client";

import { ArrowLeft, ArrowRight, Check, Heart, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { GITHUB_REPO_URL, GITHUB_SPONSORS_URL } from "@/lib/web/github";
import { claimWelcome } from "@/lib/web/welcome";
import { Announcements } from "./announcements";
import { Postcard } from "./postcard";
import styles from "./welcome.module.css";

const TITLES = ["Welcome to Astraa 2.0", "Meet Terminal", "Support Astraa"];
const OVERLAYS = 'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"]';

function SupportLinks(): React.JSX.Element {
  return (
    <>
      <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
        <Star size={16} aria-hidden /> Star<span className={styles.expanded}> on GitHub</span>
      </a>
      <a href={GITHUB_SPONSORS_URL} target="_blank" rel="noopener noreferrer">
        <Heart size={16} aria-hidden /> Sponsor
      </a>
    </>
  );
}

type WelcomeProps = { preview: boolean; terminal: boolean };

export function Welcome({ preview, terminal }: WelcomeProps): React.ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [phase, setPhase] = useState<"waiting" | "tour" | "cards" | "support">("waiting");
  const [slide, setSlide] = useState(0);
  const [backward, setBackward] = useState(false);
  const reduced = useReducedMotion();
  const last = slide === TITLES.length - 1;

  useEffect(() => {
    if (phase !== "waiting") return;
    let active = true;
    const demo = preview && location.search === "?welcome=demo";
    function eligible(): boolean {
      return active && !document.hidden && location.pathname === "/" && !location.hash
        && !document.querySelector(`${OVERLAYS}, li[data-swipe-direction]`);
    }
    async function begin(): Promise<void> {
      const cards = ["?welcome=cards", "?welcome=support"].includes(location.search);
      if (preview && cards && eligible()) {
        setPhase(location.search === "?welcome=support" ? "support" : "cards");
        return;
      }
      if (demo ? eligible() : await claimWelcome(eligible)) {
        if (active) setPhase("tour");
      }
    }
    if (document.hidden) document.addEventListener("visibilitychange", begin, { once: true });
    else queueMicrotask(begin);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", begin);
    };
  }, [phase, preview]);

  useEffect(() => {
    if (phase !== "tour") return;
    const element = dialog.current!;
    element.showModal();
    next.current?.focus({ preventScroll: true });
    return () => element.close();
  }, [phase]);

  function finish(): void {
    dialog.current?.close();
    if (document.activeElement === document.body) {
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
    setPhase("cards");
  }

  function move(index: number): void {
    if (index < 0 || index >= TITLES.length || index === slide) return;
    setBackward(index < slide);
    setSlide(index);
    next.current?.focus({ preventScroll: true });
  }

  if (phase === "cards" || phase === "support") {
    return (
      <Announcements terminal={terminal} preview={preview} showSupport={phase === "support"} />
    );
  }
  if (phase !== "tour") return null;
  return (
    <dialog
      ref={dialog}
      role="dialog"
      aria-labelledby="welcome-title"
      aria-describedby="welcome-copy"
      className={styles.dialog}
      onCancel={finish}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight") move(slide + 1);
        if (event.key === "ArrowLeft") move(slide - 1);
      }}
      onTouchStart={({ touches }) => {
        const touch = touches[0];
        start.current = touch && touches.length === 1
          ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        const touch = changedTouches[0];
        if (!start.current || !touch) return;
        const dx = touch.clientX - start.current.x;
        const dy = touch.clientY - start.current.y;
        if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) move(slide + (dx < 0 ? 1 : -1));
        start.current = null;
      }}
    >
      <div aria-live="polite" aria-atomic="true">
        <div key={slide} className={reduced ? "" : backward ? styles.back : styles.forward}>
          <Postcard slide={slide} />
          <div className={styles.copy}>
            <div className={styles.eyebrow}>
              {["Web", "Terminal", preview ? "Status: Preview" : "Status: Released"][slide]}
              <span className="sr-only"> · {slide + 1} of 3</span>
            </div>
            <h2 id="welcome-title">{TITLES[slide]}</h2>
            <p id="welcome-copy">
              {slide === 0 && (
                <>Explore the redesigned Web home. Browse illustrated tools, jump into Arcade,
                  or try a command right on the page.</>
              )}
              {slide === 1 && (
                <>Try <code>/calc 6 * 7</code> for an instant answer. Use <code>/legacy</code> to
                  return to Web, or choose <strong>Switch to Terminal</strong> to come back.</>
              )}
              {last && (
                <>Astraa 2.0 brings a new Web home and a built-in changelog.
                  Help keep it free and open source.</>
              )}
            </p>
            {last && <div className={styles.links}><SupportLinks /></div>}
          </div>
        </div>
      </div>
      {!last && <button className={styles.skip} onClick={finish}>Skip</button>}
      <div className={styles.controls}>
        <div className="flex items-center" aria-label="Choose a slide" role="group">
          {TITLES.map((title, i) => (
            <button
              key={title}
              className={styles.dot}
              aria-label={`Slide ${i + 1}: ${title}`}
              aria-current={i === slide ? "step" : undefined}
              onClick={() => move(i)}
            />
          ))}
        </div>
        <span className="mr-auto whitespace-nowrap font-mono text-xs">{slide + 1} / 3</span>
        {slide > 0 && (
          <button aria-label="Back" className={styles.previous} onClick={() => move(slide - 1)}>
            <ArrowLeft size={18} aria-hidden /><span>Back</span>
          </button>
        )}
        <button ref={next} className={styles.next} onClick={last ? finish : () => move(slide + 1)}>
          {last ? <>Got it <Check size={18} /></> : <>Next <ArrowRight size={18} /></>}
        </button>
      </div>
    </dialog>
  );
}
