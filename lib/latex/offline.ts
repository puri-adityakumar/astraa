const ROUTE = "/tools/latex";
let priming: Promise<boolean> | undefined;

export function cacheEditor(): Promise<boolean> {
  return priming ??= prepare().then((ready) => {
    if (!ready) priming = undefined;
    return ready;
  });
}

async function prepare(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" || !navigator.serviceWorker) return false;
  try {
    const cache = await caches.open("astraa-latex-v1");
    if (!navigator.onLine) return !!await cache.match(ROUTE, { ignoreVary: true });
    const registration = await navigator.serviceWorker.register(`${ROUTE}/offline.js`, {
      scope: ROUTE,
    });
    const worker = registration.active ?? registration.installing ?? registration.waiting;
    if (!worker) return false;
    if (worker.state !== "activated") {
      await new Promise<void>((resolve, reject) => {
        worker.onstatechange = () => {
          if (worker.state === "activated") resolve();
          if (worker.state === "redundant") reject();
        };
      });
    }
    const assets = new Set([
      `${ROUTE}/starter.bin`, `${ROUTE}/runtime/compiler.js`, `${ROUTE}/runtime/pdf.worker.mjs`,
      "/assets/foldout/tools.svg", "/assets/foldout/mark.svg", "/fonts/FunnelDisplay-SemiBold.woff2",
      "/fonts/ibm-plex-mono-latin-400.woff2",
      "/fonts/ibm-plex-mono-latin-500.woff2",
    ]);
    const entries = performance.getEntriesByType("resource");
    const start = entries.find((e) => e.name.endsWith(`${ROUTE}/starter.bin`))?.startTime ?? 0;
    for (const entry of entries) {
      if (entry.startTime < start) continue;
      const url = new URL(entry.name);
      if (url.origin === location.origin && url.pathname.startsWith("/_next/static/") &&
          /\.(js|css|woff2)$/.test(url.pathname)) {
        assets.add(url.pathname + url.search);
      }
    }
    const shell = await fetch(ROUTE);
    if (!shell.ok || !shell.headers.get("content-type")?.includes("text/html")) return false;
    const html = await shell.clone().text();
    for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
      assets.add(match[1]!);
    }
    await cache.addAll([...assets].map((path) => new Request(path, { cache: "force-cache" })));
    await cache.put(ROUTE, shell);
    for (const request of await cache.keys()) {
      const url = new URL(request.url);
      if (url.pathname !== ROUTE && !assets.has(url.pathname + url.search)) {
        await cache.delete(request);
      }
    }
    return true;
  } catch {
    return false;
  }
}
