"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

export const MAX_DROP_BYTES = 100 * 1024;

export const DROP_ACCEPT = [
  ".txt",
  ".log",
  ".csv",
  ".json",
  ".md",
  ".html",
] as const;

export interface FileDropZoneProps {
  children: ReactNode;
  status: ReactNode;
  toolbar?: ReactNode;
  onText: (text: string) => void;
}

function hasAcceptedExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return DROP_ACCEPT.some((ext) => lower.endsWith(ext));
}

function isFileDrag(event: DragEvent<HTMLDivElement>): boolean {
  const { types } = event.dataTransfer;
  return types.includes("Files") || types.includes("application/x-moz-file");
}

export function FileDropZone({ children, status, toolbar, onText }: FileDropZoneProps) {
  const [active, setActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const { toast } = useToast();

  const handleDragEnter = useCallback((e: DragEvent<HTMLDivElement>) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setActive(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    if (dragDepthRef.current === 0) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setActive(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  const loadFile = useCallback(
    (file: File) => {
      if (!hasAcceptedExtension(file.name)) {
        toast({
          title: "Unsupported file",
          description: "Choose a .txt, .log, .csv, .json, .md, or .html file.",
          variant: "destructive",
        });
        return;
      }

      if (file.size > MAX_DROP_BYTES) {
        toast({
          title: "File too large",
          description: `${file.name} is larger than the 100 KB test-string limit.`,
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== "string") return;
        onText(result);
        toast({
          title: "File loaded",
          description: `${file.name} pasted into the test string.`,
        });
      };
      reader.onerror = () => {
        toast({
          title: "Could not read file",
          description: reader.error?.message ?? "Unknown error",
          variant: "destructive",
        });
      };
      reader.readAsText(file);
    },
    [onText, toast],
  );

  // Safety: if the user drops outside the window the drag state can stick.
  useEffect(() => {
    const reset = () => {
      dragDepthRef.current = 0;
      setActive(false);
    };
    window.addEventListener("dragend", reset);
    window.addEventListener("drop", reset);
    return () => {
      window.removeEventListener("dragend", reset);
      window.removeEventListener("drop", reset);
    };
  }, []);

  return (
    <div className={cn(toolbar && "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1")}>
      <input
        ref={inputRef}
        type="file"
        accept={DROP_ACCEPT.join(",")}
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) loadFile(file);
        }}
      />
      {toolbar}
      {toolbar && (
        <Tooltip delayDuration={150}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Load text file"
              className="min-h-touch min-w-touch"
              onClick={() => inputRef.current?.click()}
            >
              <Upload aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Load text file · up to 100 KB</TooltipContent>
        </Tooltip>
      )}
      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={(e) => {
          const file = e.dataTransfer.files[0];
          if (!file && !isFileDrag(e)) return;
          e.preventDefault();
          e.stopPropagation();
          dragDepthRef.current = 0;
          setActive(false);
          if (file) loadFile(file);
        }}
        className={cn("relative", toolbar && "col-span-2")}
      >
        {children}
        {active && (
          <div
            className={cn(
              "pointer-events-none absolute inset-0 z-10 flex items-center justify-center",
              "rounded-md border-2 border-dashed border-primary",
              "bg-background/90 text-sm font-medium text-primary",
            )}
          >
            <span className="inline-flex items-center gap-2">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Drop to replace the test string
            </span>
          </div>
        )}
      </div>
      {!toolbar && <div className="flex flex-wrap items-center justify-between gap-x-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => inputRef.current?.click()}
          className="min-h-touch gap-2 px-2 text-xs"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          Load text file
        </Button>
        {status}
      </div>}
    </div>
  );
}
