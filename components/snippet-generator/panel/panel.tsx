// components/snippet-generator/panel/panel.tsx
"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Palette, Monitor, Type, LayoutGrid, Share2, Image as ImageIcon, Sparkles } from "lucide-react";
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
import { LayoutSection } from "./layout-section";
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
};

function Group({ icon, title, children }: GroupProps) {
  return (
    <section className="px-4 py-5 border-b last:border-b-0">
      <h3 className="flex items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="text-muted-foreground/70" aria-hidden>
          {icon}
        </span>
        {title}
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
      <Group icon={<Palette className="h-3.5 w-3.5" />} title="Background">
        <BgSection />
      </Group>
      <Group icon={<Monitor className="h-3.5 w-3.5" />} title="Window">
        <WindowSection />
      </Group>
      {mode === "code" && (
        <Group icon={<ImageIcon className="h-3.5 w-3.5" />} title="Theme">
          <ThemeSection />
        </Group>
      )}
      {mode === "code" && (
        <Group icon={<Type className="h-3.5 w-3.5" />} title="Font">
          <FontSection />
        </Group>
      )}
      <Group icon={<LayoutGrid className="h-3.5 w-3.5" />} title="Layout">
        <LayoutSection />
      </Group>
      <Group icon={<Share2 className="h-3.5 w-3.5" />} title="Export">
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
        "max-h-[80dvh] overflow-y-auto p-0",
        "[&>button:last-child]:top-2 [&>button:last-child]:right-2",
        "[&>button:last-child]:grid [&>button:last-child]:size-11",
        "[&>button:last-child]:place-items-center",
      )}
    >
      <SheetHeader className="border-b px-4 py-4 pr-14">
        <SheetTitle>Customize</SheetTitle>
        <SheetDescription>Set the look, layout, and export size of your image.</SheetDescription>
      </SheetHeader>
      <PanelBody {...props} />
    </SheetContent>
  );
}

export function DesktopPanel(props: Props) {
  return (
    <aside
      className={cn(
        "hidden min-w-0 max-h-[calc(100dvh-7.5rem)] self-start",
        "overflow-y-auto overscroll-contain rounded-lg border bg-card xl:sticky xl:top-24 xl:block",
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
          className={cn("min-h-touch", className, compact && "px-2.5 font-mono text-xs")}
        >
          Customize
        </Button>
      </SheetTrigger>
      <SheetBody {...props} />
    </Sheet>
  );
}
