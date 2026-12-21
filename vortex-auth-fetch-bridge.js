/* VORTEX auth bridge: attach Telegram WebApp initData to legacy API fetches. */
(() => {
  "use strict";
  const API_ORIGIN = "https://vortex-api-kyu4.onrender.com";
  const nativeFetch = window.fetch.bind(window);

  window.fetch = function (input, init) {
    const requestUrl = typeof input === "string" ? input : input && input.url;
    let isVortexApi = false;
    try {
      const parsed = new URL(requestUrl, window.location.href);
      isVortexApi = parsed.origin === API_ORIGIN && parsed.pathname.startsWith("/api/v1/");
    } catch (_) {}

    if (!isVortexApi) return nativeFetch(input, init);

    const initData = window.Telegram && window.Telegram.WebApp
      ? window.Telegram.WebApp.initData
      : "";
    if (!initData) return nativeFetch(input, init);

    const sourceHeaders = init && init.headers
      ? init.headers
      : (typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    const headers = new Headers(sourceHeaders || undefined);
    if (!headers.has("X-Telegram-Init-Data")) {
      headers.set("X-Telegram-Init-Data", initData);
    }
    return nativeFetch(input, { ...(init || {}), headers });
  };
})();
