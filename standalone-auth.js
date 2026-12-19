(function () {
  "use strict";

  var API = String(window.FACEIT_API_BASE || "https://vortex-api-kyu4.onrender.com").replace(/\/$/, "");
  var API_ORIGIN = new URL(API).origin;
  var nativeFetch = window.fetch.bind(window);
  var releaseRequests;
  var authReady = new Promise(function (resolve) { releaseRequests = resolve; });
  var storageKey = "vortex-standalone-user";

  function readCachedUser() {
    try { return JSON.parse(localStorage.getItem(storageKey) || "null"); }
    catch (_) { return null; }
  }

  function installTelegramCompatibility(user) {
    user = user || {};
    var noop = function () {};
    var webApp = {
      initData: "",
      initDataUnsafe: {
        user: {
          id: Number(user.id || 0),
          username: user.username || "",
          first_name: user.display_name || user.nickname || "VORTEX Player",
          last_name: "",
          photo_url: null
        }
      },
      platform: "android",
      version: "8.0",
      colorScheme: "dark",
      themeParams: {},
      isExpanded: true,
      viewportHeight: window.innerHeight,
      viewportStableHeight: window.innerHeight,
      ready: noop,
      expand: noop,
      close: noop,
      onEvent: noop,
      offEvent: noop,
      sendData: noop,
      enableClosingConfirmation: noop,
      disableClosingConfirmation: noop,
      disableVerticalSwipes: noop,
      enableVerticalSwipes: noop,
      setHeaderColor: noop,
      setBackgroundColor: noop,
      openLink: function (url) { window.open(url, "_blank", "noopener"); },
      openTelegramLink: function (url) { window.open(url, "_blank", "noopener"); },
      showAlert: function (message) { window.alert(String(message)); },
      showConfirm: function (message, callback) {
        var answer = window.confirm(String(message));
        if (typeof callback === "function") callback(answer);
      },
      HapticFeedback: { impactOccurred: noop, notificationOccurred: noop, selectionChanged: noop },
      MainButton: { show: noop, hide: noop, enable: noop, disable: noop, setText: noop, onClick: noop, offClick: noop },
      BackButton: { show: noop, hide: noop, onClick: noop, offClick: noop }
    };
    window.Telegram = window.Telegram || {};
    window.Telegram.WebApp = webApp;
  }

  function showLogin(errorText) {
    if (document.getElementById("vortex-standalone-auth")) return;
    var root = document.createElement("section");
    root.id = "vortex-standalone-auth";
    root.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:radial-gradient(ellipse at 50% 15%,rgba(115,75,180,.28),transparent 55%),rgba(13,11,22,.98);color:#f4efff;font-family:Inter,Arial,sans-serif";
    root.innerHTML = '<form id="vortex-login-form" style="width:min(100%,390px);box-sizing:border-box;padding:25px 21px;border:1px solid rgba(174,139,235,.28);border-radius:22px;background:linear-gradient(145deg,rgba(36,29,53,.98),rgba(20,18,32,.99));box-shadow:0 22px 70px rgba(0,0,0,.5)"><div style="font-size:12px;letter-spacing:.22em;color:#bda1f4;font-weight:800">VORTEX FACEIT</div><h1 style="margin:10px 0 6px;font-size:25px">Вход в аккаунт</h1><p style="margin:0 0 20px;color:#bcb4ce;font-size:13px;line-height:1.5">Введи код аккаунта и пароль, созданные в разделе защиты аккаунта.</p><label style="display:block;margin:0 0 7px;font-size:12px;color:#d8cfee">Код аккаунта</label><input name="login" autocomplete="username" autocapitalize="characters" required minlength="8" maxlength="64" placeholder="BS-XXXXX-XXXXX-XXXXX-XXXXX" style="width:100%;box-sizing:border-box;padding:14px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px;outline:none"><label style="display:block;margin:15px 0 7px;font-size:12px;color:#d8cfee">Пароль</label><input name="password" type="password" autocomplete="current-password" required minlength="10" maxlength="256" placeholder="Пароль аккаунта" style="width:100%;box-sizing:border-box;padding:14px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px;outline:none"><div id="vortex-login-error" role="alert" style="min-height:18px;margin:10px 0;color:#ff9da8;font-size:12px"></div><button id="vortex-login-submit" type="submit" style="width:100%;padding:14px;border:0;border-radius:12px;background:linear-gradient(110deg,#8054c8,#a16be3);color:white;font-size:14px;font-weight:800">ВОЙТИ</button><p style="margin:15px 0 0;color:#928aa5;font-size:11px;line-height:1.5">Если у тебя ещё нет кода аккаунта, сначала настрой защиту существующего профиля. Регистрация новых аккаунтов будет добавлена отдельным безопасным этапом.</p></form>';
    document.body.appendChild(root);
    var form = root.querySelector("form");
    var error = root.querySelector("#vortex-login-error");
    var button = root.querySelector("button");
    if (errorText) error.textContent = errorText;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      error.textContent = "";
      button.disabled = true;
      button.textContent = "ПРОВЕРКА…";
      var data = new FormData(form);
      try {
        var response = await nativeFetch(API + "/api/v1/auth/login", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            login: String(data.get("login") || "").trim(),
            password: String(data.get("password") || "")
          })
        });
        var result = await response.json().catch(function () { return {}; });
        if (!response.ok) {
          if (response.status === 429) throw new Error("Слишком много попыток. Попробуй позже.");
          throw new Error("Неверный код аккаунта или пароль.");
        }
        localStorage.setItem(storageKey, JSON.stringify(result.user));
        window.location.reload();
      } catch (err) {
        error.textContent = err && err.message ? err.message : "Не удалось войти. Проверь соединение.";
        button.disabled = false;
        button.textContent = "ВОЙТИ";
      }
    });
  }

  window.fetch = function (input, init) {
    var requestUrl;
    try { requestUrl = new URL(typeof input === "string" ? input : input.url, window.location.href); }
    catch (_) { return nativeFetch(input, init); }
    if (requestUrl.origin !== API_ORIGIN) return nativeFetch(input, init);
    return authReady.then(function () {
      var options = Object.assign({}, init || {}, { credentials: "include" });
      return nativeFetch(input, options);
    });
  };

  installTelegramCompatibility(readCachedUser());
  window.VORTEX_STANDALONE_LOGOUT = async function () {
    try {
      await nativeFetch(API + "/api/v1/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      localStorage.removeItem(storageKey);
      window.location.reload();
    }
  };

  (async function verifySession() {
    try {
      var response = await nativeFetch(API + "/api/v1/auth/session", {
        credentials: "include",
        cache: "no-store"
      });
      if (!response.ok) throw new Error("SESSION_REQUIRED");
      var result = await response.json();
      localStorage.setItem(storageKey, JSON.stringify(result.user));
      installTelegramCompatibility(result.user);
      releaseRequests();
    } catch (_) {
      localStorage.removeItem(storageKey);
      installTelegramCompatibility(null);
      showLogin();
    }
  })();
})();
