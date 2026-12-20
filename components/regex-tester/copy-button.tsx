"use client";

import { useCallback, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/use-toast";
import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

export interface CopyButtonProps {
  text: string;
  label: string;
  size?: ButtonProps["size"];
  className?: string;
  disabled?: boolean;
  tooltip?: boolean;
}

export function CopyButton({
  text,
  label,
  size = "icon",
  className,
  disabled,
  tooltip = false,
}: CopyButtonProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const result = await copyToClipboard(text);
    if (result.success) {
      setCopied(true);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard`,
      });
      window.setTimeout(() => setCopied(false), 1500);
    } else {
      toast({
        title: "Copy failed",
        description: result.error,
        variant: "destructive",
      });
    }
  }, [text, label, toast]);

  const isIcon = size === "icon";

  const inactive = disabled || text.length === 0;
  const button = (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleCopy}
      disabled={inactive}
      aria-label={`Copy ${label}`}
      className={cn(
        "shrink-0 min-h-touch",
        isIcon && "min-w-touch",
        className,
      )}
    >
      {copied ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Copy className="h-4 w-4" aria-hidden="true" />
      )}
      {!isIcon && <span className="ml-2">Copy</span>}
    </Button>
  );

  if (!tooltip) return button;
  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        {inactive ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent>{copied ? "Copied" : `Copy ${label}`}</TooltipContent>
    </Tooltip>
  );
}
