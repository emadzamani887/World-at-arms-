/* World at Arms static asset cache.
   App HTML is always fetched from the network; static assets use stale-while-revalidate. */
"use strict";

const WAA_CACHE_NAME = "waa-static-assets-v1";
const WAA_ASSET_PATTERN = /\.(?:avif|css|gif|ico|jpeg|jpg|js|json|map|png|svg|webp|woff2?|ttf|geojson)$/i;

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("waa-static-") && name !== WAA_CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/rest/v1/") || url.pathname.includes("/functions/v1/")) return;

  // Keep the game page fresh on every entry; use the network, with an offline fallback.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok) {
          const cache = await caches.open(WAA_CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (_) {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response("برای اجرای بازی اتصال اینترنت لازم است.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  if (!WAA_ASSET_PATTERN.test(url.pathname) && !url.pathname.includes("/assets/")) return;

  const cachePromise = caches.open(WAA_CACHE_NAME);
  const cachedPromise = cachePromise.then(cache => cache.match(request));
  const refreshPromise = cachePromise.then(cache =>
    fetch(request, { cache: "no-cache" }).then(response => {
      if (response && response.ok && (response.type === "basic" || response.type === "cors")) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
  );
  // Extend the event lifetime synchronously while refreshing the cached asset.
  event.waitUntil(refreshPromise.catch(() => {}));
  event.respondWith(cachedPromise.then(cached => cached || refreshPromise));
});
