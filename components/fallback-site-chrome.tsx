"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { logError } from "@/lib/error-handler";

function BarePage({
  children,
  onMount,
}: {
  children: ReactNode;
  onMount?: (main: HTMLElement | null) => void;
}) {
  return <main ref={onMount} id="main-content" tabIndex={-1}>{children}</main>;
}

const SiteChrome = lazy(() => import("./site-chrome").then(
  ({ SiteChrome }) => ({ default: SiteChrome }),
  (error: unknown) => {
    logError(error, { context: "Fallback page chrome" });
    let restoreOnUrl = typeof document !== "undefined"
      && document.activeElement?.matches('#main-content a[href="/"]')
      ? location.href
      : null;

    function restoreFocus(main: HTMLElement | null) {
      if (!main || !restoreOnUrl) return;
      const url = restoreOnUrl;
      restoreOnUrl = null;
      if (location.href === url && document.activeElement === document.body) {
        main.querySelector<HTMLAnchorElement>('a[href="/"]')?.focus();
      }
    }

    return {
      default: ({ children }: { children: ReactNode }) => (
        <BarePage onMount={restoreFocus}>{children}</BarePage>
      ),
    };
  },
));

export function FallbackSiteChrome({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<BarePage>{children}</BarePage>}>
      <SiteChrome>{children}</SiteChrome>
    </Suspense>
  );
}
