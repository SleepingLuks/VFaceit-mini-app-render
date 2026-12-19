"use strict";

const STATIC_CACHE = "vortex-static-v3";
const MAX_STATIC_ENTRIES = 120;

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("vortex-static-") && key !== STATIC_CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function isCacheableStatic(request, url) {
  if (request.method !== "GET" || url.origin !== self.location.origin) return false;
  if (request.headers.has("X-Telegram-Init-Data")) return false;
  if (url.pathname === "/" || url.pathname.endsWith(".html")) return false;
  return /\.(?:js|css|png|jpe?g|webp|avif|svg|woff2?|ttf|otf)$/i.test(url.pathname);
}

function isCodeAsset(url) {
  return /\.(?:js|css)$/i.test(url.pathname);
}

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_STATIC_ENTRIES) {
    await Promise.all(keys.slice(0, keys.length - MAX_STATIC_ENTRIES).map(key => cache.delete(key)));
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin === "https://vortex-api-kyu4.onrender.com") {
    event.respondWith(fetch(new Request(request, { credentials: "include" })));
    return;
  }
  if (!isCacheableStatic(request, url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);

    // Always revalidate application code so website fixes reach installed APKs
    // without reinstalling. The browser can use 304 responses to limit traffic.
    if (isCodeAsset(url)) {
      try {
        const response = await fetch(new Request(request, { cache: "no-cache" }));
        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
          await trimCache(cache);
        }
        return response;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    }

    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      await cache.put(request, response.clone());
      await trimCache(cache);
    }
    return response;
  })());
});
