// components/snippet-generator/panel/font-section.tsx
"use client";

import { useId } from "react";
import { FONTS } from "@/lib/snippet-generator/defaults";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";

export function FontSection() {
  const fontId = useId();
  const font = useSnippetGenerator((s) => s.font);
  const setFont = useSnippetGenerator((s) => s.setFont);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor={fontId}>Font family</Label>
        <select
          id={fontId}
          value={font.family}
          onChange={(e) => setFont({ ...font, family: e.target.value })}
          className="min-h-touch w-full rounded-md border bg-background px-2 text-sm"
        >
          {FONTS.map((f) => <option key={f.family} value={f.family}>{f.label}</option>)}
        </select>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <Label>Size</Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {font.size}px
          </span>
        </div>
        <Slider
          thumbProps={{ "aria-label": "Snippet font size" }}
          value={[font.size]}
          min={12}
          max={20}
          step={1}
          onValueChange={([v]) => setFont({ ...font, size: v ?? 14 })}
        />
      </div>
    </div>
  );
}
