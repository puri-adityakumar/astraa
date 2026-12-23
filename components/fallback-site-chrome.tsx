"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { logError } from "@/lib/error-handler";

function BarePage({ children }: { children: ReactNode }) {
  return <main id="main-content" tabIndex={-1}>{children}</main>;
}

const SiteChrome = lazy(() => import("./site-chrome").then(
  ({ SiteChrome }) => ({ default: SiteChrome }),
  (error: unknown) => {
    logError(error, { context: "Fallback page chrome" });
    return { default: BarePage };
  },
));

export function FallbackSiteChrome({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<BarePage>{children}</BarePage>}>
      <SiteChrome>{children}</SiteChrome>
    </Suspense>
  );
}
