import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { FLAVOUR_COOKIE_NAME, FLAVOUR_TERMINAL, parseFlavour } from "@/lib/terminal/cookies";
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

  const rewritePath = terminalRewritePath(pathname);
  if (rewritePath === null) return NextResponse.next();

  const flavour = parseFlavour(request.cookies.get(FLAVOUR_COOKIE_NAME)?.value);
  const headers = { "Cache-Control": "private, no-cache, no-store, must-revalidate" };
  if (flavour === FLAVOUR_TERMINAL) {
    const url = request.nextUrl.clone();
    url.pathname = rewritePath;
    return NextResponse.rewrite(url, { headers });
  }

  return NextResponse.next({ headers });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|api/|monitoring|.*\\..*).*)",
  ],
};
