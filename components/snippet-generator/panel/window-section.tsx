"use client";

import { useId } from "react";
import { FRAME_FINISHES } from "@/lib/snippet-generator/defaults";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSnippetGenerator } from "@/lib/stores/snippet-generator";

export function WindowSection() {
  const chromeId = useId();
  const filenameId = useId();
  const finishId = useId();
  const chrome = useSnippetGenerator((s) => s.windowChrome);
  const filename = useSnippetGenerator((s) => s.filename);
  const setWindowChrome = useSnippetGenerator((s) => s.setWindowChrome);
  const setFilename = useSnippetGenerator((s) => s.setFilename);
  const finish = useSnippetGenerator((s) => s.frameFinish);
  const setFinish = useSnippetGenerator((s) => s.setFrameFinish);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor={chromeId}>Window chrome</Label>
        <select
          id={chromeId}
          value={chrome}
          className="min-h-touch w-full rounded-md border bg-background px-2 text-sm"
          onChange={({ target: { value } }) => {
            if (value === "macos" || value === "windows" || value === "minimal" || value === "none") {
              setWindowChrome(value);
            }
          }}
        >
          <option value="macos">macOS</option>
          <option value="windows">Windows</option>
          <option value="minimal">Minimal</option>
          <option value="none">None</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor={finishId}>Frame finish</Label>
        <select
          id={finishId}
          value={finish}
          className="min-h-touch w-full rounded-md border bg-background px-2 text-sm"
          onChange={(event) => {
            const next = FRAME_FINISHES.find(({ id }) => id === event.currentTarget.value);
            if (next) setFinish(next.id);
          }}
        >
          {FRAME_FINISHES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <div>
        <Label htmlFor={filenameId}>Filename</Label>
        <Input
          id={filenameId}
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          maxLength={100}
        />
      </div>
    </div>
  );
}
