/* VORTEX clan wars — main-site clan match panel. */
(() => {
  "use strict";
  const API = () => String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);
  const labels = {
    challenged: "ОЖИДАЕТ СОПЕРНИКА",
    scheduled: "МАТЧ СОЗДАН",
    awaiting_confirmation: "ЖДЁМ ПОДТВЕРЖДЕНИЕ",
    disputed: "СПОРНЫЙ РЕЗУЛЬТАТ",
    completed: "ЗАВЕРШЁН",
    declined: "ОТКЛОНЁН",
    cancelled: "ОТМЕНЁН"
  };
  let panel, socialPage, titleNode, loading = false, lastLoad = 0, state = null, pendingOpponentId = 0, pendingMode = "";

  function headers(json) {
    const result = {"X-Telegram-Init-Data": window.Telegram?.WebApp?.initData || ""};
    if (json) result["Content-Type"] = "application/json";
    return result;
  }
  async function api(path, options = {}) {
    if (!API()) throw new Error("Не настроено подключение к VORTEX API.");
    const response = await fetch(API() + path, {
      ...options, credentials: "include", cache: "no-store",
      headers: {...headers(Boolean(options.body)), ...(options.headers || {})}
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) {
      const detail = data.detail || data.message || ("Ошибка сервера " + response.status);
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  }
  function scoreForm(match) {
    const disabled = !match.can_confirm || (match.my_result_submitted && match.status !== "disputed");
    return '<div class="vcw-score-form" data-war-result="' + match.id + '">' +
      '<label>СЧЁТ ВАШЕГО КЛАНА<input inputmode="numeric" type="number" min="0" max="20" data-score-for value=""></label>' +
      '<label>СЧЁТ СОПЕРНИКА<input inputmode="numeric" type="number" min="0" max="20" data-score-against value=""></label>' +
      '<button type="button" data-action="result" data-id="' + match.id + '"' + (disabled ? " disabled" : "") + '>ПОДТВЕРДИТЬ СЧЁТ</button>' +
      '<small>' + (match.my_result_submitted && match.status !== "disputed"
        ? "Ваш результат отправлен. Ожидаем подтверждение второго клана."
        : "Оба клана должны указать одинаковый итоговый счёт.") + '</small></div>';
  }
  function renderMatch(match, mine) {
    const mineIsFirst = Number(match.my_side) === 1;
    const ownName = mineIsFirst ? match.clan1_name : match.clan2_name;
    const otherName = mineIsFirst ? match.clan2_name : match.clan1_name;
    const ownTag = mineIsFirst ? match.clan1_tag : match.clan2_tag;
    const otherTag = mineIsFirst ? match.clan2_tag : match.clan1_tag;
    let actions = "";
    if (match.status === "challenged") {
      if (Number(match.clan2_id) === Number(mine.id) && mine.can_manage) {
        actions = '<div class="vcw-actions"><button type="button" data-action="accept" data-id="' + match.id + '">ПРИНЯТЬ ВЫЗОВ</button><button class="secondary" type="button" data-action="decline" data-id="' + match.id + '">ОТКЛОНИТЬ</button></div>';
      } else if (Number(match.clan1_id) === Number(mine.id) && mine.can_manage) {
        actions = '<div class="vcw-actions"><button class="secondary" type="button" data-action="cancel" data-id="' + match.id + '">ОТМЕНИТЬ ВЫЗОВ</button></div>';
      }
    } else if (["scheduled", "awaiting_confirmation", "disputed"].includes(match.status)) {
      actions = scoreForm(match);
    }
    const score = match.status === "completed" ? '<strong class="vcw-score">' + match.score1 + ' : ' + match.score2 + '</strong>' : "";
    const winner = match.status === "completed"
      ? '<small class="vcw-winner">ПОБЕДИТЕЛЬ: ' + esc(Number(match.winner_clan_id) === Number(mine.id) ? "ВАШ КЛАН" : "СОПЕРНИК") + '</small>'
      : "";
    const dispute = match.status === "disputed"
      ? '<small class="vcw-dispute">Счёт не совпал. Повторно отправьте правильный результат — статистика пока не изменена.</small>'
      : "";
    return '<article class="vcw-match" data-status="' + esc(match.status) + '">' +
      '<div class="vcw-match-head"><span>' + esc(match.match_code) + ' · ' + esc(match.mode.toUpperCase()) + '</span><b>' + esc(labels[match.status] || match.status) + '</b></div>' +
      '<div class="vcw-versus"><div><small>ВАШ КЛАН</small><strong>[' + esc(ownTag) + '] ' + esc(ownName) + '</strong></div><span>VS</span><div><small>СОПЕРНИК</small><strong>[' + esc(otherTag) + '] ' + esc(otherName) + '</strong></div></div>' +
      score + winner + dispute + actions +
      '<div class="vcw-confirm-state"><span>' + (match.my_result_submitted ? "ВАШ РЕЗУЛЬТАТ ОТПРАВЛЕН" : "ВАШ РЕЗУЛЬТАТ НЕ ОТПРАВЛЕН") + '</span><span>' + (match.opponent_result_submitted ? "СОПЕРНИК ОТПРАВИЛ" : "ОЖИДАЕМ СОПЕРНИКА") + '</span></div>' +
      '</article>';
  }
  function render(data) {
    state = data;
    const mine = data.mine;
    if (!mine) {
      panel.innerHTML = '<div class="vcw-head"><div><small>VORTEX CLAN SYSTEM</small><h3>КЛАНОВЫЕ МАТЧИ</h3></div><span class="vcw-mark">CW</span></div><p class="vcw-empty">Чтобы создавать матчи VORTEX и вести историю КВ, сначала вступи в клан или создай свой.</p>';
      return;
    }
    const options = (data.clans || []).map(clan =>
      '<option value="' + clan.id + '">[' + esc(clan.tag) + '] ' + esc(clan.name) + ' · ' + clan.wins + 'W / ' + clan.losses + 'L</option>'
    ).join("");
    const create = mine.can_manage
      ? '<div class="vcw-create"><div class="vcw-create-guide"><b>ПОСЛЕ ДОГОВОРЁННОСТИ</b><span>Выбери соперника и согласованный режим. VORTEX отправит официальный вызов главе или офицерам второго клана.</span></div><label>КЛАН-СОПЕРНИК<select id="vcw-opponent"><option value="">ВЫБЕРИ КЛАН</option>' + options + '</select></label><label>РЕЖИМ МАТЧА<select id="vcw-mode"><option value="4v4">БОМБА 4×4</option><option value="5v5">БОМБА 5×5</option><option value="melee2v2">РЕЗНЯ 2×2</option><option value="1v1">КОМПАКТ 1×1</option></select></label><button type="button" data-action="create" ' + (options ? "" : "disabled") + '>ОТПРАВИТЬ ОФИЦИАЛЬНЫЙ ВЫЗОВ</button></div>'
      : '<p class="vcw-note">Создавать вызовы и подтверждать результаты могут глава или офицер клана.</p>';
    const matches = (data.matches || []).length
      ? data.matches.map(match => renderMatch(match, mine)).join("")
      : '<p class="vcw-empty">Клановых матчей пока нет. Создай первый вызов сопернику.</p>';
    panel.innerHTML =
      '<div class="vcw-head"><div><small>VORTEX CLAN SYSTEM</small><h3>КЛАНОВЫЕ МАТЧИ</h3><p>История КВ и результаты двух кланов</p></div><span class="vcw-mark">CW</span></div>' +
      '<div class="vcw-stats"><div><b>' + mine.wins + '</b><small>ПОБЕДЫ</small></div><div><b>' + mine.losses + '</b><small>ПОРАЖЕНИЯ</small></div><div><b>' + mine.games + '</b><small>МАТЧИ</small></div></div>' +
      create +
      '<div class="vcw-history-head"><strong>ИСТОРИЯ И ВЫЗОВЫ</strong><button type="button" data-action="refresh">ОБНОВИТЬ</button></div>' +
      '<div class="vcw-match-list">' + matches + '</div>';
    if (pendingOpponentId) {
      const opponentSelect = $("#vcw-opponent", panel);
      if (opponentSelect && Array.from(opponentSelect.options).some(option => Number(option.value) === pendingOpponentId)) {
        opponentSelect.value = String(pendingOpponentId);
        const modeSelect = $("#vcw-mode", panel);
        if (modeSelect && pendingMode && Array.from(modeSelect.options).some(option => option.value === pendingMode)) modeSelect.value = pendingMode;
        opponentSelect.scrollIntoView({behavior:"smooth",block:"center"});
        opponentSelect.focus({preventScroll:true});
        pendingOpponentId = 0; pendingMode = "";
      }
    }
  }
  async function load(force = false) {
    if (loading || !panel) return;
    if (!force && Date.now() - lastLoad < 12000) return;
    loading = true; lastLoad = Date.now();
    try { render(await api("/api/v1/clan-wars")); }
    catch (error) {
      panel.innerHTML = '<div class="vcw-head"><div><small>VORTEX CLAN SYSTEM</small><h3>КЛАНОВЫЕ МАТЧИ</h3></div></div><p class="vcw-error">' + esc(error.message || "Не удалось загрузить клановые матчи.") + '</p><button type="button" data-action="refresh">ПОВТОРИТЬ</button>';
    } finally { loading = false; }
  }
  async function act(action, id) {
    if (action === "refresh") return load(true);
    let path = "/api/v1/clan-wars";
    let options = {method: "POST"};
    if (action === "create") {
      const opponent = Number($("#vcw-opponent", panel)?.value);
      const mode = $("#vcw-mode", panel)?.value || "4v4";
      if (!opponent) throw new Error("Выбери клан-соперник.");
      options.body = JSON.stringify({opponent_clan_id: opponent, mode});
    } else if (action === "result") {
      const form = panel.querySelector('[data-war-result="' + id + '"]');
      const rawFor = $("[data-score-for]", form)?.value ?? "";
      const rawAgainst = $("[data-score-against]", form)?.value ?? "";
      const scoreFor = Number(rawFor);
      const scoreAgainst = Number(rawAgainst);
      if (rawFor === "" || rawAgainst === "" || !Number.isInteger(scoreFor) || !Number.isInteger(scoreAgainst) || scoreFor < 0 || scoreFor > 20 || scoreAgainst < 0 || scoreAgainst > 20 || scoreFor === scoreAgainst) {
        throw new Error("Введи корректный счёт от 0 до 20 без ничьей.");
      }
      options.body = JSON.stringify({score_for: scoreFor, score_against: scoreAgainst});
      path += "/" + id + "/result";
    } else {
      path += "/" + id + "/" + action;
    }
    const result = await api(path, options);
    await load(true);
    if (result.status === "disputed") throw new Error("Счёт не совпал. Матч отмечен как спорный, статистика кланов не изменена.");
    if (result.message) showMessage(result.message);
    else if (action === "create") showMessage("Вызов создан: " + result.match_code);
    else showMessage("Изменения сохранены.");
  }
  let messageTimer;
  function showMessage(message) {
    let note = $("#vcw-message", panel);
    if (!note) { note = document.createElement("div"); note.id = "vcw-message"; note.className = "vcw-message"; panel.prepend(note); }
    note.textContent = message;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => note?.remove(), 5000);
  }
  function init() {
    socialPage = $("#players-subpage");
    const clansCard = $("#players-clans-card");
    titleNode = $("#players-page-title");
    if (!socialPage || !clansCard || $("#vortex-clan-wars")) return;
    panel = document.createElement("section");
    panel.id = "vortex-clan-wars";
    panel.className = "vortex-clan-wars";
    panel.hidden = true;
    clansCard.insertAdjacentElement("afterend", panel);
    panel.addEventListener("click", async event => {
      const button = event.target.closest("[data-action]");
      if (!button || button.disabled) return;
      button.disabled = true;
      try { await act(button.dataset.action, Number(button.dataset.id)); }
      catch (error) { showMessage(error.message || "Не удалось выполнить действие."); }
      finally { button.disabled = false; }
    });
    const sync = () => {
      if (document.body.classList.contains("vcc-clan-active")) return;
      const currentTitle = (titleNode?.textContent || "").toLocaleUpperCase("ru");
      const isClans = currentTitle.includes("КЛАН") || currentTitle.includes("CLAN");
      panel.hidden = !isClans;
      if (isClans && !socialPage.hidden) load();
    };
    if (titleNode) new MutationObserver(sync).observe(titleNode, {childList:true,characterData:true,subtree:true});
    new MutationObserver(sync).observe(socialPage, {attributes:true,attributeFilter:["hidden"]});
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !panel.hidden) load(true); });
    sync();
  }
  document.addEventListener("vortex:clan-panel-open", event => {
    if (event.detail?.id === "vortex-clan-wars") load(true);
  });
  document.addEventListener("vortex:clan-prepare-challenge", event => {
    pendingOpponentId = Number(event.detail?.clanId || 0);
    pendingMode = String(event.detail?.mode || "");
    load(true);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();