/* VORTEX Mini App: persistent cache for static resources only. */
const CACHE_PREFIX = "vortex-static-";
const CACHE_NAME = "vortex-static-v28";
const RUNTIME_CACHE = "vortex-runtime-v28";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .concat(names.filter((name) => name.startsWith("vortex-runtime-") && name !== RUNTIME_CACHE))
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("X-Telegram-Init-Data")) return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isApi = /\/api(?:\/|$)/i.test(url.pathname);
  if (isApi) return;

  const isDocument = request.mode === "navigate";
  const isStaticResource = ["script", "style", "image", "font"].includes(request.destination);
  // JavaScript must always be fetched from the current deployment; stale cached bundles can
  // keep old runtime errors alive even after the HTML cache-buster changes.
  if (request.destination === "script") return;
  if (!isDocument && !isStaticResource) return;

  event.respondWith((async () => {
    const cacheName = sameOrigin ? CACHE_NAME : RUNTIME_CACHE;
    const cache = await caches.open(cacheName);

    if (isDocument) {
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        const shell = await cache.match(new URL("./", self.registration.scope).href)
          || await cache.match(new URL("./index.html", self.registration.scope).href);
        if (shell) return shell;
        throw error;
      }
    }

    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
