(function () {
  "use strict";

  var API = String(window.FACEIT_API_BASE || "https://vortex-api-kyu4.onrender.com").replace(/\/$/, "");
  var API_ORIGIN = new URL(API).origin;
  var nativeFetch = window.fetch.bind(window);
  var releaseRequests;
  var authReady = new Promise(function (resolve) { releaseRequests = resolve; });
  var storageKey = "vortex-standalone-user";
  var sessionTokenKey = "vortex-standalone-session-token";

  function readSessionToken() {
    try { return localStorage.getItem(sessionTokenKey) || ""; }
    catch (_) { return ""; }
  }

  function readCachedUser() {
    try { return JSON.parse(localStorage.getItem(storageKey) || "null"); }
    catch (_) { return null; }
  }

  function installTelegramCompatibility(user) {
    user = user || {};
    var noop = function () {};
    var webApp = {
      // Backend recognizes this sentinel only when a valid vortex_session cookie is present.
      initData: "vortex_standalone",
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

  async function finishAuthentication(result) {
    if (!result || !result.user) throw new Error("Сервер не подтвердил аккаунт. Проверь данные и попробуй ещё раз.");
    if (!result.session_token) {
      throw new Error("Сервер не выдал ключ сессии. Обнови приложение и повтори вход.");
    }

    // The API deliberately returns a session token for WebView clients.
    // Do not depend on a third-party Set-Cookie being persisted by Android.
    localStorage.setItem(storageKey, JSON.stringify(result.user));
    localStorage.setItem(sessionTokenKey, result.session_token);

    try {
      if (window.VortexOverlayBridge &&
          typeof window.VortexOverlayBridge.flushSessionCookies === "function") {
        window.VortexOverlayBridge.flushSessionCookies();
      }
    } catch (_) {}

    var sessionResponse = await nativeFetch(API + "/api/v1/auth/session", {
      credentials: "include",
      cache: "no-store",
      headers: { "Authorization": "Bearer " + result.session_token }
    });
    if (!sessionResponse.ok) {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(sessionTokenKey);
      throw new Error("Сервер выдал сессию, но не подтвердил её. Повтори вход.");
    }
    var session = await sessionResponse.json().catch(function () { return {}; });
    if (!session.user) {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(sessionTokenKey);
      throw new Error("Сервер не подтвердил активную сессию. Попробуй войти ещё раз.");
    }
    localStorage.setItem(storageKey, JSON.stringify(session.user));
    installTelegramCompatibility(session.user);
    window.location.reload();
  }

  function showLogin(errorText) {
    if (document.getElementById("vortex-standalone-auth")) return;
    var root = document.createElement("section");
    root.id = "vortex-standalone-auth";
    root.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:radial-gradient(ellipse at 50% 15%,rgba(115,75,180,.28),transparent 55%),rgba(13,11,22,.98);color:#f4efff;font-family:Inter,Arial,sans-serif";
    root.innerHTML = '<div style="width:min(100%,390px);box-sizing:border-box;padding:25px 21px;border:1px solid rgba(174,139,235,.28);border-radius:22px;background:linear-gradient(145deg,rgba(36,29,53,.98),rgba(20,18,32,.99));box-shadow:0 22px 70px rgba(0,0,0,.5)"><div style="font-size:12px;letter-spacing:.22em;color:#bda1f4;font-weight:800">VORTEX FACEIT</div><h1 id="vortex-auth-title" style="margin:10px 0 6px;font-size:25px">Вход в аккаунт</h1><p id="vortex-auth-description" style="margin:0 0 20px;color:#bcb4ce;font-size:13px;line-height:1.5">Войди по логину и паролю. Старые профили могут использовать код аккаунта из защиты аккаунта.</p><form id="vortex-login-form"><label style="display:block;margin:0 0 7px;font-size:12px;color:#d8cfee">Логин или код аккаунта</label><input name="login" autocomplete="username" required minlength="3" maxlength="64" placeholder="Логин или BS-код" style="width:100%;box-sizing:border-box;padding:14px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px;outline:none"><label style="display:block;margin:15px 0 7px;font-size:12px;color:#d8cfee">Пароль</label><input name="password" type="password" autocomplete="current-password" required minlength="10" maxlength="256" placeholder="Пароль аккаунта" style="width:100%;box-sizing:border-box;padding:14px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px;outline:none"><button id="vortex-login-submit" type="submit" style="width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:linear-gradient(110deg,#8054c8,#a16be3);color:white;font-size:14px;font-weight:800">ВОЙТИ</button></form><form id="vortex-register-form" hidden><label style="display:block;margin:0 0 7px;font-size:12px;color:#d8cfee">Код приглашения</label><input name="invite_code" required minlength="10" maxlength="64" placeholder="VX-..." style="width:100%;box-sizing:border-box;padding:12px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px"><label style="display:block;margin:12px 0 7px;font-size:12px;color:#d8cfee">Новый логин</label><input name="username" autocomplete="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.-]{3,24}" placeholder="3–24 символа: латиница, цифры, . _ -" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px"><label style="display:block;margin:12px 0 7px;font-size:12px;color:#d8cfee">Пароль (от 10 символов)</label><input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="256" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px"><label style="display:block;margin:12px 0 7px;font-size:12px;color:#d8cfee">Ник Block Strike</label><input name="nickname" required minlength="2" maxlength="12" placeholder="Твой игровой ник" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px"><label style="display:block;margin:12px 0 7px;font-size:12px;color:#d8cfee">Block Strike ID</label><input name="bs_id" inputmode="numeric" pattern="[0-9]{3,32}" required minlength="3" maxlength="32" placeholder="Твой игровой ID" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid rgba(183,154,230,.25);border-radius:12px;background:#171423;color:#fff;font-size:14px"><button id="vortex-register-submit" type="submit" style="width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:linear-gradient(110deg,#8054c8,#a16be3);color:white;font-size:14px;font-weight:800">СОЗДАТЬ АККАУНТ</button></form><div id="vortex-auth-error" role="alert" style="min-height:18px;margin:10px 0;color:#ff9da8;font-size:12px"></div><button id="vortex-auth-toggle" type="button" style="width:100%;padding:11px;border:1px solid rgba(183,154,230,.2);border-radius:11px;background:rgba(255,255,255,.035);color:#d9c9f4;font-size:12px;font-weight:700">ЕСТЬ ПРИГЛАШЕНИЕ? СОЗДАТЬ АККАУНТ</button><p style="margin:14px 0 0;color:#928aa5;font-size:11px;line-height:1.5">Новый аккаунт создаётся по одноразовому приглашению. Игровой ник и Block Strike ID должны быть уникальными.</p></div>';
    document.body.appendChild(root);
    var loginForm = root.querySelector("#vortex-login-form");
    var registerForm = root.querySelector("#vortex-register-form");
    var error = root.querySelector("#vortex-auth-error");
    var toggle = root.querySelector("#vortex-auth-toggle");
    var title = root.querySelector("#vortex-auth-title");
    var description = root.querySelector("#vortex-auth-description");
    if (errorText) error.textContent = errorText;

    toggle.addEventListener("click", function () {
      var registering = registerForm.hidden;
      loginForm.hidden = registering;
      registerForm.hidden = !registering;
      title.textContent = registering ? "Вход в аккаунт" : "Регистрация";
      description.textContent = registering
        ? "Войди по логину и паролю. Старые профили могут использовать код аккаунта из защиты аккаунта."
        : "Создай новый игровой профиль по приглашению администратора.";
      toggle.textContent = registering ? "ЕСТЬ ПРИГЛАШЕНИЕ? СОЗДАТЬ АККАУНТ" : "УЖЕ ЕСТЬ АККАУНТ? ВОЙТИ";
      error.textContent = "";
    });

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      error.textContent = "";
      var button = root.querySelector("#vortex-login-submit");
      button.disabled = true;
      button.textContent = "ПРОВЕРКА…";
      var data = new FormData(loginForm);
      try {
        var response = await nativeFetch(API + "/api/v1/auth/login", {
          method: "POST", credentials: "include", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            login: String(data.get("login") || "").trim(),
            password: String(data.get("password") || "")
          })
        });
        var result = await response.json().catch(function () { return {}; });
        if (!response.ok) {
          if (response.status === 429) throw new Error("Слишком много попыток. Попробуй позже.");
          throw new Error("Неверный логин или пароль.");
        }
        await finishAuthentication(result);
      } catch (err) {
        error.textContent = err && err.message ? err.message : "Не удалось войти. Проверь соединение.";
        button.disabled = false;
        button.textContent = "ВОЙТИ";
      }
    });

    registerForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      error.textContent = "";
      var button = root.querySelector("#vortex-register-submit");
      button.disabled = true;
      button.textContent = "СОЗДАНИЕ…";
      var data = new FormData(registerForm);
      try {
        var response = await nativeFetch(API + "/api/v1/auth/register", {
          method: "POST", credentials: "include", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invite_code: String(data.get("invite_code") || "").trim(),
            username: String(data.get("username") || "").trim(),
            password: String(data.get("password") || ""),
            nickname: String(data.get("nickname") || "").trim(),
            bs_id: String(data.get("bs_id") || "").trim()
          })
        });
        var result = await response.json().catch(function () { return {}; });
        if (!response.ok) {
          var messages = {
            INVALID_OR_EXPIRED_INVITE: "Приглашение неверное или уже использовано.",
            PLAYER_NICKNAME_OR_ID_TAKEN: "Этот ник или Block Strike ID уже занят.",
            USERNAME_TAKEN: "Такой логин уже занят."
          };
          throw new Error(messages[result.detail] || "Не удалось создать аккаунт. Проверь данные.");
        }
        await finishAuthentication(result);
      } catch (err) {
        error.textContent = err && err.message ? err.message : "Не удалось зарегистрироваться.";
        button.disabled = false;
        button.textContent = "СОЗДАТЬ АККАУНТ";
      }
    });
  }

  window.fetch = function (input, init) {
    var requestUrl;
    try { requestUrl = new URL(typeof input === "string" ? input : input.url, window.location.href); }
    catch (_) { return nativeFetch(input, init); }
    if (requestUrl.origin !== API_ORIGIN) return nativeFetch(input, init);
    return authReady.then(function () {
      var sourceHeaders = init && init.headers
        ? init.headers
        : (typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
      var headers = new Headers(sourceHeaders || undefined);
      var token = readSessionToken();
      if (token && !headers.has("Authorization")) {
        headers.set("Authorization", "Bearer " + token);
      }
      var options = Object.assign({}, init || {}, {
        credentials: "include",
        headers: headers
      });
      return nativeFetch(input, options);
    });
  };

  installTelegramCompatibility(readCachedUser());
  window.VORTEX_STANDALONE_LOGOUT = async function () {
    try {
      var token = readSessionToken();
      var headers = token ? { "Authorization": "Bearer " + token } : {};
      await nativeFetch(API + "/api/v1/auth/logout", {
        method: "POST",
        credentials: "include",
        headers: headers
      });
    } finally {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(sessionTokenKey);
      window.location.reload();
    }
  };

  (async function verifySession() {
    try {
      var token = readSessionToken();
      var response = await nativeFetch(API + "/api/v1/auth/session", {
        credentials: "include",
        cache: "no-store",
        headers: token ? { "Authorization": "Bearer " + token } : {}
      });
      if (!response.ok) throw new Error("SESSION_REQUIRED");
      var result = await response.json();
      localStorage.setItem(storageKey, JSON.stringify(result.user));
      installTelegramCompatibility(result.user);
      releaseRequests();
    } catch (_) {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(sessionTokenKey);
      installTelegramCompatibility(null);
      showLogin();
    }
  })();
})();
