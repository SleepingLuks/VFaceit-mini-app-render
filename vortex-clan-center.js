/* VORTEX Clan Center — compact, self-contained clan management UI. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);
  const apiBase = () => String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  let root, main, extras, page, hub, more, placeholder, title, state = null;
  let tab = "mine", query = "", playerQuery = "", playerResults = [], busy = false, searchTimer = 0, lookingData = null, lookingMode = "";

  async function api(path, options = {}) {
    const base = apiBase();
    if (!base) throw new Error("Не настроено подключение к VORTEX API.");
    const headers = {"X-Telegram-Init-Data": window.Telegram?.WebApp?.initData || ""};
    if (options.body) headers["Content-Type"] = "application/json";
    const response = await fetch(base + path, {
      ...options, credentials:"include", cache:"no-store",
      headers:{...headers, ...(options.headers || {})}
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) {
      const detail = data.detail || data.message || ("Ошибка сервера " + response.status);
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  }

  function notice(message, error = false) {
    const node = $("#vcc-notice", root);
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", error);
    node.hidden = false;
    clearTimeout(notice.timer);
    notice.timer = setTimeout(() => { if (node.isConnected) node.hidden = true; }, 4800);
  }

  function roleName(role) {
    return role === "leader" ? "ГЛАВА" : role === "officer" ? "ОФИЦЕР" : "УЧАСТНИК";
  }

  function memberCard(member, mine) {
    const canManage = mine.role === "leader" && member.role !== "leader";
    const roleControl = canManage
      ? '<div class="vcc-member-controls"><select data-role-select="' + Number(member.user_id) + '" aria-label="Роль участника"><option value="member"' + (member.role === "member" ? " selected" : "") + '>Участник</option><option value="officer"' + (member.role === "officer" ? " selected" : "") + '>Офицер</option></select><button type="button" data-action="save-role" data-id="' + Number(member.user_id) + '">СОХРАНИТЬ</button></div>'
      : "";
    const actions = mine.role !== "member" && member.role !== "leader" && Number(member.user_id) !== Number(mine.my_user_id)
      ? '<button class="vcc-text-action is-danger" type="button" data-action="kick" data-id="' + Number(member.user_id) + '">Исключить</button>'
      : "";
    const transfer = mine.role === "leader" && member.role !== "leader"
      ? '<button class="vcc-text-action" type="button" data-action="transfer" data-id="' + Number(member.user_id) + '">Передать главу</button>'
      : "";
    return '<article class="vcc-member"><div class="vcc-member-avatar">' + esc((member.nickname || "?").slice(0,1).toUpperCase()) + '</div><div class="vcc-member-copy"><strong>' + esc(member.nickname || ("Игрок #" + member.user_id)) + '</strong><small>' + roleName(member.role) + ' · ' + Number(member.elo || 0) + ' ELO</small></div><div class="vcc-member-actions">' + roleControl + '<div class="vcc-member-links">' + transfer + actions + '</div></div></article>';
  }

  function renderMine(mine) {
    if (!mine) return '<section class="vcc-empty-card"><div class="vcc-empty-mark">⬡</div><h3>ТЫ ПОКА БЕЗ КЛАНА</h3><p>Создай свой клан или найди сообщество, к которому хочешь присоединиться.</p><button type="button" class="vcc-primary" data-tab="create">СОЗДАТЬ КЛАН</button><button type="button" class="vcc-secondary" data-tab="opponents">НАЙТИ КЛАН</button></section>';
    const members = (mine.members || []).map(m => memberCard(m, mine)).join("");
    const canInvite = mine.role === "leader" || mine.role === "officer";
    return '<section class="vcc-clan-hero"><div class="vcc-clan-hero-top"><div><span class="vcc-kicker">ТВОЁ СООБЩЕСТВО</span><h3>' + esc(mine.name) + '</h3><p>[' + esc(mine.tag) + '] · ' + esc(mine.description || "Клан VORTEX") + '</p></div><span class="vcc-clan-emblem">⬡</span></div><div class="vcc-stats"><div><b>' + Number(mine.wins || 0) + '</b><small>ПОБЕДЫ</small></div><div><b>' + Number(mine.losses || 0) + '</b><small>ПОРАЖЕНИЯ</small></div><div><b>' + Number(mine.games || 0) + '</b><small>МАТЧИ</small></div><div><b>' + (mine.members || []).length + '/' + Number(mine.max_members || 20) + '</b><small>СОСТАВ</small></div></div></section>' +
      '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>СОСТАВ КЛАНА</h4><small>Участники и их роли</small></div><span>' + (mine.members || []).length + ' ИГРОКОВ</span></div><div class="vcc-members">' + (members || '<p class="vcc-muted">Состав пока пуст.</p>') + '</div></section>' +
      (canInvite ? '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>ПРИГЛАСИТЬ ИГРОКА</h4><small>Найди игрока по нику или Block Strike ID</small></div></div><div class="vcc-player-search"><input id="vcc-player-query" type="search" minlength="2" maxlength="32" placeholder="Ник или Block Strike ID" value="' + esc(playerQuery) + '"><button type="button" data-action="search-player">НАЙТИ</button></div><div id="vcc-player-results" class="vcc-player-results">' + renderPlayerResults() + '</div></section>' : '') +
      '<section class="vcc-actions-panel"><div><strong>УПРАВЛЕНИЕ КЛАНОМ</strong><small>' + (mine.role === "leader" ? "У тебя полный доступ к составу и руководству." : mine.role === "officer" ? "Ты можешь приглашать игроков и помогать управлять составом." : "Ты участник клана.") + '</small></div><button type="button" class="vcc-secondary is-danger" data-action="leave">ПОКИНУТЬ КЛАН</button></section>';
  }

  function renderPlayerResults() {
    if (!playerQuery || playerQuery.trim().length < 2) return '<p class="vcc-muted">Введи минимум 2 символа для поиска.</p>';
    if (!playerResults.length) return '<p class="vcc-muted">Игроки не найдены.</p>';
    return playerResults.map(p => '<div class="vcc-player-result"><div><strong>' + esc(p.nickname || "Игрок") + '</strong><small>BS ID: ' + esc(p.bs_id || "—") + ' · ' + Number(p.elo || 0) + ' ELO</small></div><button type="button" data-action="invite" data-id="' + Number(p.user_id) + '">ПРИГЛАСИТЬ</button></div>').join("");
  }

  function renderCreate() {
    return '<section class="vcc-panel vcc-create-panel"><div class="vcc-panel-head"><div><h4>СОЗДАТЬ КЛАН</h4><small>Задай имя и короткий тег сообщества</small></div><span class="vcc-create-icon">✦</span></div><form id="vcc-create-form"><label>НАЗВАНИЕ КЛАНА<input name="name" required minlength="2" maxlength="32" placeholder="Например, VORTEX ELITE"></label><label>ТЕГ КЛАНА<input name="tag" required minlength="2" maxlength="6" pattern="[A-Za-z0-9_]+" placeholder="VX"></label><label>ОПИСАНИЕ <span>НЕОБЯЗАТЕЛЬНО</span><textarea name="description" maxlength="200" rows="3" placeholder="Коротко расскажи о своём клане"></textarea></label><button class="vcc-primary" type="submit">СОЗДАТЬ КЛАН</button></form><p class="vcc-form-note">Тег должен содержать 2–6 латинских букв, цифр или _.</p></section>';
  }

  function renderDirectory() {
    const mineId = Number(state?.mine?.id || 0);
    const clans = (state?.clans || []).filter(c => Number(c.id) !== mineId);
    const term = query.trim().toLocaleLowerCase("ru");
    const filtered = clans.filter(c => !term || (c.name + " " + c.tag).toLocaleLowerCase("ru").includes(term));
    return '<div class="vcc-directory-tools"><input id="vcc-clan-query" type="search" maxlength="32" placeholder="Название или тег клана" value="' + esc(query) + '"><span>' + filtered.length + ' КЛАНОВ</span></div>' +
      (filtered.length ? '<div class="vcc-directory-list">' + filtered.map(c => {
        const full = Number(c.members || 0) >= Number(c.max_members || 20);
        const closed = c.join_type === "closed";
        const pending = (state?.my_join_requests || []).some(r => Number(r.clan_id) === Number(c.id));
        const action = state?.mine ? '<span class="vcc-muted">Ты уже состоишь в клане</span>'
          : pending ? '<span class="vcc-pending">ЗАЯВКА ОТПРАВЛЕНА</span>'
          : full ? '<span class="vcc-muted">НЕТ МЕСТ</span>'
          : closed ? '<span class="vcc-muted">ЗАКРЫТЫЙ КЛАН</span>'
          : '<button type="button" data-action="join" data-id="' + Number(c.id) + '">ОТПРАВИТЬ ЗАЯВКУ</button>';
        return '<article class="vcc-directory-card"><div class="vcc-directory-top"><span class="vcc-tag">[' + esc(c.tag) + ']</span><div><strong>' + esc(c.name) + '</strong><small>' + esc(c.description || "Клан VORTEX") + '</small></div><b>' + Number(c.members || 0) + '/' + Number(c.max_members || 20) + '</b></div><div class="vcc-directory-stats"><span>' + Number(c.wins || 0) + ' побед</span><span>' + Number(c.losses || 0) + ' поражений</span><span>' + Number(c.games || 0) + ' матчей</span></div><div class="vcc-directory-action">' + action + '</div></article>';
      }).join("") + '</div>' : '<section class="vcc-empty-card"><h3>КЛАНЫ НЕ НАЙДЕНЫ</h3><p>Измени запрос или попробуй другой тег.</p></section>');
  }


  function renderLooking() {
    const data = lookingData || {mine:null,listings:[]};
    const mine = data.mine;
    const modeName = mode => ({"4v4":"БОМБА 4×4","5v5":"БОМБА 5×5","melee2v2":"РЕЗНЯ 2×2","1v1":"КОМПАКТ 1×1"}[mode] || mode);
    const own = mine && mine.can_manage
      ? '<section class="vcc-panel vcc-looking-own"><div class="vcc-panel-head"><div><h4>' + (mine.mode ? 'ТВОЙ КЛАН ИЩЕТ КВ' : 'ОПУБЛИКОВАТЬ КЛАН') + '</h4><small>' + (mine.mode ? 'Объявление видно другим кланам' : 'Появись в списке соперников') + '</small></div><span>' + (mine.mode ? 'АКТИВНО' : 'OFF') + '</span></div><div class="vcc-looking-form"><select id="vcc-looking-mode"><option value="4v4"' + (mine.mode === '4v4' ? ' selected' : '') + '>БОМБА 4×4</option><option value="5v5"' + (mine.mode === '5v5' ? ' selected' : '') + '>БОМБА 5×5</option><option value="melee2v2"' + (mine.mode === 'melee2v2' ? ' selected' : '') + '>РЕЗНЯ 2×2</option><option value="1v1"' + (mine.mode === '1v1' ? ' selected' : '') + '>КОМПАКТ 1×1</option></select><input id="vcc-looking-time" maxlength="80" placeholder="Когда удобно: сегодня после 19:00" value="' + esc(mine.availability || '') + '"><button type="button" class="vcc-primary" data-action="publish-looking">' + (mine.mode ? 'ОБНОВИТЬ ПОИСК' : 'ИСКАТЬ КВ') + '</button>' + (mine.mode ? '<button type="button" class="vcc-secondary" data-action="remove-looking">СНЯТЬ ОБЪЯВЛЕНИЕ</button>' : '') + '</div></section>'
      : '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>ПОИСК КВ</h4><small>Для публикации нужны права главы или офицера.</small></div></div></section>';
    const listings = (data.listings || []).filter(x => !mine || Number(x.clan_id) !== Number(mine.id));
    const cards = listings.map(c => {
      const handle = String(c.contact || '').replace(/^@+/, '');
      const contact = /^[A-Za-z0-9_]{5,32}$/.test(handle) ? '<a class="vcc-looking-contact" href="https://t.me/' + encodeURIComponent(handle) + '" target="_blank" rel="noopener noreferrer">@' + esc(handle) + ' ↗</a>' : '<span class="vcc-muted">Контакт не указан</span>';
      return '<article class="vcc-looking-card"><div class="vcc-looking-card-top"><span class="vcc-tag">[' + esc(c.tag) + ']</span><div><strong>' + esc(c.name) + '</strong><small>' + modeName(c.mode) + ' · ' + esc(c.availability || 'Время не указано') + '</small></div><b>' + Number(c.members) + '/' + Number(c.max_members) + '</b></div><div class="vcc-looking-stats"><span>' + Number(c.wins) + ' ПОБЕД</span><span>' + Number(c.losses) + ' ПОРАЖЕНИЙ</span><span>' + Number(c.games) + ' КВ</span></div><div class="vcc-looking-actions">' + contact + (mine && mine.can_manage ? '<button type="button" data-action="prepare-looking" data-id="' + Number(c.clan_id) + '" data-mode="' + esc(c.mode) + '">ПРЕДЛОЖИТЬ КВ</button>' : '') + '</div></article>';
    }).join('');
    return own + '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>КЛАНЫ В ПОИСКЕ</h4><small>Активные объявления</small></div><span>' + listings.length + '</span></div><div class="vcc-looking-filter"><select id="vcc-looking-filter"><option value="">ВСЕ РЕЖИМЫ</option><option value="4v4"' + (lookingMode === '4v4' ? ' selected' : '') + '>БОМБА 4×4</option><option value="5v5"' + (lookingMode === '5v5' ? ' selected' : '') + '>БОМБА 5×5</option><option value="melee2v2"' + (lookingMode === 'melee2v2' ? ' selected' : '') + '>РЕЗНЯ 2×2</option><option value="1v1"' + (lookingMode === '1v1' ? ' selected' : '') + '>КОМПАКТ 1×1</option></select></div>' + (cards ? '<div class="vcc-looking-list">' + cards + '</div>' : '<p class="vcc-muted">Пока никто не ищет КВ. Опубликуй первое объявление.</p>') + '</section>';
  }

  async function loadLooking() {
    try {
      const suffix = lookingMode ? '?mode=' + encodeURIComponent(lookingMode) : '';
      lookingData = await api('/api/v1/clan-wars/looking' + suffix);
    } catch (error) {
      lookingData = {mine:null,listings:[],error:error.message || 'Не удалось загрузить поиск КВ.'};
    }
    if (tab === 'looking') render();
  }

  function renderRequests() {
    const incoming = state?.incoming || [];
    const requests = state?.join_requests || [];
    const mine = state?.my_join_requests || [];
    const inviteHtml = incoming.length ? incoming.map(i => '<article class="vcc-request"><div><strong>[' + esc(i.tag) + '] ' + esc(i.name) + '</strong><small>Приглашение от ' + esc(i.from) + '</small></div><div class="vcc-request-actions"><button type="button" data-action="accept-invite" data-id="' + Number(i.id) + '">ПРИНЯТЬ</button><button class="is-danger" type="button" data-action="reject-invite" data-id="' + Number(i.id) + '">ОТКЛОНИТЬ</button></div></article>').join("") : '<p class="vcc-muted">Новых приглашений нет.</p>';
    const joinHtml = requests.length ? requests.map(r => '<article class="vcc-request"><div><strong>' + esc(r.nickname) + '</strong><small>Заявка в [' + esc(r.tag) + '] ' + esc(r.name) + '</small></div><div class="vcc-request-actions"><button type="button" data-action="accept-request" data-id="' + Number(r.id) + '">ПРИНЯТЬ</button><button class="is-danger" type="button" data-action="reject-request" data-id="' + Number(r.id) + '">ОТКЛОНИТЬ</button></div></article>').join("") : '<p class="vcc-muted">Заявок на вступление в твой клан нет.</p>';
    const myHtml = mine.length ? mine.map(r => '<article class="vcc-request"><div><strong>[' + esc(r.tag) + '] ' + esc(r.name) + '</strong><small>Твоя заявка ожидает решения</small></div><button class="is-danger" type="button" data-action="cancel-request" data-id="' + Number(r.id) + '">ОТМЕНИТЬ</button></article>').join("") : '<p class="vcc-muted">Ты не отправлял заявок.</p>';
    return '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>ПРИГЛАШЕНИЯ</h4><small>Вступление в другие кланы</small></div><span>' + incoming.length + '</span></div>' + inviteHtml + '</section>' +
      '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>ЗАЯВКИ В ТВОЙ КЛАН</h4><small>Решения главы и офицеров</small></div><span>' + requests.length + '</span></div>' + joinHtml + '</section>' +
      '<section class="vcc-panel"><div class="vcc-panel-head"><div><h4>МОИ ЗАЯВКИ</h4><small>Ожидают ответа клана</small></div><span>' + mine.length + '</span></div>' + myHtml + '</section>';
  }

  function render() {
    if (!main || !state) return;
    const mine = state.mine;
    const tabs = [
      ["mine","МОЙ КЛАН"],
      ["wars","КЛАНОВЫЕ МАТЧИ"],
      ["looking","ПОИСК КВ"],
      ["opponents","КЛАНЫ"],
      ["rating","КЛАНОВЫЙ РЕЙТИНГ"],
      ["requests","ЗАЯВКИ"],
      ...(!mine ? [["create","СОЗДАТЬ"]] : [])
    ];
    const body = tab === "requests" ? renderRequests()
      : tab === "create" && !mine ? renderCreate()
      : tab === "looking" ? renderLooking()
      : ["wars","opponents","rating"].includes(tab) ? ""
      : renderMine(mine);
    main.innerHTML =
      '<div class="vcc-head"><div><span class="vcc-kicker">VORTEX CLAN NETWORK</span><h2>КЛАНЫ</h2><p>Управляй составом, находи союзников и организуй КВ.</p></div><button type="button" class="vcc-refresh" data-action="refresh" aria-label="Обновить">↻</button></div>' +
      '<div class="vcc-tabs" role="tablist">' + tabs.map(t => '<button type="button" role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? "active" : "") + '" data-tab="' + t[0] + '">' + t[1] + (t[0] === "requests" ? ' <i>' + ((state.incoming || []).length + (state.join_requests || []).length + (state.my_join_requests || []).length) + '</i>' : "") + '</button>').join("") + '</div>' +
      '<div class="vcc-tab-content">' + body + '</div><div id="vcc-notice" class="vcc-notice" role="status" aria-live="polite" hidden></div>';
    if (extras && extras.children.length === 0) moveExtras();
    syncExtraPanels();
  }

  function moveExtras() {
    if (!extras) return;
    ["vortex-clan-wars","vortex-clan-directory","clan-rating-panel"].forEach(id => {
      const panel = document.getElementById(id);
      if (!panel) return;
      const wrapper = panel.closest(".vca-accordion");
      // Remove the legacy accordion shell: its title duplicated the new unified clan tabs.
      if (wrapper) {
        extras.append(panel);
        wrapper.remove();
      } else if (panel.parentElement !== extras) {
        extras.append(panel);
      }
    });
  }

  function syncExtraPanels() {
    if (!extras) return;
    const activePanel = ({
      wars: "vortex-clan-wars",
      opponents: "vortex-clan-directory",
      rating: "clan-rating-panel"
    })[tab] || "";
    ["vortex-clan-wars","vortex-clan-directory","clan-rating-panel"].forEach(id => {
      const panel = document.getElementById(id);
      if (panel && panel.parentElement === extras) {
        const shouldShow = id === activePanel;
        const wasHidden = panel.hidden;
        panel.hidden = !shouldShow;
        if (shouldShow && wasHidden) {
          panel.dispatchEvent(new CustomEvent("vortex:clan-panel-open", {bubbles:true, detail:{id}}));
        }
      }
    });
  }

  async function load() {
    if (busy) return;
    busy = true;
    if (main) main.innerHTML = '<div class="vcc-loading"><span></span><b>ЗАГРУЖАЕМ КЛАНОВЫЕ ДАННЫЕ</b></div>';
    try {
      state = await api("/api/v1/social/clans?q=" + encodeURIComponent(query));
      if (state.mine && !["mine","wars","looking","opponents","rating","requests"].includes(tab)) tab = "mine";
      render();
      if (tab === "looking") loadLooking();
    } catch (error) {
      if (main) main.innerHTML = '<section class="vcc-empty-card"><h3>НЕ УДАЛОСЬ ЗАГРУЗИТЬ КЛАНЫ</h3><p>' + esc(error.message || "Проверь соединение и повтори попытку.") + '</p><button class="vcc-primary" type="button" data-action="refresh">ПОВТОРИТЬ</button></section>';
    } finally { busy = false; }
  }

  async function searchPlayers() {
    const input = $("#vcc-player-query", root);
    playerQuery = String(input?.value || "").trim();
    playerResults = [];
    if (playerQuery.length < 2) { render(); notice("Введи минимум 2 символа."); return; }
    try {
      const data = await api("/api/v1/players/search?q=" + encodeURIComponent(playerQuery));
      playerResults = data.players || [];
      render();
    } catch (error) { notice(error.message || "Поиск игроков недоступен.", true); }
  }

  async function act(action, id, button) {
    if (action === "refresh") return tab === "looking" ? loadLooking() : load();
    if (action === "search-player") return searchPlayers();
    if (action === "publish-looking") {
      const mode = $("#vcc-looking-mode", root)?.value || "4v4";
      const availability = String($("#vcc-looking-time", root)?.value || "").trim();
      await api("/api/v1/clan-wars/looking", {method:"POST",body:JSON.stringify({mode,availability})});
      await loadLooking(); notice("Клан опубликован в поиске КВ."); return;
    }
    if (action === "remove-looking") {
      await api("/api/v1/clan-wars/looking", {method:"DELETE"});
      await loadLooking(); notice("Объявление снято."); return;
    }
    if (action === "prepare-looking") {
      document.dispatchEvent(new CustomEvent("vortex:clan-prepare-challenge", {detail:{clanId:id,mode:button?.dataset.mode || "4v4"}}));
      tab = "wars"; render(); return;
    }
    if (action === "join") {
      await api("/api/v1/social/clans/" + id + "/join", {method:"POST"});
      notice("Заявка отправлена главе клана.");
      tab = "requests"; return load();
    }
    if (action === "invite") {
      const mine = state?.mine;
      if (!mine) throw new Error("Сначала создай или выбери свой клан.");
      await api("/api/v1/social/clans/" + mine.id + "/invites", {method:"POST",body:JSON.stringify({target_user_id:id})});
      notice("Приглашение отправлено.");
      playerResults = []; playerQuery = ""; return load();
    }
    if (action === "accept-invite") await api("/api/v1/social/clans/invites/" + id + "/accept", {method:"POST"});
    else if (action === "reject-invite") await api("/api/v1/social/clans/invites/" + id + "/reject", {method:"POST"});
    else if (action === "accept-request") await api("/api/v1/social/clans/join-requests/" + id + "/accept", {method:"POST"});
    else if (action === "reject-request") await api("/api/v1/social/clans/join-requests/" + id + "/reject", {method:"POST"});
    else if (action === "cancel-request") await api("/api/v1/social/clans/join-requests/" + id + "/cancel", {method:"POST"});
    else if (action === "kick") {
      if (!window.confirm("Исключить игрока из клана?")) return;
      await api("/api/v1/social/clans/kick", {method:"POST",body:JSON.stringify({target_user_id:id})});
    } else if (action === "leave") {
      if (!window.confirm("Покинуть клан? Если ты глава, руководство перейдёт следующему участнику.")) return;
      await api("/api/v1/social/clans/leave", {method:"POST"});
      tab = "opponents";
    } else if (action === "save-role") {
      const role = $('[data-role-select="' + id + '"]', root)?.value || "member";
      await api("/api/v1/social/clans/role", {method:"POST",body:JSON.stringify({target_user_id:id,role})});
    } else if (action === "transfer") {
      if (!window.confirm("Передать этому игроку руководство кланом? Это действие нельзя отменить автоматически.")) return;
      await api("/api/v1/social/clans/transfer", {method:"POST",body:JSON.stringify({new_leader_id:id})});
    }
    await load();
    if (action !== "leave") notice("Изменения сохранены.");
  }

  function open() {
    if (!page || !placeholder) return;
    hub && (hub.hidden = true);
    more && (more.hidden = true);
    page.hidden = false;
    document.body.classList.add("vcc-clan-active");
    if (title) title.textContent = "КЛАНЫ";
    const meta = $("#players-page-meta");
    if (meta) meta.textContent = "CLAN NETWORK";
    if (!root) {
      root = document.createElement("section");
      root.id = "vortex-clan-center";
      root.className = "vcc-clan-root";
      main = document.createElement("div");
      main.id = "vcc-clan-main";
      extras = document.createElement("div");
      extras.id = "vcc-clan-extras";
      root.append(main, extras);
      placeholder.replaceChildren(root);
    }
    moveExtras();
    load();
  }

  document.addEventListener("vortex:clan-prepare-challenge", () => {
    tab = "wars";
    render();
  });

  function init() {
    page = $("#players-subpage");
    hub = $("#players-hub");
    more = $("#players-more-hub");
    placeholder = $("#players-placeholder");
    title = $("#players-page-title");
    const openButton = $("#players-clans-open");
    if (!page || !placeholder || !openButton) return;
    // Capture the legacy button so the compact, predictable clan screen owns this route.
    openButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      open();
    }, true);
    $("#players-back")?.addEventListener("click", () => document.body.classList.remove("vcc-clan-active"), true);
    const back = $("#players-back");
    back?.addEventListener("click", () => { if (page) page.hidden = true; if (hub) hub.hidden = false; }, true);

    root = $("#vortex-clan-center");
    if (root) { main = $("#vortex-clan-main", root); extras = $("#vortex-clan-extras", root); }

    placeholder.addEventListener("click", async event => {
      const tabButton = event.target.closest("[data-tab]");
      if (tabButton && root?.contains(tabButton)) {
        tab = tabButton.dataset.tab;
        render();
        if (tab === "looking") loadLooking();
        return;
      }
      const button = event.target.closest("[data-action]");
      if (!button || !root?.contains(button) || button.disabled) return;
      button.disabled = true;
      try { await act(button.dataset.action, Number(button.dataset.id), button); }
      catch (error) { notice(error.message || "Не удалось выполнить действие.", true); }
      finally { if (button.isConnected) button.disabled = false; }
    });
    placeholder.addEventListener("submit", async event => {
      if (event.target.id !== "vcc-create-form") return;
      event.preventDefault();
      const form = event.target;
      const values = Object.fromEntries(new FormData(form).entries());
      const submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        await api("/api/v1/social/clans", {method:"POST",body:JSON.stringify({
          name:String(values.name || "").trim(),
          tag:String(values.tag || "").trim().toUpperCase(),
          description:String(values.description || "").trim()
        })});
        tab = "mine"; await load(); notice("Клан создан. Теперь можешь пригласить игроков.");
      } catch (error) { notice(error.message || "Не удалось создать клан.", true); }
      finally { if (submit?.isConnected) submit.disabled = false; }
    });
    placeholder.addEventListener("input", event => {
      if (event.target.id === "vcc-clan-query") {
        query = event.target.value;
        const start = event.target.selectionStart;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => load(), 260);
      }
      if (event.target.id === "vcc-player-query") {
        playerQuery = event.target.value;
        playerResults = [];
      }
    });
    placeholder.addEventListener("change", event => {
      if (event.target.id === "vcc-looking-filter") {
        lookingMode = event.target.value;
        loadLooking();
      }
    });
    placeholder.addEventListener("keydown", event => {
      if (event.target.id === "vcc-player-query" && event.key === "Enter") {
        event.preventDefault(); searchPlayers();
      }
    });
    new MutationObserver(() => { if (page?.hidden) document.body.classList.remove("vcc-clan-active"); }).observe(page, {attributes:true,attributeFilter:["hidden"]});
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && page && !page.hidden && document.body.classList.contains("vcc-clan-active")) load();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();