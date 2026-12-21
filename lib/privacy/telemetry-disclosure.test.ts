import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function read(relativePath: string): string {
  return readFileSync(resolve(repoRoot, relativePath), "utf8");
}

const SENTRY_CONFIG_FILES = [
  "instrumentation-client.ts",
  "sentry.server.config.ts",
  "sentry.edge.config.ts",
];

function restorationComments(relativePath: string): string {
  return read(relativePath).split("\n").filter((line) => /^\s*\/\//.test(line)).join("\n");
}

describe("retired Sentry restoration configuration (issue #96)", () => {
  it.each(SENTRY_CONFIG_FILES)("keeps PII disabled in the commented setup in %s", (file) => {
    const config = restorationComments(file);
    expect(config).toMatch(/sendDefaultPii\s*:\s*false/);
    expect(config).not.toMatch(/sendDefaultPii\s*:\s*true/);
  });

  it("keeps text masking and media blocking in the commented replay setup", () => {
    const config = restorationComments("instrumentation-client.ts");
    expect(config).toMatch(/replayIntegration\s*\(/);
    expect(config).toMatch(/maskAllText\s*:\s*true/);
    expect(config).toMatch(/blockAllMedia\s*:\s*true/);
    expect(config).not.toMatch(/maskAllText\s*:\s*false/);
    expect(config).not.toMatch(/blockAllMedia\s*:\s*false/);
  });

  it("keeps finite replay sampling in the commented setup", () => {
    const config = restorationComments("instrumentation-client.ts");
    expect(config).toMatch(/replaysSessionSampleRate\s*:\s*0\.1/);
    expect(config).not.toMatch(/replaysSessionSampleRate\s*:\s*1(\.0)?\b/);
  });
});

describe("privacy policy disclosure contract (issue #221)", () => {
  const policy = read("app/(site)/privacy/privacy-policy.md");

  it("states Sentry is disabled rather than describing active replay or reporting", () => {
    expect(policy).toMatch(/Sentry is disabled/i);
    expect(policy).toMatch(/does not send Sentry error reports, performance traces or session replay/i);
    expect(policy).not.toMatch(/we use Sentry|Sentry receives|Sentry records|sendDefaultPii/i);
  });

  it("discloses production analytics and their dependence on deployment", () => {
    expect(policy).toMatch(/Vercel Web Analytics/i);
    expect(policy).toMatch(/Speed Insights/i);
    expect(policy).toMatch(/production builds/i);
    expect(policy).toMatch(/when the deployment serves those scripts/i);
  });

  it("discloses the visitor counter and its deduplication cookie", () => {
    expect(policy).toMatch(/astraa_visited/);
    expect(policy).toMatch(/24 hours/);
    expect(policy).toMatch(/Visitor Counter/i);
    expect(policy).toMatch(/when Upstash Redis is configured/i);
    expect(policy).toMatch(/rate-limited\s+using an IP address/i);
  });

  it("distinguishes persistent preferences and tool content from Terminal history", () => {
    expect(policy).toMatch(/astraa_flavour/);
    expect(policy).toMatch(/astraa_term_theme/);
    expect(policy).toMatch(/IndexedDB, with localStorage as a fallback/);
    expect(policy).toMatch(/JSON drafts, Regex work,\s+Snippet code and saved Markdown files/);
    expect(policy).toMatch(/command history and scrollback in memory/);
    expect(policy).toMatch(/Regex Tester can put your pattern, flags, test text and replacement/);
  });

  it("distinguishes online rate and embed requests from local input processing", () => {
    expect(policy).toMatch(/jsDelivr/);
    expect(policy).toMatch(/ExchangeRate-API as a fallback/);
    expect(policy).toMatch(/Astraa, which looks up prices through CoinGecko when configured/);
    expect(policy).toMatch(/amount you enter\s+is used in your browser, not sent/);
    expect(policy).toMatch(/Terminal Browser.*embedded frame/);
    expect(policy).toMatch(/Markdown previews can request images/);
  });

  it("discloses local Lofi persistence and the explicit Dino handoff", () => {
    expect(policy).toMatch(/white, pink and brown noise are generated\s+in your browser only after/);
    expect(policy).toMatch(/only\s+choosing \*\*Load from YouTube\*\* embeds YouTube’s player/);
    expect(policy).toMatch(/Nothing is requested from YouTube\s+before that/);
    expect(policy).toMatch(/localStorage \(`astraa-lofi-studio-v1`\)/);
    expect(policy).toMatch(/Only choosing \*\*Open external site\*\* opens `chromedino\.com`/);
    expect(policy).toMatch(/without sending the Astraa page as a referrer/);
    expect(policy).toMatch(/does not embed the destination/);
  });
});
