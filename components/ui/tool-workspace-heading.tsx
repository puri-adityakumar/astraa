import type { ReactNode } from "react";

export function ToolWorkspaceHeading({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <header
      data-tool-workspace-heading
      className="space-y-1 [@media(orientation:landscape)_and_(max-height:480px)]:flex
        [@media(orientation:landscape)_and_(max-height:480px)]:flex-wrap
        [@media(orientation:landscape)_and_(max-height:480px)]:items-baseline
        [@media(orientation:landscape)_and_(max-height:480px)]:gap-x-3
        [@media(orientation:landscape)_and_(max-height:480px)]:space-y-0"
    >
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
      <p className="text-base text-muted-foreground">{children}</p>
    </header>
  );
}
