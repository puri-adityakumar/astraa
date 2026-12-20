// components/snippet-generator/panel/panel.tsx
"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import {
  ChevronDown, Palette, Monitor, Type, LayoutGrid, Share2, Image as ImageIcon, Sparkles, SlidersHorizontal,
} from "lucide-react";
import { STYLE_PRESETS } from "@/lib/snippet-generator/defaults";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BgSection } from "./bg-section";
import { WindowSection } from "./window-section";
import { ThemeSection } from "./theme-section";
import { FontSection } from "./font-section";
import { LayoutSection, PaddingSection } from "./layout-section";
import { ExportSection } from "./export-section";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";
import type { ExportSizeProvider } from "@/lib/snippet-generator/use-export-actions";

type Props = {
  getCanvasNode: () => HTMLElement | null;
  getExportSize?: ExportSizeProvider | undefined;
};

type GroupProps = {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  collapsible?: boolean;
};

function Group({ icon, title, children, collapsible = false }: GroupProps) {
  const label = (
    <>
      <span className="text-muted-foreground" aria-hidden>{icon}</span>
      {title}
    </>
  );
  if (collapsible) {
    return (
      <details className="group border-b last:border-b-0">
        <summary className="flex min-h-touch cursor-pointer list-none items-center gap-2 px-4
          text-sm font-medium hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
          {label}
          <ChevronDown aria-hidden className="ml-auto size-4 group-open:rotate-180" />
        </summary>
        <div className="px-4 pb-4 pt-1">{children}</div>
      </details>
    );
  }
  return (
    <section className="border-b px-4 py-3 last:border-b-0">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
        {label}
      </h3>
      {children}
    </section>
  );
}

function PanelBody({ getCanvasNode, getExportSize }: Props) {
  const mode = useSnippetGenerator((s) => s.mode);

  return (
    <div className="w-full">
      {mode === "code" && (
        <Group icon={<Sparkles className="size-3.5" />} title="Styles">
          <div className="grid grid-cols-3 gap-1">
            {STYLE_PRESETS.map(({ name, description, settings }) => (
              <Button
                key={name}
                type="button"
                variant="outline"
                title={description}
                className="min-h-touch px-1.5 text-xs"
                onClick={() => useSnippetGenerator.setState(settings)}
              >
                {name}
              </Button>
            ))}
          </div>
        </Group>
      )}
      <Group icon={<Type className="size-3.5" />} title={mode === "code" ? "Text & spacing" : "Spacing"}>
        <div className="space-y-3">
          {mode === "code" && <FontSection />}
          <PaddingSection />
        </div>
      </Group>
      <Group icon={<Palette className="size-3.5" />} title="Background" collapsible>
        <BgSection />
      </Group>
      <Group icon={<Monitor className="size-3.5" />} title="Window" collapsible>
        <WindowSection />
      </Group>
      {mode === "code" && (
        <Group icon={<ImageIcon className="size-3.5" />} title="Syntax theme" collapsible>
          <ThemeSection />
        </Group>
      )}
      <Group icon={<LayoutGrid className="size-3.5" />} title="Layout" collapsible>
        <LayoutSection />
      </Group>
      <Group icon={<Share2 className="size-3.5" />} title="Export options" collapsible>
        <ExportSection getNode={getCanvasNode} getExportSize={getExportSize} />
      </Group>
    </div>
  );
}

function SheetBody(props: Props) {
  return (
    <SheetContent
      side="bottom"
      className={cn(
        "flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0",
        "[&>button:last-child]:top-2 [&>button:last-child]:right-2",
        "[&>button:last-child]:grid [&>button:last-child]:size-11",
        "[&>button:last-child]:place-items-center",
      )}
    >
      <SheetHeader className="shrink-0 border-b px-4 py-3 pr-14">
        <SheetTitle>Customize</SheetTitle>
        <SheetDescription>Set the look, layout, and export size of your image.</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 overflow-y-auto">
        <PanelBody {...props} />
      </div>
    </SheetContent>
  );
}

export function DesktopPanel(props: Props) {
  return (
    <aside
      className={cn(
        "hidden min-w-0 max-h-[calc(100dvh-7.5rem)] self-start",
        "overflow-y-auto rounded-lg border bg-card xl:sticky xl:top-24 xl:block",
      )}
      aria-label="Customize panel"
    >
      <h2 className="sticky top-0 z-10 border-b bg-card px-4 py-3 text-sm font-semibold">
        Customize
      </h2>
      <PanelBody {...props} />
    </aside>
  );
}

export function CustomizeSheet({
  className, compact, ...props
}: Props & { className?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          aria-label="Customize"
          title="Customize"
          className={cn(
            "min-h-touch min-w-touch", className, compact && "px-2.5 font-mono text-xs",
          )}
        >
          <span className={cn(
            !compact && "[@media(min-width:720px)_and_(max-height:480px)]:hidden",
          )}>Customize</span>
          {!compact && <SlidersHorizontal aria-hidden className="hidden
            [@media(min-width:720px)_and_(max-height:480px)]:block" />}
        </Button>
      </SheetTrigger>
      <SheetBody {...props} />
    </Sheet>
  );
}
