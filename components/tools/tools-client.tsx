"use client";

import { useTools } from "@/lib/tools-context";
import { ContentGrid } from "@/components/content-grid";

export function ToolsClient() {
  const { categories } = useTools();

  // Calculate stats
  const tools = categories.flatMap(c => c.items);
  const totalTools = tools.length;
  const availableTools = tools.filter(t => !t.comingSoon && !t.wip).length;

  return (
    <div className="web-library mx-auto max-w-7xl scroll-mt-24 space-y-8 pt-16 sm:space-y-12">
      <header className="space-y-3 px-4 text-center sm:space-y-4">
        <h1 className="text-fluid-4xl font-bold">Tools Arsenal</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-fluid-base">
          Discover our collection of powerful utility tools
        </p>
        <div className="flex justify-center gap-4 text-sm text-muted-foreground">
          <span>{totalTools} Total Tools</span>
          <span>•</span>
          <span>{availableTools} Available</span>
        </div>
      </header>

      {/* Categorized Tools List */}
      {categories.map((category) => (
        <section key={category.name} className="space-y-4 sm:space-y-6">
          <div className="flex items-center gap-2 px-4">
            <h2 className="text-fluid-2xl font-semibold">
              {category.name}
            </h2>
            <span className="text-muted-foreground text-sm">
              ({category.items.length})
            </span>
          </div>
          <ContentGrid items={category.items} />
        </section>
      ))}
    </div>
  );
}
