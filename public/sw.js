const CACHE_VERSION = "localdoc-shell-v2";
const PACK_CACHE = "localdoc-packs-v1";
const CORE_SHELL_URLS = [
  "/",
  "/tools",
  "/offline",
  "/offline-manager",
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/workers/pdf.worker.min.mjs",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_SHELL_URLS))
      .catch(() => undefined)
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION && key !== PACK_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept external ad scripts or external APIs
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const packCached =
            (await caches.match(request, { cacheName: PACK_CACHE })) ||
            (await caches.match(request, { cacheName: PACK_CACHE, ignoreSearch: true }));
          if (packCached) return packCached;
          const shellCached =
            (await caches.match(request)) ||
            (await caches.match(request, { ignoreSearch: true }));
          if (shellCached) return shellCached;
          return (await caches.match("/offline")) || Response.error();
        })
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (
        response.ok &&
        (url.pathname.startsWith("/_next/") ||
          url.pathname.startsWith("/workers/") ||
          url.pathname.startsWith("/wasm/") ||
          url.pathname.startsWith("/ocr/") ||
          url.pathname.startsWith("/standard_fonts/") ||
          url.pathname.startsWith("/icons/"))
      ) {
        const cache = await caches.open(CACHE_VERSION);
        await cache.put(request, response.clone());
      }
      return response;
    })()
  );
});
