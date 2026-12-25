/* Isolated VORTEX test match with an auto-ready bot. Never touches ranked matchmaking. */
(function () {
  "use strict";
  if (window.__VORTEX_TEST_BOT__) return;
  window.__VORTEX_TEST_BOT__ = true;

  const $ = (s, r) => (r || document).querySelector(s);
  const base = () => String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const headers = (json) => {
    const h = { "X-Telegram-Init-Data": window.Telegram?.WebApp?.initData || "" };
    if (json) h["Content-Type"] = "application/json";
    return h;
  };
  let panel = null, selection = null, timer = null, busy = false, pollBusy = false, roomValue = "";

  const style = document.createElement("style");
  style.textContent = `
    #vortex-test-bot-launch{display:block;width:100%;min-height:43px;margin:10px 0 0;padding:11px;border:1px solid rgba(174,143,232,.35);border-radius:12px;background:rgba(119,82,174,.12);color:#d9c7ff;font:800 11px Inter,system-ui,sans-serif;letter-spacing:.08em}
    #vortex-test-bot-panel[hidden]{display:none!important}
    #vortex-test-bot-panel{margin:12px 0 20px;padding:15px;border:1px solid rgba(174,143,232,.3);border-radius:17px;background:linear-gradient(145deg,rgba(38,31,57,.97),rgba(21,19,34,.98));color:#f1eff9;box-shadow:0 14px 34px rgba(0,0,0,.22)}
    .vxt-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
    .vxt-head small,.vxt-kicker{display:block;color:#a995cc;font-size:9px;font-weight:900;letter-spacing:.14em}
    .vxt-head strong{display:block;margin-top:4px;font-size:17px}
    .vxt-status{padding:7px 9px;border:1px solid rgba(177,145,235,.25);border-radius:9px;color:#d8c6ff;font-size:9px;font-weight:900;white-space:nowrap}
    .vxt-copy{margin:0 0 12px;color:#b7aec9;font-size:11px;line-height:1.5}
    .vxt-roster{display:grid;gap:7px;margin:12px 0}
    .vxt-player{display:flex;align-items:center;gap:9px;padding:9px 10px;border:1px solid rgba(255,255,255,.07);border-radius:10px;background:rgba(255,255,255,.035)}
    .vxt-avatar{display:grid;place-items:center;width:29px;height:29px;border-radius:9px;background:rgba(147,111,207,.2);color:#e2d4ff;font-weight:900}
    .vxt-player b{font-size:11px}.vxt-player small{display:block;margin-top:2px;color:#a99fbb;font-size:9px}
    .vxt-ready{margin-left:auto;color:#b8a0ed;font-size:9px;font-weight:900}
    .vxt-actions{display:grid;gap:8px;margin-top:13px}
    .vxt-action{width:100%;min-height:42px;padding:10px;border:1px solid rgba(176,143,235,.3);border-radius:10px;background:linear-gradient(110deg,#7751b4,#65459b);color:white;font:900 10px Inter,system-ui,sans-serif;letter-spacing:.08em}
    .vxt-action.secondary{background:rgba(255,255,255,.045);color:#d7c9ed}
    .vxt-action:disabled{opacity:.48}
    .vxt-maps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .vxt-map{min-height:40px;border:1px solid rgba(177,145,235,.25);border-radius:9px;background:rgba(132,96,190,.12);color:#e5d8fa;font-size:10px;font-weight:850}
    .vxt-room{display:flex;gap:8px;margin-top:10px}
    .vxt-room input{min-width:0;flex:1;padding:10px;border:1px solid rgba(177,145,235,.28);border-radius:9px;background:rgba(0,0,0,.2);color:#fff;font-size:14px}
    .vxt-error{margin-top:10px;color:#ff9fa8;font-size:10px}
    .vxt-foot{margin-top:12px;color:#817894;font-size:9px;line-height:1.45}
    .vxt-teams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:13px 0}
    .vxt-team{min-width:0;overflow:hidden;border:1px solid rgba(255,255,255,.09);border-radius:13px;background:linear-gradient(155deg,rgba(255,255,255,.045),rgba(0,0,0,.12))}
    .vxt-team-head{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:7px;padding:10px;border-bottom:1px solid rgba(255,255,255,.07)}
    .vxt-team-head b{font-size:13px;font-weight:950;letter-spacing:.08em}
    .vxt-team-head small{min-width:0;color:#a99fbb;font-size:7px;font-weight:900;letter-spacing:.08em}
    .vxt-team-head span{color:#cfc5df;font:800 9px ui-monospace,monospace}
    .vxt-team-ct{border-color:rgba(91,163,255,.3)}
    .vxt-team-ct .vxt-team-head{background:linear-gradient(100deg,rgba(52,128,211,.2),rgba(31,54,89,.08))}
    .vxt-team-ct .vxt-team-head b{color:#8fc5ff}
    .vxt-team-t{border-color:rgba(255,105,119,.3)}
    .vxt-team-t .vxt-team-head{background:linear-gradient(100deg,rgba(190,63,82,.2),rgba(89,31,43,.08))}
    .vxt-team-t .vxt-team-head b{color:#ff9ba6}
    .vxt-team-roster{display:grid;gap:6px;padding:7px}
    .vxt-player-copy{display:grid;min-width:0;gap:2px}
    .vxt-player-copy b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .vxt-player-copy small{color:#9187a3;font-size:8px}
    @media(max-width:520px){.vxt-teams{grid-template-columns:1fr;gap:8px}.vxt-team-head{padding:9px}.vxt-team-roster{gap:5px}}
  `;
  document.head.appendChild(style);

  async function api(path, method, body) {
    const response = await fetch(base() + path, {
      method: method || "GET",
      credentials: "include",
      headers: headers(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store"
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(data.detail || data.message || ("HTTP " + response.status));
    return data;
  }

  function mount() {
    const view = $("#view-lobby");
    if (!view) return;
    selection = $(".vortex-mode-main", view);
    const search = $("#vmc-search-button", view);
    if (!selection || !search) return;
    if (!$("#vortex-test-bot-toggle", selection)) {
      const label = document.createElement("label");
      label.id = "vortex-test-bot-toggle";
      label.style.cssText = "display:flex;align-items:center;gap:9px;margin:8px 0 10px;padding:9px 11px;border:1px solid rgba(174,143,232,.22);border-radius:10px;background:rgba(119,82,174,.07);color:#c9b8e8;font:800 10px Inter,system-ui,sans-serif;letter-spacing:.06em";
      label.innerHTML = '<input type="checkbox" style="accent-color:#9870d6;width:16px;height:16px" ' + (window.vortexTestBotsEnabled ? 'checked' : '') + '> ТЕСТОВЫЕ БОТЫ <span style="margin-left:auto;color:#9586ae;font-size:9px;font-weight:600;letter-spacing:0">ИЗОЛИРОВАННЫЙ РЕЖИМ</span>';
      if (search && search.parentNode === selection) selection.insertBefore(label, search);
      else selection.appendChild(label);
      label.querySelector("input").addEventListener("change", () => {
        window.vortexTestBotsEnabled = label.querySelector("input").checked;
        label.style.borderColor = label.querySelector("input").checked ? "rgba(174,143,232,.55)" : "rgba(174,143,232,.22)";
      });
    }
    if (!selection.dataset.vortexTestBotBound) {
      selection.dataset.vortexTestBotBound = "1";
      selection.addEventListener("click", event => {
        if (!event.target.closest("#vmc-search-button")) return;
        const toggle = $("#vortex-test-bot-toggle input", selection);
        if (!toggle?.checked && !window.vortexTestBotsEnabled) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const active = $(".vmc-mode-card.active", selection);
        const mode = active?.dataset?.vortexMode || $("#vmc-search-button", selection)?.dataset?.mode || "1v1";
        startTest(mode);
      }, true);
    }
    panel = $("#vortex-test-bot-panel", view);
    if (!panel) {
      panel = document.createElement("section");
      panel.id = "vortex-test-bot-panel";
      panel.hidden = true;
      view.appendChild(panel);
      panel.addEventListener("click", onAction);
      panel.addEventListener("input", event => {
        if (event.target.matches("[data-vxt-room]")) roomValue = event.target.value;
      });
    }
  }

  function showPanel() {
    if (!panel) mount();
    if (!panel) return;
    if (selection) selection.hidden = true;
    const partyPanel = $("#vortex-party-panel", $("#view-lobby"));
    if (partyPanel) partyPanel.hidden = true;
    panel.hidden = false;
    if (timer) clearInterval(timer);
    timer = null;
  }

  function openSetup() { return; }

  async function startTest(mode) {
    if (busy) return;
    busy = true;
    try {
      mount();
      showPanel();
      panel.innerHTML = '<div class="vxt-head"><div><small>VORTEX / TEST ENVIRONMENT</small><strong>СОЗДАЁМ СОСТАВЫ</strong></div></div><p class="vxt-copy">Подключаем тестовых игроков и проверяем готовность.</p>';
      await api("/api/v1/match-lobby/test", "POST", {mode: mode || "1v1"});
      timer = setInterval(poll, 1300);
      await poll();
    } catch (error) {
      renderError(error.message || "Не удалось запустить тест.");
    } finally { busy = false; }
  }

  function renderError(message) {
    if (!panel) return;
    const error = document.createElement("div");
    error.className = "vxt-error";
    error.textContent = message;
    panel.appendChild(error);
  }

  function render(state) {
    if (!panel || panel.hidden) return;
    if (!state || state.status === "IDLE") {
      panel.innerHTML = '<div class="vxt-head"><div><small>VORTEX / TEST ENVIRONMENT</small><strong>ТЕСТОВОГО МАТЧА НЕТ</strong></div></div><div class="vxt-actions"><button class="vxt-action" data-vxt="new">СОЗДАТЬ ТЕСТ С БОТОМ</button><button class="vxt-action secondary" data-vxt="back">НАЗАД К РЕЖИМАМ</button></div>';
      return;
    }
    const labels = {
      SEARCHING:"ПОИСК", MATCH_FOUND:"МАТЧ НАЙДЕН", WAITING_PLAYERS:"ПОДТВЕРЖДЕНИЕ",
      MAP_BAN:"ВЫБОР КАРТЫ", MAP_DECIDED:"КАРТА ВЫБРАНА", IN_GAME:"МАТЧ ИДЁТ",
      CANCELLED:"ОТМЕНЁН", TIMEOUT:"ВРЕМЯ ИСТЕКЛО"
    };
    const descriptions = {
      SEARCHING:"Сервер ищет тестового соперника.",
      MATCH_FOUND:"Соперник найден. Подготавливаем подтверждение.",
      WAITING_PLAYERS:"Нажми «ГОТОВ». VX BOT подтвердит участие автоматически примерно через 3 секунды.",
      MAP_BAN:"Капитаны по очереди исключают карты. Бот выполнит свой ход автоматически.",
      MAP_DECIDED:"Карта определена. Можно запустить тестовую игру.",
      IN_GAME:"Тестовый матч запущен. Можно проверить создание пароля комнаты.",
      CANCELLED:"Тест отменён.", TIMEOUT:"Время подтверждения истекло."
    };
    const roster = state.players || [];
    const teamMarkup = (team, label, subtitle, modifier) => {
      const teamPlayers = roster.filter(p => {
        const value = String(p.team || "").toUpperCase();
        return team === "CT" ? value === "CT" || value === "A" : value === "T" || value === "B";
      });
      return '<section class="vxt-team '+modifier+'"><header class="vxt-team-head"><b>'+label+'</b><small>'+subtitle+'</small><span>'+teamPlayers.length+' / '+(state.config?.teamSize || teamPlayers.length)+'</span></header><div class="vxt-team-roster">'+teamPlayers.map(p =>
        '<div class="vxt-player"><span class="vxt-avatar">'+(p.is_bot?"B":"V")+'</span><span class="vxt-player-copy"><b>'+escapeHtml(p.nickname)+'</b><small>'+(p.is_bot?"ТЕСТОВЫЙ ИГРОК":"ТВОЙ ПРОФИЛЬ")+'</small></span><span class="vxt-ready">'+escapeHtml(p.status || (p.accepted?"Готов":"Ожидание"))+'</span></div>'
      ).join("")+'</div></section>';
    };
    const teams = '<div class="vxt-teams">'+teamMarkup("CT","КТ","КОНТРТЕРРОРИСТЫ","vxt-team-ct")+teamMarkup("T","Т","ТЕРРОРИСТЫ","vxt-team-t")+'</div>';
    const actions = [];
    if (state.can_accept) actions.push('<button class="vxt-action" data-vxt="accept">ГОТОВ</button>');
    if (state.status === "MAP_BAN" && state.can_ban) {
      const remaining = (state.maps || []).filter(m => !(state.banned_maps || []).includes(m));
      actions.push('<div class="vxt-kicker">ВЫБЕРИ КАРТУ ДЛЯ ИСКЛЮЧЕНИЯ</div><div class="vxt-maps">'+remaining.map(m=>'<button class="vxt-map" data-vxt="ban" data-map="'+escapeHtml(m)+'">'+escapeHtml(m)+'</button>').join("")+'</div>');
    }
    if (state.status === "MAP_DECIDED") actions.push('<button class="vxt-action" data-vxt="start">ЗАПУСТИТЬ ТЕСТОВУЮ ИГРУ</button>');
    let room = "";
    if (state.status === "IN_GAME") {
      room = state.room?.password
        ? '<p class="vxt-copy">Пароль комнаты: <b>'+escapeHtml(state.room.password)+'</b></p>'
        : '<div class="vxt-room"><input data-vxt-room inputmode="numeric" maxlength="4" placeholder="4 цифры" value="'+escapeHtml(roomValue)+'"><button class="vxt-action" data-vxt="room">СОХРАНИТЬ</button></div>';
    }
    if (["CANCELLED","TIMEOUT","IN_GAME","MAP_DECIDED"].includes(state.status)) actions.push('<button class="vxt-action secondary" data-vxt="reset">ЗАВЕРШИТЬ ТЕСТ</button>');
    actions.push('<button class="vxt-action secondary" data-vxt="back">НАЗАД К РЕЖИМАМ</button>');
    panel.innerHTML =
      '<div class="vxt-head"><div><small>VORTEX / TEST ENVIRONMENT · '+escapeHtml(state.mode || "1v1")+'</small><strong>ТЕСТ С БОТОМ</strong></div><span class="vxt-status">'+escapeHtml(labels[state.status] || state.status)+'</span></div>'+
      '<p class="vxt-copy">'+escapeHtml(descriptions[state.status] || "Тестовый сценарий.")+'</p>'+
      teams+room+
      '<div class="vxt-actions">'+actions.join("")+'</div>'+
      '<div class="vxt-foot">Только тестовая симуляция: боты не являются аккаунтами и не попадают в обычную очередь, историю, отчёты, ELO, Battle Pass или награды.</div>';
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  async function poll() {
    if (pollBusy || !panel || panel.hidden) return;
    pollBusy = true;
    try { render(await api("/api/v1/match-lobby/current")); }
    catch (error) { renderError(error.message || "Ошибка связи с тестовым матчем."); }
    finally { pollBusy = false; }
  }

  async function onAction(event) {
    const button = event.target.closest("[data-vxt]");
    if (!button || busy) return;
    const action = button.dataset.vxt;
    busy = true;
    button.disabled = true;
    try {
      if (action === "create" || action === "new") {
        const mode = $("#vxt-mode", panel)?.value || "1v1";
        busy = false;
        await startTest(mode);
        return;
      }
      if (action === "accept") await api("/api/v1/match-lobby/accept", "POST", {});
      else if (action === "ban") await api("/api/v1/match-lobby/ban", "POST", {map_id:button.dataset.map});
      else if (action === "start") await api("/api/v1/match-lobby/start", "POST", {});
      else if (action === "room") await api("/api/v1/match-lobby/room", "POST", {password:roomValue});
      else if (action === "reset" || action === "back" ) await api("/api/v1/match-lobby/reset", "POST", {});
      if (action === "back") {
        if (timer) clearInterval(timer);
        timer = null;
        panel.hidden = true;
        if (selection) selection.hidden = false;
        const partyPanel = $("#vortex-party-panel", $("#view-lobby"));
        if (partyPanel) partyPanel.hidden = false;
        roomValue = "";
      } else {
        await poll();
      }
    } catch (error) {
      renderError(error.message || "Действие не выполнено.");
      await poll();
    } finally { busy = false; }
  }

  window.vortexStartTestMatch = startTest;
  function boot() {
    mount();
    const view = $("#view-lobby");
    if (view && !view.dataset.vortexTestBotObserver) {
      view.dataset.vortexTestBotObserver = "1";
      new MutationObserver(() => { if (!panel || !panel.hidden) return; mount(); })
        .observe(view, {childList:true,subtree:true});
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {once:true});
  else boot();
})();