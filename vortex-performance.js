/* VORTEX performance layer: per-player offline profile cache + Render wake/retry.
   Only stable GET responses are cached. Live matchmaking/admin endpoints are never cached. */
(function () {
  "use strict";
  if (window.__VORTEX_PERF_V1__) return;
  window.__VORTEX_PERF_V1__ = true;

  var API_BASE = (window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  var nativeFetch = window.fetch.bind(window);
  var DB_NAME = "vortex-player-cache";
  var STORE = "responses";
  var MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;
  var DB_PROMISE;

  function openDb() {
    if (DB_PROMISE) return DB_PROMISE;
    DB_PROMISE = new Promise(function (resolve) {
      if (!("indexedDB" in window)) return resolve(null);
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
    });
    return DB_PROMISE;
  }

  function playerIdFromHeaders(headers) {
    try {
      var raw = headers && headers.get("X-Telegram-Init-Data");
      if (!raw) return "";
      var params = new URLSearchParams(raw);
      var user = JSON.parse(params.get("user") || "{}");
      return user && user.id ? String(user.id) : "";
    } catch (_) { return ""; }
  }

  function cacheKey(uid, url) { return uid + "|" + url; }

  async function readCache(key) {
    var db = await openDb();
    if (!db) return null;
    return new Promise(function (resolve) {
      var tx = db.transaction(STORE, "readonly");
      var req = tx.objectStore(STORE).get(key);
      req.onsuccess = function () {
        var value = req.result;
        resolve(value && Date.now() - value.savedAt <= MAX_STALE_MS ? value : null);
      };
      req.onerror = function () { resolve(null); };
    });
  }

  async function writeCache(value) {
    var db = await openDb();
    if (!db) return;
    return new Promise(function (resolve) {
      var tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  }

  function isCacheable(url, method, uid) {
    if (!uid || method !== "GET" || !API_BASE || url.indexOf(API_BASE + "/") !== 0) return false;
    var path = url.slice(API_BASE.length).split("?")[0];
    return path === "/api/v1/me" || path === "/api/v1/leaderboard";
  }

  async function fetchWithRetry(input, init) {
    var url = typeof input === "string" ? input : input.url;
    var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var headers = new Headers((init && init.headers) || (input && input.headers) || {});
    var uid = playerIdFromHeaders(headers);
    var canCache = isCacheable(url, method, uid);
    var key = canCache ? cacheKey(uid, url) : "";
    var cached = canCache ? await readCache(key) : null;

    if (cached) {
      // Refresh in the background; stale data is only a display fallback.
      revalidate(input, init, key, url);
      return new Response(cached.body, {
        status: cached.status || 200,
        statusText: cached.statusText || "OK",
        headers: cached.headers || { "Content-Type": "application/json" }
      });
    }

    // Wait for the shared Render wake check before the first uncached API request.
    // If wake-up fails, the normal request retry loop still gets a chance to recover.
    if (API_BASE && url.indexOf(API_BASE + "/") === 0) await ping();
    return requestWithRetry(input, init, canCache ? key : "", url);
  }

  async function revalidate(input, init, key, url) {
    try {
      var response = await requestWithRetry(input, init, key, url);
      if (response && response.ok) {
        var fresh = await response.clone().text();
        window.dispatchEvent(new CustomEvent("vortex:cache-updated", {
          detail: { path: new URL(url).pathname, body: fresh }
        }));
      }
    } catch (_) { /* Keep the last known good cache. */ }
  }

  async function requestWithRetry(input, init, key, url) {
    var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var attempts = method === "GET" ? 4 : 1;
    var lastError;
    for (var i = 0; i < attempts; i++) {
      try {
        // Ignore the app's 15s GET abort signal: Render cold starts may take longer.
        // Writes keep their original signal and are never automatically replayed.
        var options = Object.assign({}, init || {});
        var attemptController = null;
        var attemptTimer = null;
        if (method === "GET") {
          attemptController = new AbortController();
          attemptTimer = setTimeout(function () { attemptController.abort(); }, 25000);
          options.signal = attemptController.signal;
          options.cache = "no-store";
        }
        var response;
        try {
          response = await nativeFetch(input, options);
        } finally {
          if (attemptTimer) clearTimeout(attemptTimer);
        }
        if (response.ok && key) {
          var body = await response.clone().text();
          await writeCache({
            key: key,
            body: body,
            status: response.status,
            statusText: response.statusText,
            headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" },
            savedAt: Date.now()
          });
        }
        if (response.status >= 500 && i < attempts - 1 && method === "GET") {
          await new Promise(function (r) { setTimeout(r, 900 * (i + 1)); });
          continue;
        }
        return response;
      } catch (error) {
        lastError = error;
        if (method !== "GET" || i === attempts - 1) throw error;
        await new Promise(function (r) { setTimeout(r, 900 * (i + 1)); });
      }
    }
    throw lastError || new Error("VORTEX API unavailable");
  }

  window.fetch = function (input, init) {
    return fetchWithRetry(input, init);
  };

  // Wake Render as soon as the Mini App opens. API requests wait for this
  // shared readiness check, preventing the first request from racing startup.
  var WAKE_PROMISE = null;
  async function ping() {
    if (!API_BASE || document.visibilityState === "hidden") return false;
    if (WAKE_PROMISE) return WAKE_PROMISE;

    WAKE_PROMISE = (async function () {
      for (var attempt = 0; attempt < 4; attempt++) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, 20000);
        try {
          var response = await nativeFetch(API_BASE + "/health", {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
          });
          if (response.ok) return true;
        } catch (_) {
          // Render may still be starting; retry below.
        } finally {
          clearTimeout(timer);
        }
        if (attempt < 3) {
          await new Promise(function (resolve) {
            setTimeout(resolve, 1200 * (attempt + 1));
          });
        }
      }
      return false;
    })();

    try {
      return await WAKE_PROMISE;
    } finally {
      WAKE_PROMISE = null;
    }
  }

  ping();
  setInterval(ping, 4 * 60 * 1000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") ping();
  });
})();
