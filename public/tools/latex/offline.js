const CACHE = "astraa-latex-v1";
const ROUTE = "/tools/latex";

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const page = request.mode === "navigate" && url.pathname === ROUTE;
  if (!page && !url.pathname.startsWith("/_next/static/") &&
    !url.pathname.startsWith("/fonts/") && !url.pathname.startsWith(`${ROUTE}/`) &&
    !url.pathname.startsWith("/assets/foldout/")) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(page ? ROUTE : request, { ignoreVary: true }) ?? Response.error();
  }));
});
