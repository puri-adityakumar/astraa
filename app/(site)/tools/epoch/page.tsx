import type { Metadata } from "next";
import type { ReactElement } from "react";
import { epochMetadata } from "@/lib/site-metadata";
import { EpochConverter } from "@/components/epoch/epoch-converter";
import { ToolWorkspaceHeading } from "@/components/ui/tool-workspace-heading";

export const metadata: Metadata = epochMetadata;

export default function EpochPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl space-y-4 pt-[4.75rem] sm:space-y-6 sm:pt-20
      [@media(orientation:landscape)_and_(max-height:480px)]:space-y-2
      [@media(orientation:landscape)_and_(max-height:480px)]:pt-12">
      <ToolWorkspaceHeading title="Unix time">
        Convert between Unix timestamps and ISO 8601.
      </ToolWorkspaceHeading>
      <EpochConverter />
    </div>
  );
}
