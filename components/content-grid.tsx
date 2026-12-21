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

function foldoutHref(path: string): string | null {
  const [, section, slug] = path.split("/");
  if (!slug || (section !== "tools" && section !== "arcade")) return null;
  const sprite = section === "arcade" ? "games" : "tools";
  return `/assets/foldout/${sprite}.svg#${slug}`;
}

function Illustration({ item, animated }: { item: ContentItem; animated: boolean }) {
  const href = foldoutHref(item.path);
  if (!href) {
    return <item.icon aria-hidden="true" className="size-7 text-primary sm:size-8" />;
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative -ml-0.5 inline-flex origin-bottom-left -translate-y-1.5",
        animated && [
          "transition-[transform,filter] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "group-hover:-translate-y-2.5 group-hover:scale-[1.15]",
          "group-hover:drop-shadow-[0_5px_3px_rgb(21_36_87/0.25)]",
          "group-focus-visible:-translate-y-2.5 group-focus-visible:scale-[1.15]",
        ],
      )}
    >
      <svg
        viewBox="0 0 72 64"
        fill="none"
        stroke="#152457"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          "h-8 w-9 sm:h-9 sm:w-[42px]",
          animated && [
            "origin-[50%_85%]",
            "group-hover:animate-foldout-wiggle group-focus-visible:animate-foldout-wiggle",
          ],
        )}
      >
        <use href={href} />
      </svg>
      {animated && (
        <svg
          viewBox="0 0 14 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className={cn(
            "absolute -right-3 -top-2.5 h-4 w-3.5 text-primary opacity-0 [stroke-dasharray:1]",
            "group-hover:animate-foldout-burst group-focus-visible:animate-foldout-burst",
          )}
        >
          <path pathLength={1} d="M1 11 2.2 4" />
          <path pathLength={1} d="m3.5 12.5 5-5" />
          <path pathLength={1} d="m5 15 7-1.2" />
        </svg>
      )}
    </span>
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
              <Illustration item={item} animated={!reducedMotion && !item.comingSoon} />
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
