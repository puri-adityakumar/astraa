"use client";

import { useId } from "react";
import { HelpCircle } from "lucide-react";
import { hashAlgorithms } from "@/lib/hash";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { HashAlgorithm } from "@/lib/hash";

interface HashSelectorProps {
  selected: HashAlgorithm;
  onChange: (algorithm: HashAlgorithm) => void;
  panel: boolean;
}

export function HashSelector({ selected, onChange, panel }: HashSelectorProps) {
  const selectorId = useId();

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={selectorId}>Hash algorithm</Label>
      <div className="flex items-center gap-2">
        <Select
          value={selected.id}
          onValueChange={(id) => {
            const algorithm = hashAlgorithms.find((choice) => choice.id === id);
            if (algorithm) onChange(algorithm);
          }}
        >
          <SelectTrigger
            id={selectorId}
            className={cn(
              "min-h-touch min-w-0",
              panel && [
                "border-term-surface2 bg-term-bg font-mono text-term-fg focus:ring-term-accent",
              ],
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {hashAlgorithms.map((algorithm) => (
              <SelectItem key={algorithm.id} value={algorithm.id} className="min-h-touch">
                {algorithm.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`About ${selected.name}`}
              className={cn(
                "min-h-touch min-w-touch shrink-0",
                panel && "text-term-muted hover:bg-term-surface2 hover:text-term-fg",
              )}
            >
              <HelpCircle aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" aria-label={`About ${selected.name}`} className="text-sm">
            <p>{selected.description}</p>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
