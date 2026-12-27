(function () {
  "use strict";
  if (window.__VORTEX_DURAK_CLUB__) return;
  window.__VORTEX_DURAK_CLUB__ = true;
  var API = String(window.FACEIT_API_BASE || "https://vortex-api-kyu4.onrender.com").replace(/\/$/, "");
  var roomCode = "";
  var timer = null;
  var busy = false;
  var root;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function api(path, options) {
    options = options || {};
    options.credentials = "include";
    options.cache = "no-store";
    options.headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    return fetch(API + path, options).then(async function (r) {
      var data = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(data.detail || "API_ERROR");
      return data;
    });
  }
  function showError(message) {
    var box = root && root.querySelector(".dc-error");
    if (box) box.textContent = message || "";
  }
  function close() {
    if (timer) clearInterval(timer);
    timer = null;
    if (root) root.remove();
    root = null;
    roomCode = "";
  }
  function open() {
    if (root) return;
    root = el("section", "vortex-durak-overlay");
    root.innerHTML = '<div class="dc-shell"><header class="dc-head"><div><div class="dc-eyebrow">VORTEX ARCADE</div><h2>ДУРАК <span>CLUB</span></h2><p>Карточная игра внутри VORTEX FACEIT</p></div><button class="dc-close" aria-label="Закрыть">×</button></header><div class="dc-error" role="alert"></div><main class="dc-content"><section class="dc-lobby"><div class="dc-section-title">ИГРОВОЙ СТОЛ</div><div class="dc-actions"><button class="dc-primary dc-create">＋ Создать комнату</button><button class="dc-secondary dc-refresh">Обновить</button></div><div class="dc-join"><input class="dc-code" maxlength="8" placeholder="Код комнаты"><button class="dc-secondary dc-join-btn">Войти</button></div><div class="dc-room-list"></div><div class="dc-profile"></div></section><section class="dc-game" hidden></section></main></div>';
    document.body.appendChild(root);
    root.querySelector(".dc-close").addEventListener("click", close);
    root.querySelector(".dc-create").addEventListener("click", createRoom);
    root.querySelector(".dc-refresh").addEventListener("click", refreshRooms);
    root.querySelector(".dc-join-btn").addEventListener("click", function () {
      var code = root.querySelector(".dc-code").value.trim().toUpperCase();
      if (code) joinRoom(code);
    });
    refreshRooms();
    api("/api/v1/durak/me").then(function (data) {
      root.querySelector(".dc-profile").textContent = data.player.nickname + " · Побед: " + data.stats.wins + " · Игр: " + data.stats.games;
    }).catch(function (e) { showError("Профиль VORTEX: " + e.message); });
  }
  async function createRoom() {
    try {
      var result = await api("/api/v1/durak/rooms", { method: "POST", body: JSON.stringify({ seats: 4, title: "VORTEX CLUB" }) });
      await joinRoom(result.code);
    } catch (e) { showError(e.message); }
  }
  async function joinRoom(code) {
    try {
      await api("/api/v1/durak/rooms/join", { method: "POST", body: JSON.stringify({ code: code }) });
      roomCode = code;
      renderGame();
      await refreshGame();
      if (timer) clearInterval(timer);
      timer = setInterval(refreshGame, 1800);
    } catch (e) { showError(e.message); }
  }
  async function refreshRooms() {
    try {
      var data = await api("/api/v1/durak/rooms");
      var list = root.querySelector(".dc-room-list");
      list.replaceChildren();
      if (!data.rooms.length) {
        list.appendChild(el("p", "dc-empty", "Пока нет открытых столов. Создай комнату и пригласи друзей."));
        return;
      }
      data.rooms.forEach(function (room) {
        var row = el("div", "dc-room-row");
        var info = el("div", "dc-room-info");
        info.appendChild(el("b", "", "СТОЛ " + room.code));
        info.appendChild(el("span", "", room.owner + " · " + room.players + "/4"));
        var button = el("button", "dc-secondary", "Войти");
        button.addEventListener("click", function () { joinRoom(room.code); });
        row.append(info, button);
        list.appendChild(row);
      });
    } catch (e) { showError(e.message); }
  }
  function renderGame() {
    root.querySelector(".dc-lobby").hidden = true;
    var game = root.querySelector(".dc-game");
    game.hidden = false;
    game.replaceChildren();
  }
  async function refreshGame() {
    if (!roomCode || busy || !root) return;
    try {
      var data = await api("/api/v1/durak/rooms/" + encodeURIComponent(roomCode));
      drawState(data);
    } catch (e) { showError(e.message); }
  }
  function drawState(data) {
    var game = root.querySelector(".dc-game");
    game.replaceChildren();
    var state = data.state;
    var top = el("div", "dc-game-top");
    top.appendChild(el("div", "dc-section-title", "СТОЛ " + roomCode));
    var copy = el("button", "dc-secondary", "Копировать код");
    copy.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(roomCode).then(function () { showError("Код комнаты скопирован"); });
    });
    top.appendChild(copy);
    game.appendChild(top);
    var players = el("div", "dc-players");
    state.players.forEach(function (p) {
      var item = el("div", "dc-player" + (p.id === state.turn_id ? " active" : ""));
      item.appendChild(el("b", "", p.nickname));
      item.appendChild(el("span", "", p.cards_count + " карт" + (p.id === state.turn_id ? " · ход" : "")));
      players.appendChild(item);
    });
    game.appendChild(players);
    if (state.phase === "waiting") {
      game.appendChild(el("div", "dc-table", "Ожидаем игроков. Код комнаты можно отправить друзьям VORTEX."));
      if (data.owner_id && state.players.length >= 2) {
        var start = el("button", "dc-primary", "Начать игру");
        start.addEventListener("click", async function () {
          try { busy = true; await api("/api/v1/durak/rooms/" + roomCode + "/start", { method: "POST", body: "{}" }); await refreshGame(); }
          catch (e) { showError(e.message); } finally { busy = false; }
        });
        game.appendChild(start);
      }
      return;
    }
    var table = el("div", "dc-table");
    table.appendChild(el("div", "dc-trump", "КОЗЫРЬ " + state.trump + " · В КОЛОДЕ " + state.deck_count));
    var cards = el("div", "dc-table-cards");
    state.table.forEach(function (item) {
      cards.appendChild(el("div", "dc-card-mini", item.card.rank + item.card.suit + (item.covered ? " / " + item.cover.rank + item.cover.suit : "")));
    });
    table.appendChild(cards);
    table.appendChild(el("div", "dc-last-action", state.last_action || ""));
    game.appendChild(table);
    var hand = el("div", "dc-hand");
    hand.appendChild(el("div", "dc-section-title", "ТВОИ КАРТЫ"));
    var selected = null;
    var cardButtons = [];
    state.hand.forEach(function (card) {
      var button = el("button", "dc-card" + ("♥♦".includes(card.suit) ? " red" : ""), card.rank + card.suit);
      button.addEventListener("click", function () {
        selected = card;
        cardButtons.forEach(function (b) { b.classList.remove("selected"); });
        button.classList.add("selected");
      });
      cardButtons.push(button);
      hand.appendChild(button);
    });
    game.appendChild(hand);
    var controls = el("div", "dc-controls");
    function action(name, label) {
      var button = el("button", "dc-primary", label);
      button.addEventListener("click", async function () {
        try {
          busy = true;
          await api("/api/v1/durak/rooms/" + roomCode + "/action", {
            method: "POST", body: JSON.stringify({ action: name, card: selected })
          });
          selected = null;
          await refreshGame();
        } catch (e) { showError(e.message); } finally { busy = false; }
      });
      controls.appendChild(button);
    }
    action("attack", "Подкинуть");
    action("defend", "Отбиться");
    action("take", "Взять");
    action("pass", "Бито · дальше");
    game.appendChild(controls);
    var back = el("button", "dc-secondary dc-back", "← К комнатам");
    back.addEventListener("click", function () {
      if (timer) clearInterval(timer);
      timer = null;
      roomCode = "";
      game.hidden = true;
      root.querySelector(".dc-lobby").hidden = false;
      showError("");
      refreshRooms();
    });
    game.appendChild(back);
    if (state.phase === "finished") game.appendChild(el("div", "dc-winner", "Партия завершена"));
  }

  function installButton() {
    var nav = document.querySelector("body > nav");
    var panel = nav && nav.querySelector("#vortex-more-panel");
    if (!panel) return false;
    if (document.getElementById("vortex-durak-navitem")) return true;
    var button = el("button", "navitem", "");
    button.id = "vortex-durak-navitem";
    button.type = "button";
    button.setAttribute("aria-label", "ДУРАК — CLUB");
    button.title = "ДУРАК — CLUB";
    button.appendChild(el("i", "", "♠"));
    button.appendChild(el("span", "nav-label", "Дурак Club"));
    button.addEventListener("click", open);
    panel.appendChild(button);
    var floating = document.getElementById("vortex-durak-launch");
    if (floating) floating.remove();
    return true;
  }
  function mountNavigation() {
    if (installButton()) return;
    var observer = new MutationObserver(function () {
      if (installButton()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 15000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountNavigation);
  else mountNavigation();
})();