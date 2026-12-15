"use client";

import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSearchModifier } from "@/hooks/use-search-modifier";
import { games } from "@/lib/games";
import { useTools } from "@/lib/tools-context";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import type { Tool } from "@/lib/tools";

export interface SearchTriggerProps {
  onSearch: (launcher: HTMLElement) => void;
}

export function SearchButton({
  onSearch,
  floating = false,
}: SearchTriggerProps & { floating?: boolean }) {
  const modifier = useSearchModifier();

  return (
    <Button
      type="button"
      variant="ghost"
      data-web-search
      aria-label="Search tools and games"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+k Meta+k Control+/ Meta+/"
      onClick={(event) => onSearch(event.currentTarget)}
      className={cn(
        "min-h-touch gap-4 rounded-full text-muted-foreground",
        floating
          ? "w-11 px-0 sm:w-full sm:max-w-xs sm:justify-start sm:px-4"
          : "w-full justify-start border-2 bg-card/[0.65] px-4 hover:border-primary",
      )}
    >
      <Search aria-hidden="true" />
      <span className={floating ? "hidden text-sm sm:inline" : "text-xs"}>Search...</span>
      <kbd
        className={cn(
          "ml-auto hidden h-5 items-center rounded border bg-muted px-1.5",
          "font-mono text-[10px] sm:flex",
        )}
        aria-hidden="true"
      >
        {modifier} K
      </kbd>
    </Button>
  );
}

interface CommandMenuProps {
  launcher: HTMLElement;
  onClose: () => void;
}

export function CommandMenu({ launcher, onClose }: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { categories } = useTools();
  const groups = [...categories, { name: "Games", items: games }];

  const select = (item: Tool) => {
    if (item.comingSoon) return;
    onClose();
    router.push(item.path);
  };

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    if (launcher !== document.body && launcher.isConnected && launcher.getClientRects().length) {
      launcher.focus({ preventScroll: true });
      return;
    }
    const buttons = document.querySelectorAll<HTMLElement>("[data-web-search], [data-open-menu]");
    Array.from(buttons).find((button) => button.getClientRects().length)?.focus();
  };

  return (
    <CommandDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onCloseAutoFocus={restoreFocus}
      label="Search tools and games"
    >
      <VisuallyHidden.Root asChild>
        <DialogTitle>Search tools and games</DialogTitle>
      </VisuallyHidden.Root>
      <CommandInput
        className="min-w-0 text-base"
        aria-label="Search tools and games"
        placeholder="Search tools and games..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="min-h-0 overscroll-contain scroll-auto">
        <CommandEmpty>
          <p role="status" className="px-4 text-muted-foreground [overflow-wrap:anywhere]">
            No results found for &quot;{query}&quot;
          </p>
        </CommandEmpty>
        {groups.map(({ name, items }) => (
          <CommandGroup key={name} heading={name}>
            {items.map((item: Tool) => (
              <CommandItem
                key={item.path}
                value={`${item.name} ${item.description}`}
                onSelect={() => select(item)}
                disabled={Boolean(item.comingSoon)}
                className={cn(
                  "group min-h-touch cursor-pointer gap-3 rounded-md",
                  "data-[disabled=true]:opacity-100",
                )}
              >
                <item.icon className="shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{item.name}</div>
                  <p
                    className={cn(
                      "text-xs text-muted-foreground",
                      "group-data-[selected=true]:text-accent-foreground",
                    )}
                  >
                    {item.description}
                  </p>
                </div>
                {item.wip && <Badge variant="secondary">WIP</Badge>}
                {item.comingSoon ? (
                  <Badge variant="secondary">Coming Soon</Badge>
                ) : (
                  <ArrowRight
                    aria-hidden="true"
                    className="shrink-0 opacity-0 group-data-[selected=true]:opacity-100"
                  />
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div
        className="flex shrink-0 flex-wrap gap-x-4 border-t px-4 py-2 text-xs text-muted-foreground"
      >
        <span><kbd>↑↓</kbd> Navigate</span>
        <span><kbd>↵</kbd> Select</span>
        <span><kbd>Esc</kbd> Close</span>
      </div>
    </CommandDialog>
  );
}
