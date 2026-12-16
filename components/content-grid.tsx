"use client";

import Link from "next/link";
import { useEffect } from "react";

import { useReducedMotion } from "@/lib/animations/hooks";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Tool } from "@/lib/tools";

export interface ContentItem extends Tool {
  category?: string;
}

interface ContentGridProps {
  items: ContentItem[];
  emptyMessage?: string;
}

function rememberLauncher(path: string): void {
  const catalogCard = { path, directory: location.pathname, document: performance.timeOrigin };
  history.replaceState({ ...history.state, catalogCard }, "");
}

function restoreLauncher(): void {
  const card = history.state?.catalogCard;
  if (
    card?.document !== performance.timeOrigin || card.directory !== location.pathname ||
    typeof card.path !== "string" || document.activeElement !== document.body
  ) return;
  const links = document.querySelectorAll<HTMLAnchorElement>("a[data-catalog-card]");
  const target = Array.from(links).find((link) => link.getAttribute("href") === card.path);
  (target ?? document.getElementById("main-content"))?.focus();
}

function Illustration({ item }: { item: ContentItem }) {
  if (!item.path.startsWith("/tools/")) {
    return <item.icon aria-hidden="true" className="size-7 text-primary sm:size-8" />;
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 64"
      fill="none"
      stroke="#152457"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="-ml-0.5 h-8 w-9 -translate-y-1.5 sm:h-9 sm:w-[42px]"
    >
      <use href={`/assets/foldout/tools.svg#${item.path.slice("/tools/".length)}`} />
    </svg>
  );
}

export function ContentGrid({ items, emptyMessage = "No items found" }: ContentGridProps) {
  const reducedMotion = useReducedMotion();
  useEffect(restoreLauncher, []);

  if (items.length === 0) {
    return <p className="px-4 py-12 text-center text-lg text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <ul className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
      {items.map((item) => {
        const card = (
          <Card
            className={cn(
              "h-full border-2 p-5 pt-8 shadow-[0_2px_4px_#0810400a] sm:p-6 sm:pt-10",
              "dark:border-[#2b2b2b] dark:shadow-none",
              !item.comingSoon && [
                "group-hover:border-primary group-hover:shadow-[0_4px_0_hsl(var(--primary))]",
                !reducedMotion && "transition-transform group-hover:-translate-y-[3px]",
              ],
            )}
          >
            <div className="flex h-7 items-start justify-between sm:h-8">
              <Illustration item={item} />
              <div className="flex gap-2">
                {item.wip && <Badge variant="secondary">Work in Progress</Badge>}
                {item.comingSoon && <Badge variant="secondary">Coming Soon</Badge>}
              </div>
            </div>
            <h3 className="mb-2 text-lg font-semibold sm:text-xl">{item.name}</h3>
            <p className="text-sm text-muted-foreground sm:text-base">{item.description}</p>
          </Card>
        );

        return (
          <li key={item.path}>
            {item.comingSoon ? (
              card
            ) : (
              <Link
                href={item.path}
                data-catalog-card
                onNavigate={() => rememberLauncher(item.path)}
                className="group block h-full scroll-mt-24 rounded-lg focus-visible:outline"
              >
                {card}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
