"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { ditherWipeTravel, ditherWipeUrl } from "@/lib/web/dither-wipe";

const STEP_MS = 42;
const MIN_MS = 380;
const MAX_MS = 900;

interface DitherRevealProps {
  children: ReactNode;
  className?: string;
  /** Pixel size of the dissolving edge. */
  cell?: number;
  delay?: number;
  "data-solid"?: boolean;
}

/** Uncovers its content once, top to bottom, behind a dithered pixel edge. */
export function DitherReveal({
  children,
  className,
  cell = 4,
  delay = 0,
  ...rest
}: DitherRevealProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(false);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion || shown.current) return;

    let animation: Animation | undefined;
    const { style } = element;
    const uncover = () => {
      style.maskImage = "";
      style.maskRepeat = "";
      style.maskPosition = "";
    };
    style.maskImage = ditherWipeUrl(cell);
    style.maskRepeat = "repeat-x";
    style.maskPosition = `0 ${ditherWipeTravel(0, cell).from}px`;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      shown.current = true;
      const { from, to, steps } = ditherWipeTravel(element.offsetHeight, cell);
      animation = element.animate(
        [{ maskPosition: `0 ${from}px` }, { maskPosition: `0 ${to}px` }],
        {
          duration: Math.min(MAX_MS, Math.max(MIN_MS, steps * STEP_MS)),
          delay,
          // Whole-tile jumps keep the pixels on one grid instead of sliding.
          easing: `steps(${steps}, end)`,
          fill: "forwards",
        },
      );
      animation.onfinish = () => {
        uncover();
        animation?.cancel();
      };
    }, { threshold: 0.15 });
    observer.observe(element);

    return () => {
      observer.disconnect();
      animation?.cancel();
      uncover();
    };
  }, [cell, delay, reducedMotion]);

  return (
    <span ref={ref} className={className} {...rest}>
      {children}
    </span>
  );
}
