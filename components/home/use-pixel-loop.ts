import { useEffect, useEffectEvent, type RefObject } from "react";

interface PixelLoopOptions {
  fps: number;
  /** Draw a single frame instead of animating. */
  still: boolean;
}

/**
 * Calls draw(seconds) at a low, deliberate frame rate while the element is on
 * screen, and once more whenever its size or the colour theme changes.
 */
export function usePixelLoop(
  ref: RefObject<HTMLElement | null>,
  draw: (seconds: number) => void,
  { fps, still }: PixelLoopOptions,
): void {
  const paint = useEffectEvent(draw);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let frame = 0;
    let last = 0;
    let seconds = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / fps) return;
      seconds += Math.min(0.25, (now - last) / 1000);
      last = now;
      paint(seconds);
    };

    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting && !still) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    const redraw = () => paint(seconds);
    const size = new ResizeObserver(redraw);
    const theme = new MutationObserver(redraw);
    visibility.observe(element);
    size.observe(element);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      size.disconnect();
      theme.disconnect();
    };
  }, [ref, fps, still]);
}

export function isDarkTheme(): boolean {
  return document.documentElement.classList.contains("dark");
}
