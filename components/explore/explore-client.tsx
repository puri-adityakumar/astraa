"use client";

import { Gamepad2, Wrench } from "lucide-react";
import { useTools } from "@/lib/tools-context";
import { games } from "@/lib/games";
import { ContentGrid } from "@/components/content-grid";

export function ExploreClient() {
  const { tools } = useTools();

  return (
    <div className="web-library mx-auto max-w-7xl scroll-mt-24 space-y-8 pt-16 sm:space-y-12">
      <header className="space-y-3 px-4 text-center sm:space-y-4">
        <h1 className="text-fluid-4xl font-bold">Explore</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-fluid-base">
          Browse everyday tools, arcade games, and puzzles.
        </p>
      </header>

      {/* Tools Section */}
      <section className="space-y-4 sm:space-y-6">
        <div className="flex items-center gap-2 px-4">
          <Wrench className="h-5 w-5 sm:h-6 sm:w-6" />
          <h2 className="text-fluid-2xl font-semibold">Tools</h2>
          <span className="text-muted-foreground text-sm">
            ({tools.length})
          </span>
        </div>
        <ContentGrid items={tools} />
      </section>

      {/* Games Section */}
      <section className="space-y-4 sm:space-y-6">
        <div className="flex items-center gap-2 px-4">
          <Gamepad2 className="h-5 w-5 sm:h-6 sm:w-6" />
          <h2 className="text-fluid-2xl font-semibold">Arcade</h2>
          <span className="text-muted-foreground text-sm">
            ({games.length})
          </span>
        </div>
        <ContentGrid items={games} />
      </section>
    </div>
  );
}
