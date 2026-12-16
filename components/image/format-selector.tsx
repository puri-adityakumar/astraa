"use client"

import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ImageFormat } from "@/lib/image/types";

const FORMATS = [
  { value: "image/jpeg", label: "JPEG" },
  { value: "image/png", label: "PNG" },
  { value: "image/webp", label: "WebP" },
] as const;

interface FormatSelectorProps {
  format: ImageFormat;
  onFormatChange: (format: ImageFormat) => void;
  panel: boolean;
}

export function FormatSelector({ format, onFormatChange, panel }: FormatSelectorProps) {
  const id = useId();

  if (panel) {
    return (
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id} className="!text-xs !font-normal text-term-muted">Format</Label>
        <div className="relative">
          <select
            id={id}
            value={format}
            onChange={(event) => onFormatChange(event.currentTarget.value as ImageFormat)}
            className={cn(
              "min-h-touch w-full appearance-none rounded-md border border-term-surface2",
              "bg-term-surface pl-2 pr-7 text-base text-term-fg sm:text-sm",
              "focus-visible:outline focus-visible:outline-2",
              "focus-visible:outline-[var(--term-strong)]",
            )}
          >
            {FORMATS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 size-4
              -translate-y-1/2 text-term-muted"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Format</Label>
      <Select
        value={format}
        onValueChange={(value) => onFormatChange(value as ImageFormat)}
      >
        <SelectTrigger id={id} className="min-h-touch">
          <SelectValue placeholder="Select format" />
        </SelectTrigger>
        <SelectContent>
          {FORMATS.map(({ value, label }) => (
            <SelectItem className="min-h-touch" key={value} value={value}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
