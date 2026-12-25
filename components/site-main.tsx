"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const FULL_BLEED_PATHS = new Set(["/", "/tools/markdown", "/tools/latex"]);

export function SiteMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const fullBleed = FULL_BLEED_PATHS.has(pathname);

  if (fullBleed) {
    return <div className="flex w-full flex-1 flex-col">{children}</div>;
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-12">
      {children}
    </div>
  );
}
