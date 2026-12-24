/* VORTEX Clan Finder — clan directory and public captain contacts. */
(() => {
  "use strict";
  const API = () => String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);
  let panel, titleNode, page, searchTimer, loading = false, lastData = null, currentQuery = "", currentSort = "matches";
  const modes = [
    ["4v4","БОМБА 4×4"],["5v5","БОМБА 5×5"],["melee2v2","РЕЗНЯ 2×2"],["1v1","КОМПАКТ 1×1"]
  ];
  function authHeaders(json = false) {
    const headers = {"X-Telegram-Init-Data": window.Telegram?.WebApp?.initData || ""};
    if (json) headers["Content-Type"] = "application/json";
    return headers;
  }
  async function api(path, options = {}) {
    if (!API()) throw new Error("Не настроено подключение к VORTEX API.");
    const response = await fetch(API() + path, {
      ...options, credentials:"include", cache:"no-store",
      headers:{...authHeaders(Boolean(options.body)), ...(options.headers || {})}
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) {
      const detail = data.detail || data.message || ("Ошибка " + response.status);
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  }
  function contactMarkup(contact) {
    const role = contact.role === "ГЛАВА" ? "ГЛАВА" : "ОФИЦЕР";
    const raw = String(contact.telegram_handle || "").replace(/^@+/, "");
    const username = /^[A-Za-z0-9_]{5,32}$/.test(raw) ? raw : "";
    const link = username
      ? '<a class="vcfd-contact-link" href="https://t.me/' + encodeURIComponent(username) + '?text=' + encodeURIComponent('Здравствуйте! Я представитель клана VORTEX [' + (lastData?.mine?.tag || 'ВАШ ТЕГ') + ']. Хотим обсудить проведение кланового матча. Какой режим и время вам удобны?') + '" target="_blank" rel="noopener noreferrer">@' + esc(username) + '<span>НАПИСАТЬ В TELEGRAM ↗</span></a>'
      : '<span class="vcfd-no-contact">Telegram не указан</span>';
    return '<div class="vcfd-contact"><div class="vcfd-contact-person"><b>' + esc(contact.nickname) + '</b><small>' + role + '</small></div>' + link + '</div>';
  }
  function clanCard(clan, mine) {
    const isMine = Number(mine?.id) === Number(clan.id);
    const contacts = (clan.contacts || []).length
      ? clan.contacts.map(contactMarkup).join("")
      : '<div class="vcfd-no-contacts">Представители не указаны</div>';
    const isFull = Number(clan.members || 0) >= Number(clan.max_members || 20);
    const challenge = isMine
      ? '<button class="vcfd-own" type="button" disabled>ВАШ КЛАН</button>'
      : !mine
        ? (isFull
          ? '<span class="vcfd-need-clan">НЕТ МЕСТ</span>'
          : '<button class="vcfd-challenge" type="button" data-join-clan="' + clan.id + '">ОТПРАВИТЬ ЗАЯВКУ</button>')
        : mine?.can_manage
          ? '<button class="vcfd-challenge" type="button" data-prepare-challenge="' + clan.id + '">ПОДГОТОВИТЬ ВЫЗОВ</button>'
          : '<span class="vcfd-need-clan">Для вызова нужны права главы/офицера</span>';
    const winRate = clan.games ? Math.round(clan.wins * 100 / clan.games) : 0;
    return '<article class="vcfd-card">' +
      '<div class="vcfd-card-top"><div class="vcfd-clan-identity"><span class="vcfd-tag">' + esc(clan.tag) + '</span><div><h4>' + esc(clan.name) + '</h4><small>' + esc(clan.description || "Клан VORTEX") + '</small></div></div><span class="vcfd-record">' + winRate + '%<small>WINRATE</small></span></div>' +
      '<div class="vcfd-metrics"><span><b>' + clan.wins + '</b><small>ПОБЕДЫ</small></span><span><b>' + clan.losses + '</b><small>ПОРАЖЕНИЯ</small></span><span><b>' + clan.members + '/' + clan.max_members + '</b><small>СОСТАВ</small></span><span><b>' + clan.games + '</b><small>КВ МАТЧИ</small></span></div>' +
      '<div class="vcfd-contacts-head"><strong>КОНТАКТЫ КЛАНА</strong><small>ГЛАВА / ОФИЦЕРЫ</small></div><div class="vcfd-contacts">' + contacts + '</div>' +
      '<div class="vcfd-card-next"><b>КАК ПРОВЕСТИ КВ?</b><span>1. Напиши представителю · 2. Согласуй время · 3. Отправь официальный вызов в VORTEX.</span></div>' + '<div class="vcfd-card-actions">' + challenge + '</div></article>';
  }
  function render(data) {
    lastData = data;
    const clans = data.clans || [];
    const count = clans.length;
    const contactSettings = data.mine?.can_manage
      ? '<form class="vcfd-contact-settings" id="vcfd-contact-form"><div><b>КОНТАКТ ТВОЕГО КЛАНА</b><small>Публичный Telegram для связи с другими кланами по КВ.</small></div><div class="vcfd-contact-input"><span>@</span><input id="vcfd-contact-handle" maxlength="33" value="' + esc(data.mine.my_contact || "") + '" placeholder="telegram_username" autocomplete="off"><button type="submit">СОХРАНИТЬ</button></div>' + (data.mine.my_contact ? '<button class="vcfd-contact-remove" type="button" data-clear-contact>УБРАТЬ КОНТАКТ</button>' : '') + '</form>'
      : '';
    panel.innerHTML =
      '<div class="vcfd-heading"><div><small>VORTEX CLAN NETWORK</small><h3>НАЙТИ СОПЕРНИКА</h3><p>Каталог кланов и прямые контакты представителей для КВ.</p></div><span class="vcfd-count">' + count + '<small>КЛАНОВ</small></span></div>' +
      contactSettings +
      '<div class="vcfd-tools"><label class="vcfd-search"><span>⌕</span><input id="vcfd-search" type="search" maxlength="32" placeholder="Название клана или тег" value="' + esc(currentQuery) + '"></label><select id="vcfd-sort" aria-label="Сортировка"><option value="matches"' + (currentSort==="matches"?" selected":"") + '>ПО МАТЧАМ</option><option value="wins"' + (currentSort==="wins"?" selected":"") + '>ПО ПОБЕДАМ</option><option value="members"' + (currentSort==="members"?" selected":"") + '>ПО СОСТАВУ</option></select><select id="vcfd-mode" aria-label="Режим кланового матча">' + modes.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join("") + '</select></div>' +
      '<div class="vcfd-flow"><span class="vcfd-flow-step"><i>1</i> НАПИШИ</span><span class="vcfd-flow-line"></span><span class="vcfd-flow-step"><i>2</i> ДОГОВОРИСЬ</span><span class="vcfd-flow-line"></span><span class="vcfd-flow-step"><i>3</i> ВЫЗОВ</span></div>' + '<div class="vcfd-subtitle"><strong>КЛАНЫ VORTEX</strong><span>ПРЕДСТАВИТЕЛИ И СТАТИСТИКА</span></div>' +
      (clans.length ? '<div class="vcfd-list">' + clans.map(c => clanCard(c,data.mine)).join("") + '</div>' : '<div class="vcfd-empty"><b>КЛАНЫ НЕ НАЙДЕНЫ</b><span>Попробуй изменить запрос или очистить поиск.</span></div>');
    const input = $("#vcfd-search", panel);
    input?.addEventListener("input", () => {
      currentQuery = input.value.trim();
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => load(), 250);
    });
    $("#vcfd-sort", panel)?.addEventListener("change", event => {
      currentSort = event.target.value;
      load();
    });
    panel.querySelectorAll("[data-join-clan]").forEach(button => {
      button.addEventListener("click", async () => {
        const clanId = Number(button.dataset.joinClan);
        button.disabled = true;
        try {
          await api("/api/v1/social/clans/" + clanId + "/join", {method:"POST"});
          toast("Заявка отправлена главе клана.");
          await load();
          document.dispatchEvent(new CustomEvent("vortex:clan-join-request"));
        } catch (error) { toast(error.message || "Не удалось отправить заявку."); }
        finally { button.disabled = false; }
      });
    });
    panel.querySelectorAll("[data-prepare-challenge]").forEach(button => {
      button.addEventListener("click", () => {
        const clanId = Number(button.dataset.prepareChallenge);
        const mode = $("#vcfd-mode", panel)?.value || "4v4";
        document.dispatchEvent(new CustomEvent("vortex:clan-prepare-challenge", {detail:{clanId,mode}}));
        toast("Открываем подготовку вызова. Проверь соперника и условия перед отправкой.");
      });
    });
  }
  let toastTimer;
  function toast(message) {
    let node = $("#vcfd-toast", panel);
    if (!node) { node = document.createElement("div"); node.id = "vcfd-toast"; node.className = "vcfd-toast"; panel.prepend(node); }
    node.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node?.remove(), 5000);
  }
  async function load() {
    if (loading || !panel || panel.hidden) return;
    loading = true;
    const query = new URLSearchParams({q:currentQuery,sort:currentSort});
    try { render(await api("/api/v1/social/clans/directory?" + query.toString())); }
    catch (error) {
      panel.innerHTML = '<div class="vcfd-heading"><div><small>VORTEX CLAN NETWORK</small><h3>НАЙТИ СОПЕРНИКА</h3></div></div><div class="vcfd-error">' + esc(error.message || "Не удалось загрузить каталог кланов.") + '</div><button type="button" class="vcfd-retry" id="vcfd-retry">ПОВТОРИТЬ</button>';
      $("#vcfd-retry", panel)?.addEventListener("click", load);
    } finally { loading = false; }
  }
  function init() {
    page = $("#players-subpage");
    titleNode = $("#players-page-title");
    const clansCard = $("#players-clans-card");
    if (!page || !clansCard || $("#vortex-clan-directory")) return;
    panel = document.createElement("section");
    panel.id = "vortex-clan-directory";
    panel.className = "vortex-clan-directory";
    panel.hidden = true;
    panel.innerHTML = '<div class="vcfd-heading"><div><small>VORTEX CLAN NETWORK</small><h3>НАЙТИ СОПЕРНИКА</h3></div></div>';
    const wars = $("#vortex-clan-wars");
    (wars || clansCard).insertAdjacentElement("afterend", panel);
    panel.addEventListener("submit", async event => {
      if (event.target.id !== "vcfd-contact-form") return;
      event.preventDefault();
      const input = $("#vcfd-contact-handle", panel);
      const handle = String(input?.value || "").trim().replace(/^@+/, "");
      if (!/^[A-Za-z0-9_]{5,32}$/.test(handle)) {
        toast("Укажи корректный Telegram username длиной 5–32 символа.");
        return;
      }
      const button = event.target.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      try {
        await api("/api/v1/social/clans/directory/contact", {
          method:"PUT", body:JSON.stringify({telegram_handle:handle})
        });
        toast("Контакт опубликован в каталоге кланов.");
        await load();
      } catch (error) { toast(error.message || "Не удалось сохранить контакт."); }
      finally { if (button) button.disabled = false; }
    });
    panel.addEventListener("click", async event => {
      const clear = event.target.closest("[data-clear-contact]");
      if (!clear) return;
      clear.disabled = true;
      try {
        await api("/api/v1/social/clans/directory/contact", {method:"DELETE"});
        toast("Контакт убран из каталога.");
        await load();
      } catch (error) { toast(error.message || "Не удалось убрать контакт."); }
      finally { clear.disabled = false; }
    });
    const sync = () => {
      if (document.body.classList.contains("vcc-clan-active")) return;
      const currentTitle = (titleNode?.textContent || "").toLocaleUpperCase("ru");
      const visible = (currentTitle.includes("КЛАН") || currentTitle.includes("CLAN")) && !page.hidden;
      panel.hidden = !visible;
      if (visible) load();
    };
    if (titleNode) new MutationObserver(sync).observe(titleNode,{childList:true,characterData:true,subtree:true});
    new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:["hidden"]});
    document.addEventListener("visibilitychange",() => { if (!document.hidden && !panel.hidden) load(); });
    sync();
  }
  document.addEventListener("vortex:clan-panel-open", event => {
    if (event.detail?.id === "vortex-clan-directory") load();
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();