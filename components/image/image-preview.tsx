"use client";

import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImageDimensions } from "@/lib/image/types";
import type { ReactElement } from "react";

interface ImagePreviewProps {
  image: string | null;
  loading: boolean;
  panel: boolean;
  dimensions: ImageDimensions | null;
  centerCrop: boolean;
}

export function ImagePreview({
  image, loading, panel, dimensions, centerCrop,
}: ImagePreviewProps): ReactElement {
  const ratio = !panel && dimensions ? dimensions.width / dimensions.height : null;
  return (
    <div
      className={cn(
        "relative mx-auto overflow-hidden rounded-md",
        panel ? "h-14 bg-term-surface sm:h-44" : "aspect-[3/2] bg-muted",
      )}
      style={ratio ? { aspectRatio: ratio, maxWidth: `${24 * ratio}rem` } : undefined}
    >
      {image ? (
        <Image
          src={image}
          alt="Preview"
          fill
          unoptimized
          className={ratio ? (centerCrop ? "object-cover" : "object-fill") : "object-contain"}
        />
      ) : (
        <div className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center",
          panel ? "text-xs text-term-muted" : "text-sm text-muted-foreground",
        )}>
          <ImageIcon aria-hidden="true" className={panel ? "size-5" : "size-8 text-primary"} />
          <p className={panel ? "sr-only sm:not-sr-only" : undefined}>
            {loading ? "Reading image…" : "Upload an image to preview"}
          </p>
        </div>
      )}
    </div>
  );
}
