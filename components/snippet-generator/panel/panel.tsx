"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode } from "react";
import { PopoverAnchor, PopoverClose } from "@radix-ui/react-popover";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import Image from "next/image";
import {
  ALL_STYLE_PRESETS,
  BG_PRESETS,
  CLASSIC_STYLE_PRESETS,
  currentStylePreset,
  STYLE_PRESETS,
} from "@/lib/snippet-generator/defaults";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BgSection } from "./bg-section";
import { WindowSection } from "./window-section";
import { ThemeSection } from "./theme-section";
import { FontSection } from "./font-section";
import { LayoutSection, PaddingSection } from "./layout-section";

const SHEET_QUERY = "(max-width: 959px), (max-height: 499px)";

function subscribe(callback: () => void) {
  const query = window.matchMedia(SHEET_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function mobileControls() {
  return window.matchMedia(SHEET_QUERY).matches;
}

type ControlProps = {
  title: string;
  description: string;
  trigger: ReactElement;
  wide?: boolean;
  children: (close: () => void) => ReactNode;
};

function WorkspaceControl({ title, description, trigger, wide, children }: ControlProps) {
  const useSheet = useSyncExternalStore(subscribe, mobileControls, () => false);
  const [open, setOpen] = useState(false);
  const content = children(() => setOpen(false));

  if (useSheet) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="bottom" className={cn(
          "flex max-h-[76dvh] flex-col gap-0 overflow-hidden rounded-t-xl p-0",
          "[@media(orientation:landscape)]:max-h-[91dvh]",
          "[&>button:last-child]:right-2 [&>button:last-child]:top-1",
          "[&>button:last-child]:grid [&>button:last-child]:size-11",
          "[&>button:last-child]:place-items-center",
        )}>
          <div className="shrink-0 border-b px-3 py-2 pr-14">
            <SheetTitle className="text-base">{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </div>
          <div data-snippet-control-content className="min-h-0 overflow-y-auto overscroll-contain p-3
            pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {!wide && (
        <PopoverAnchor asChild>
          <span aria-hidden className="pointer-events-none absolute bottom-0
            left-[min(calc(100%+16rem),calc(50%+50vw-1.5rem))]" />
        </PopoverAnchor>
      )}
      <PopoverContent
        aria-label={title}
        align={wide ? "start" : "end"}
        sideOffset={8}
        collisionPadding={12}
        className={cn(
          "flex max-h-[min(32rem,var(--radix-popover-content-available-height))] flex-col p-0",
          wide ? "w-[min(28rem,calc(100vw-1.5rem))]" : "w-[min(22.5rem,calc(100vw-1.5rem))]",
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b pl-3 pr-1">
          <p className="text-sm font-semibold">{title}</p>
          <PopoverClose asChild>
            <Button type="button" size="icon" variant="ghost" aria-label="Close"
              className="min-h-touch min-w-touch">
              <X aria-hidden />
            </Button>
          </PopoverClose>
        </div>
        <div data-snippet-control-content className="min-h-0 overflow-y-auto overscroll-contain p-3">
          {content}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function StylesControl({ compact }: { compact: boolean }) {
  const descriptionId = useId();
  const active = useSnippetGenerator((s) => currentStylePreset(s)?.id);
  const applyStyle = useSnippetGenerator((s) => s.applyStyle);
  const selected = ALL_STYLE_PRESETS.find((style) => style.id === active);
  const background = selected?.settings.background;
  const mat = background?.kind === "solid" ? background.color
    : BG_PRESETS.find((bg) => bg.id === background?.id)?.css;
  return (
    <WorkspaceControl
      title="Styles"
      description="Choose a complete look for your code image."
      wide
      trigger={(
        <Button type="button" variant="outline" aria-label={`Styles: ${selected?.name ?? "Custom"}`}
          className={cn("min-h-touch min-w-touch gap-1.5 px-2.5 max-[359px]:px-1.5",
            compact && "font-mono text-xs")}>
          <span className="size-3.5 shrink-0 rounded-sm border border-current/25 bg-muted
            max-[359px]:hidden [@media(orientation:landscape)_and_(max-height:480px)]:hidden"
            style={mat ? { background: mat } : undefined} aria-hidden />
          <span className="min-[640px]:hidden
            [@media(orientation:landscape)_and_(max-height:480px)]:inline">Styles</span>
          <span className="hidden min-[640px]:inline
            [@media(orientation:landscape)_and_(max-height:480px)]:hidden">
            {selected?.name ?? "Custom"}
          </span>
          <ChevronDown className="hidden size-3.5 min-[640px]:block
            [@media(orientation:landscape)_and_(max-height:480px)]:hidden" aria-hidden />
        </Button>
      )}
    >
      {(close) => (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2
            [@media(orientation:landscape)_and_(max-height:499px)]:grid-cols-4">
            {STYLE_PRESETS.map(({ id, name, description }) => (
              <button
                key={id}
                type="button"
                aria-pressed={active === id}
                aria-describedby={`${descriptionId}-${id}`}
                title={description}
                onClick={() => { applyStyle(id); close(); }}
                className={cn(
                  "min-h-touch min-w-0 overflow-hidden rounded-md border p-1 text-left",
                  "transition-colors hover:border-primary focus-visible:outline-offset-2",
                  active === id ? "border-primary bg-primary/10" : "bg-background",
                )}
              >
                <Image unoptimized src={`/assets/snippet-styles/${id}.webp`} alt="" width={320} height={180}
                  className="aspect-video w-full rounded-sm bg-muted object-cover" />
                <span className="flex items-center justify-between px-1.5 py-1 text-xs font-medium">
                  {name}
                  {active === id && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
                </span>
                <span id={`${descriptionId}-${id}`} hidden>{description}</span>
              </button>
            ))}
          </div>
          <details className="border-t">
            <summary className="min-h-touch cursor-pointer rounded px-1 py-3 text-sm">
              Classic styles
            </summary>
            <div className="flex flex-wrap gap-1.5">
              {CLASSIC_STYLE_PRESETS.map(({ id, name, description }) => (
                <Button key={id} type="button" variant={id === active ? "secondary" : "outline"}
                  className="min-h-touch min-w-touch px-2 !text-xs" aria-pressed={id === active}
                  aria-describedby={`${descriptionId}-${id}`} title={description}
                  onClick={() => { applyStyle(id); close(); }}>
                  {name}
                  <span id={`${descriptionId}-${id}`} hidden>{description}</span>
                </Button>
              ))}
            </div>
          </details>
        </div>
      )}
    </WorkspaceControl>
  );
}

export function AdjustControl({ compact, isCode }: { compact: boolean; isCode: boolean }) {
  const [tab, setTab] = useState(isCode ? "text" : "background");
  const scroll = useRef<HTMLDivElement>(null);
  const activeTab = !isCode && tab === "text" ? "background" : tab;

  useEffect(() => {
    scroll.current?.closest("[data-snippet-control-content]")?.scrollTo({ top: 0 });
  }, [activeTab]);

  return (
    <WorkspaceControl
      title="Adjust image"
      description="Change the type, background, frame or image dimensions."
      trigger={(
        <Button type="button" variant="outline" aria-label="Adjust image" title="Adjust image"
          className={cn("min-h-touch min-w-touch gap-1.5 px-2", compact && "font-mono text-xs")}>
          <SlidersHorizontal aria-hidden />
          <span className="hidden min-[960px]:inline">Adjust</span>
        </Button>
      )}
    >
      {() => (
        <Tabs ref={scroll} value={activeTab} onValueChange={setTab}>
          <TabsList aria-label="Image adjustments"
            className={cn("grid h-auto w-full p-0.5", isCode ? "grid-cols-4" : "grid-cols-3")}>
            {isCode && <TabsTrigger value="text" className="min-h-touch px-1 text-xs">Text</TabsTrigger>}
            <TabsTrigger value="background" className="min-h-touch px-1 text-xs">Backdrop</TabsTrigger>
            <TabsTrigger value="frame" className="min-h-touch px-1 text-xs">Frame</TabsTrigger>
            <TabsTrigger value="layout" className="min-h-touch px-1 text-xs">Layout</TabsTrigger>
          </TabsList>
          {isCode && (
            <TabsContent value="text" className="space-y-3 pt-1">
              <FontSection />
              <ThemeSection />
            </TabsContent>
          )}
          <TabsContent value="background"><BgSection /></TabsContent>
          <TabsContent value="frame"><WindowSection /></TabsContent>
          <TabsContent value="layout" className="space-y-4 pt-1">
            <PaddingSection />
            <LayoutSection />
          </TabsContent>
        </Tabs>
      )}
    </WorkspaceControl>
  );
}
