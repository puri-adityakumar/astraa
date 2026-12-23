import { NextRequest, NextResponse } from "next/server";

import { logError } from "@/lib/error-handler";
import { localRequestLimit } from "@/lib/rate-limit";

// Cache GitHub data for 5 minutes
interface GitHubStats {
  stars: number;
  contributors: number;
  faces: { id: number; login: string }[];
}

const EMPTY_STATS: GitHubStats = { stars: 0, contributors: 0, faces: [] };
let githubCache: { stats: GitHubStats; timestamp: number } | null = null;
const GITHUB_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getGitHubStats() {
  // Check cache
  if (githubCache && Date.now() - githubCache.timestamp < GITHUB_CACHE_TTL) {
    return githubCache.stats;
  }

  try {
    // Fetch repo info and contributors in parallel
    const [repoResponse, contributorsResponse] = await Promise.all([
      fetch("https://api.github.com/repos/puri-adityakumar/astraa", { next: { revalidate: 300 } }),
      fetch("https://api.github.com/repos/puri-adityakumar/astraa/contributors?per_page=100", {
        next: { revalidate: 300 },
      }),
    ]);

    if (!repoResponse.ok || !contributorsResponse.ok) {
      throw new Error("GitHub API request failed");
    }

    const [repoData, contributorsData] = await Promise.all([
      repoResponse.json(),
      contributorsResponse.json(),
    ]);

    const stars = repoData.stargazers_count || 0;
    const contributors = Array.isArray(contributorsData) ? contributorsData : [];
    const faces = contributors
      .filter((user) => user?.type === "User" && Number.isSafeInteger(user.id)
        && typeof user.login === "string")
      .slice(0, 4)
      .map(({ id, login }) => ({ id, login }));
    const stats = { stars, contributors: contributors.length, faces };

    // Update cache
    githubCache = { stats, timestamp: Date.now() };

    return stats;
  } catch (error) {
    logError(error, { context: "stats github fetch" });
    // Return cached data if available, otherwise zeros
    return githubCache?.stats ?? EMPTY_STATS;
  }
}

const allow = localRequestLimit(30);
let githubRequest: Promise<GitHubStats> | undefined;

export async function GET(request: NextRequest) {
  if (!allow(request)) {
    return NextResponse.json({ error: "Too many requests, please try again later." }, {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }

  githubRequest ??= getGitHubStats().finally(() => {
    githubRequest = undefined;
  });
  return NextResponse.json(await githubRequest);
}
