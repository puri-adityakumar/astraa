"use client";

import { useState } from "react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { TreePopoverContent } from "./tree-popover-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isNumberInput, parseNumber } from "@/lib/json/numbers";
import type { JsonType, JsonValue } from "@/lib/json/types";

type Props = {
  initialValue: JsonValue;
  initialType: JsonType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (newValue: JsonValue) => void;
  trigger: React.ReactNode;
};

const TYPES: JsonType[] = ["string", "number", "boolean", "null", "object", "array"];

/** Mirrors the 48-character preview cap in lib/json/flatten.ts. */
const PREVIEW_CAP = 48;

function coerce(input: string, target: JsonType): JsonValue {
  switch (target) {
    case "string":
      return input;
    case "number":
      return parseNumber(input);
    case "boolean":
      return input === "true";
    case "null":
      return null;
    case "object":
      return {};
    case "array":
      return [];
  }
}

export function TreeEditPopover({ open, trigger, ...props }: Props) {
  return (
    <Popover open={open} onOpenChange={props.onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {open && (
        <TreePopoverContent>
          <TreeEditFields {...props} />
        </TreePopoverContent>
      )}
    </Popover>
  );
}

function TreeEditFields({
  initialValue,
  initialType,
  onOpenChange,
  onSave,
}: Omit<Props, "open" | "trigger">) {
  const [type, setType] = useState<JsonType>(initialType);
  const initialDraft =
    initialType === "object" || initialType === "array" || initialValue === null
      ? ""
      : String(initialValue);
  const [draft, setDraft] = useState(initialDraft);
  const value = type === "boolean" && draft !== "false" ? "true" : draft;
  const invalidNumber = type === "number" && !isNumberInput(draft);

  return (
    <>
      {typeof initialValue === "string" &&
        initialValue.length > PREVIEW_CAP &&
        type === "string" && (
          <div>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Full value
            </p>
            <div className="mt-1 max-h-32 overflow-y-auto break-all rounded-md border bg-muted/40 p-2 text-foreground">
              {initialValue}
            </div>
          </div>
        )}
      <div>
        <Label htmlFor="edit-type">Type</Label>
        <select
          id="edit-type"
          value={type}
          onChange={(e) => setType(e.target.value as JsonType)}
          className="w-full mt-1 border rounded-md px-2 py-1.5 bg-background min-h-touch"
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {(type === "string" || type === "number" || type === "boolean") && (
        <div>
          <Label htmlFor="edit-value">Value</Label>
          {type === "boolean" ? (
            <select
              id="edit-value"
              value={value}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full mt-1 border rounded-md px-2 py-1.5 bg-background min-h-touch"
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          ) : (
            <Input
              id="edit-value"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              type="text"
              aria-invalid={invalidNumber}
              aria-describedby={invalidNumber ? "number-hint" : undefined}
              className="mt-1"
            />
          )}
          {invalidNumber && (
            <p id="number-hint" className="mt-1 text-destructive">
              Enter a JSON number, e.g. -12.5 or 1e3.
            </p>
          )}
        </div>
      )}
      <div className="sticky bottom-0 col-span-full flex justify-end gap-2 bg-popover">
        <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={invalidNumber}
          onClick={() => {
            if (type !== initialType || value !== initialDraft) onSave(coerce(value, type));
            onOpenChange(false);
          }}
        >
          Save
        </Button>
      </div>
    </>
  );
}
