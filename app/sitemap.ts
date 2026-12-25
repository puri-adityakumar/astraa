import type { MetadataRoute } from "next";

import { indexableGames } from "@/lib/games";
import { SITE_URL } from "@/lib/page-metadata";
import { toolMetadataBySlug } from "@/lib/site-metadata";
import { tools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const toolPaths = tools
    .filter((tool) => {
      const robots = toolMetadataBySlug[tool.path.split("/").at(-1) ?? ""]?.robots;
      return !tool.comingSoon && !(typeof robots === "object" && robots?.index === false);
    })
    .map((tool) => tool.path);
  const gamePaths = indexableGames().map((game) => game.path);

  return [
    "",
    "/tools",
    ...(gamePaths.length ? ["/arcade"] : []),
    "/explore",
    "/changelog",
    "/privacy",
    ...toolPaths,
    ...gamePaths,
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
