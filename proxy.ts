import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { FLAVOUR_COOKIE_NAME, FLAVOUR_LEGACY, parseFlavour } from "@/lib/terminal/cookies";
import { terminalRewritePath } from "@/lib/terminal/flavour";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // Direct hits on the internal terminal routes are redirected to the
  // public URL (/terminal -> /, /terminal/tools/x -> /tools/x).
  if (pathname === "/terminal" || pathname.startsWith("/terminal/")) {
    const publicPath =
      pathname === "/terminal" ? "/" : pathname.slice("/terminal".length);
    const url = request.nextUrl.clone();
    url.pathname = publicPath;
    return NextResponse.redirect(url, 308);
  }

  // Flavour routing: without the legacy cookie, /, /tools and registered
  // /tools/<slug> pages render the terminal routes while the address bar
  // keeps the public URL. Everything else falls through unchanged.
  const rewritePath = terminalRewritePath(pathname);
  const flavour = parseFlavour(
    request.cookies.get(FLAVOUR_COOKIE_NAME)?.value,
  );

  if (rewritePath !== null && flavour !== FLAVOUR_LEGACY) {
    const url = request.nextUrl.clone();
    url.pathname = rewritePath;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|api/|monitoring|.*\\..*).*)",
  ],
};
