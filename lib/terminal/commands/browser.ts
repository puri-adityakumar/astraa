import type { CommandResult, TerminalCommand } from "../types";

/** Message echoed when a bare /browser opens the panel. */
const BARE_MESSAGE = "Browser opens in a panel.";

const INVALID_ADDRESS = "Enter a host like example.com or a full HTTP or HTTPS URL.";
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const HTTP_SCHEME = /^https?:/i;
const HTTP_PREFIX = /^https?:\/\//i;
const HOST_PORT = /^[^:/?#]+:\d+(?:[/?#]|$)/;

export function parseBrowserAddress(input: string): { url: string } | { error: string } {
  const address = input.trim();
  if (address === "") return { error: "Enter an address, such as example.com." };

  const explicit = HTTP_PREFIX.test(address);
  if (HTTP_SCHEME.test(address) && !explicit) {
    return { error: "Use http:// or https:// before the host." };
  }
  if (!explicit && SCHEME.test(address) && !HOST_PORT.test(address)) {
    return { error: "Only HTTP and HTTPS addresses are supported." };
  }

  const [authority = ""] = address.replace(HTTP_PREFIX, "").split(/[/?#]/, 1);
  if (!authority || /\s/.test(authority) || authority.endsWith(":")) {
    return { error: INVALID_ADDRESS };
  }
  if (/\p{Cc}/u.test(address) || address.split(/[?#]/, 1)[0]?.includes("\\")) {
    return { error: INVALID_ADDRESS };
  }

  try {
    const hostAndPort = decodeURIComponent(authority.slice(authority.lastIndexOf("@") + 1));
    if (!hostAndPort || /[\s\p{Cc}]/u.test(hostAndPort)) {
      return { error: INVALID_ADDRESS };
    }
    const url = new URL(explicit ? address : `https://${address}`);
    return url.hostname ? { url: url.href } : { error: INVALID_ADDRESS };
  } catch {
    return { error: INVALID_ADDRESS };
  }
}

export function normalizeBrowserUrl(input: string): string | null {
  const result = parseBrowserAddress(input);
  return "url" in result ? result.url : null;
}

/**
 * /browser (alias /web): bare or empty args open the panel on its start
 * page; an address normalises (bare hosts get https://) and opens the panel
 * there. Unusable addresses answer with an error instead of opening.
 */
export function runBrowser(args: string): CommandResult {
  const input = args.trim();
  if (input === "") {
    return { type: "browser", url: null, output: [{ type: "text", text: BARE_MESSAGE }] };
  }
  const result = parseBrowserAddress(input);
  if ("error" in result) {
    return {
      type: "answer",
      output: [
        {
          type: "error",
          text: `Cannot open "${input}". ${result.error}`,
        },
      ],
    };
  }
  return {
    type: "browser",
    url: result.url,
    output: [{ type: "text", text: `Opening ${result.url} in the browser panel.` }],
  };
}

export const browserCommand: TerminalCommand = {
  name: "browser",
  aliases: ["web"],
  summary: "Open a host or HTTP(S) URL in the Browser workspace",
  usage: ["/browser", "/browser example.com", "/browser https://example.com/path"],
  category: "Utilities",
  slug: null,
  status: "live",
  run(args: string): CommandResult {
    return runBrowser(args);
  },
};
