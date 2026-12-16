(() => {
  const API = (window.FACEIT_API_BASE || "").replace(/\/$/, "");
  const initData = () => window.Telegram?.WebApp?.initData || "";
  const headers = (json=false) => ({
    "X-Telegram-Init-Data": initData(),
    ...(json ? {"Content-Type":"application/json"} : {})
  });
  const $ = (sel, root=document) => root.querySelector(sel);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const date = value => {
    const d = new Date(String(value || "").replace(" ", "T") + (String(value || "").includes("Z") ? "" : "Z"));
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("ru-RU",{day:"2-digit",month:"long",year:"numeric"});
  };

  function mount() {
    const nav = $("nav");
    const main = $("#wrap");
    if (!nav || !main || $("#view-news")) return;
    // Keep every original destination, including Settings, in the bottom bar.
    // Keep the bottom navigation on one horizontally scrollable row.
    // The app has eight core destinations; the News tab makes nine.
    nav.style.setProperty("display", "flex", "important");
    nav.style.setProperty("flex-direction", "row", "important");
    nav.style.setProperty("flex-wrap", "nowrap", "important");
    nav.style.setProperty("justify-content", "flex-start", "important");
    nav.style.setProperty("overflow-x", "auto", "important");
    nav.style.setProperty("overflow-y", "hidden", "important");
    nav.style.setProperty("overscroll-behavior-x", "contain", "important");
    nav.style.setProperty("-webkit-overflow-scrolling", "touch", "important");
    nav.style.setProperty("scrollbar-width", "none", "important");
    nav.style.setProperty("gap", "3px", "important");
    nav.querySelectorAll(".navitem").forEach(item => {
      item.style.setProperty("display", "flex", "important");
      item.style.setProperty("flex", "0 0 58px", "important");
      item.style.setProperty("width", "58px", "important");
      item.style.setProperty("min-width", "58px", "important");
      item.style.setProperty("max-width", "58px", "important");
      item.style.setProperty("padding-left", "2px", "important");
      item.style.setProperty("padding-right", "2px", "important");
    });
    // Keep Settings pinned to the right edge while the other destinations scroll.
    const settingsButton = nav.querySelector('[data-tab="settings"]');
    if (settingsButton) {
      settingsButton.style.setProperty("position", "sticky", "important");
      settingsButton.style.setProperty("right", "0", "important");
      settingsButton.style.setProperty("z-index", "5", "important");
      settingsButton.style.setProperty("background", "#211b32", "important");
      settingsButton.style.setProperty("border-left", "1px solid rgba(190,160,255,.28)", "important");
      settingsButton.style.setProperty("box-shadow", "-8px 0 12px rgba(12,9,22,.55)", "important");
      settingsButton.style.setProperty("flex-shrink", "0", "important");
    }
    const button = document.createElement("button");
    button.className = "navitem news-navitem";
    button.type = "button";
    button.dataset.tab = "news";
    button.setAttribute("aria-label","Новости VORTEX");
    button.title = "Новости VORTEX";
    button.style.setProperty("flex", "0 0 58px", "important");
    button.style.setProperty("width", "58px", "important");
    button.style.setProperty("min-width", "58px", "important");
    button.style.setProperty("max-width", "58px", "important");
    button.innerHTML = '<i aria-hidden="true">✦</i><span class="nav-label">Новости</span>';
    const tournaments = nav.querySelector('[data-tab="tournaments"]');
    nav.insertBefore(button, tournaments || null);

    const view = document.createElement("section");
    view.id = "view-news";
    view.className = "view vortex-news-view";
    view.hidden = true;
    view.innerHTML = `
      <div class="vx-news-heading"><div><div class="vx-news-kicker">VORTEX / UPDATES</div><h2>НОВОСТИ</h2><p>Все обновления проекта в одном месте.</p></div><span class="vx-news-mark">✦</span></div>
      <div class="vx-news-toolbar"><span id="vx-news-count">ЛЕНТА ПУСТА</span><button id="vx-news-create" type="button" hidden>＋ ДОБАВИТЬ НОВОСТЬ</button></div>
      <div id="vx-news-track" class="vx-news-track" aria-live="polite"><div class="vx-news-empty">Загрузка новостей…</div></div>
      <div class="vx-news-controls"><button id="vx-news-prev" type="button" aria-label="Назад">← Назад</button><button id="vx-news-next" type="button">Вперёд →</button></div>
      <div id="vx-news-status" class="vx-news-status" role="status"></div>
      <div id="vx-news-modal" class="vx-news-modal" hidden><div class="vx-news-dialog" role="dialog" aria-modal="true" aria-labelledby="vx-news-dialog-title"><button class="vx-news-close" type="button" aria-label="Закрыть">×</button><div id="vx-news-dialog-body"></div></div></div>
      <div id="vx-news-editor" class="vx-news-modal" hidden><form class="vx-news-dialog vx-news-editor" id="vx-news-form"><div class="vx-news-kicker">VORTEX / ADMIN</div><h3 id="vx-news-editor-title">НОВАЯ ПУБЛИКАЦИЯ</h3><label>Заголовок<input id="vx-news-title" maxlength="120" required placeholder="Что нового в VORTEX?"></label><label>Текст новости<textarea id="vx-news-content" maxlength="12000" rows="7" required placeholder="Опиши, что добавилось или изменилось…"></textarea></label><label>Ссылка на обложку <span>(необязательно)</span><input id="vx-news-cover" type="url" maxlength="2048" placeholder="https://…"></label><div class="vx-news-editor-actions"><button type="button" class="vx-news-cancel">ОТМЕНА</button><button type="submit" class="vx-news-save">ОПУБЛИКОВАТЬ</button></div></form></div>`;
    const apiNote = $(".api-note", main);
    main.insertBefore(view, apiNote || main.lastElementChild);

    let items = [];
    let admin = false;
    let editing = null;
    const track = $("#vx-news-track", view);
    const status = $("#vx-news-status", view);
    const modal = $("#vx-news-modal", view);
    const editor = $("#vx-news-editor", view);
    const form = $("#vx-news-form", view);
    const showStatus = message => { status.textContent = message || ""; };
    const openView = () => {
      document.querySelectorAll("#wrap > .view").forEach(el => { el.hidden = el !== view; });
      nav.querySelectorAll(".navitem").forEach(el => el.classList.toggle("active", el === button));
      button.classList.add("active");
      load();
      window.scrollTo({top:0,behavior:"smooth"});
    };
    button.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); openView(); });

    // The Settings destination is a core screen; explicitly keep it reachable
    // even if another navigation extension changes the active view.
    const settingsButton = nav.querySelector('[data-tab="settings"]');
    const settingsView = $("#view-settings", main);
    if (settingsButton && settingsView) {
      // Keep Settings as the final, always-visible navigation destination.
      nav.appendChild(settingsButton);
      settingsButton.style.setProperty("display", "flex", "important");
      settingsButton.style.setProperty("visibility", "visible", "important");
      settingsButton.style.setProperty("opacity", "1", "important");
      settingsButton.style.setProperty("position", "sticky", "important");
      settingsButton.style.setProperty("right", "0", "important");
      settingsButton.style.setProperty("z-index", "10", "important");
      settingsButton.style.setProperty("background", "#211b32", "important");
      settingsButton.style.setProperty("flex", "0 0 58px", "important");
      settingsButton.style.setProperty("min-width", "58px", "important");
      settingsButton.addEventListener("click", event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        document.querySelectorAll("#wrap > .view").forEach(el => { el.hidden = el !== settingsView; });
        nav.querySelectorAll(".navitem").forEach(el => el.classList.toggle("active", el === settingsButton));
        settingsView.hidden = false;
        settingsView.scrollIntoView({block:"start",behavior:"smooth"});
      }, true);
    }
    function render() {
      $("#vx-news-count", view).textContent = items.length ? `${items.length} ПУБЛИКАЦИЙ` : "ПОКА НЕТ ПУБЛИКАЦИЙ";
      $("#vx-news-create", view).hidden = !admin;
      if (!items.length) {
        track.innerHTML = '<div class="vx-news-empty"><span>✦</span><strong>Здесь появятся новости VORTEX</strong><small>Новых публикаций пока нет.</small></div>';
        return;
      }
      track.innerHTML = items.map(item => `
        <article class="vx-news-card" data-news-id="${Number(item.id)}">
          ${item.cover_url ? `<div class="vx-news-cover"><img src="${esc(item.cover_url)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>` : '<div class="vx-news-cover vx-news-cover-empty"><span>V</span><i>VORTEX</i></div>'}
          <div class="vx-news-card-body"><div class="vx-news-date">${esc(date(item.created_at))} <span>· VORTEX NEWS</span></div><h3>${esc(item.title)}</h3><p>${esc(item.content.slice(0,150))}${item.content.length>150?"…":""}</p><span class="vx-news-read">ЧИТАТЬ НОВОСТЬ →</span>
          ${admin ? `<div class="vx-news-admin-actions"><button type="button" data-edit="${Number(item.id)}">ИЗМЕНИТЬ</button><button type="button" data-delete="${Number(item.id)}">УДАЛИТЬ</button></div>` : ""}</div>
        </article>`).join("");
    }
    async function request(path, options={}) {
      const requestOptions = { ...options, headers: {...headers(!!options.body), ...(options.headers||{})}, cache:"no-store" };
      let response = await fetch(API + path, requestOptions);
      // Accept both canonical and slash-terminated FastAPI paths.
      if (response.status === 404 && path === "/api/v1/news") {
        response = await fetch(API + path + "/", requestOptions);
      }
      let data = {};
      try { data = await response.json(); } catch {}
      if (!response.ok) throw new Error(data.message || data.detail || ("HTTP " + response.status + " · " + path));
      return data;
    }
    async function load() {
      if (!API || !initData()) { showStatus("Открой VORTEX через Telegram, чтобы загрузить новости."); return; }
      track.innerHTML = '<div class="vx-news-empty">Загрузка новостей…</div>';
      try {
        const data = await request("/api/v1/news");
        items = Array.isArray(data.items) ? data.items : [];
        admin = !!data.is_admin;
        render();
        showStatus("");
      } catch (error) {
        track.innerHTML = '<div class="vx-news-empty">Не удалось загрузить новости.</div>';
        showStatus(String(error.message || error));
      }
    }
    function closeModal(el) { el.hidden = true; }
    function openArticle(item) {
      $("#vx-news-dialog-body", view).innerHTML = `
        ${item.cover_url ? `<img class="vx-news-article-cover" src="${esc(item.cover_url)}" alt="">` : ""}
        <div class="vx-news-kicker">VORTEX / NEWS</div><div class="vx-news-date">${esc(date(item.created_at))}</div><h2 id="vx-news-dialog-title">${esc(item.title)}</h2><div class="vx-news-article-text"></div>`;
      $(".vx-news-article-text", view).textContent = item.content;
      modal.hidden = false;
    }
    track.addEventListener("click", event => {
      const edit = event.target.closest("[data-edit]");
      const del = event.target.closest("[data-delete]");
      if (edit) { event.stopPropagation(); startEdit(Number(edit.dataset.edit)); return; }
      if (del) { event.stopPropagation(); removeNews(Number(del.dataset.delete)); return; }
      const card = event.target.closest("[data-news-id]");
      if (card) { const item = items.find(x => Number(x.id) === Number(card.dataset.newsId)); if (item) openArticle(item); }
    });
    function startEdit(id=null) {
      editing = id;
      const item = id ? items.find(x => Number(x.id) === id) : null;
      $("#vx-news-editor-title", view).textContent = item ? "РЕДАКТИРОВАТЬ НОВОСТЬ" : "НОВАЯ ПУБЛИКАЦИЯ";
      $("#vx-news-title", view).value = item?.title || "";
      $("#vx-news-content", view).value = item?.content || "";
      $("#vx-news-cover", view).value = item?.cover_url || "";
      $(".vx-news-save", view).textContent = item ? "СОХРАНИТЬ" : "ОПУБЛИКОВАТЬ";
      editor.hidden = false;
    }
    async function removeNews(id) {
      if (!confirm("Удалить эту новость?")) return;
      try { await request("/api/v1/news/"+id,{method:"DELETE"}); await load(); }
      catch (error) { showStatus(String(error.message || error)); }
    }
    $("#vx-news-create", view).addEventListener("click", () => startEdit());
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const payload = {title:$("#vx-news-title",view).value.trim(),content:$("#vx-news-content",view).value.trim(),cover_url:$("#vx-news-cover",view).value.trim() || null};
      const save = $(".vx-news-save", view);
      save.disabled = true;
      try {
        await request(editing ? "/api/v1/news/"+editing : "/api/v1/news", {method:editing?"PATCH":"POST",body:JSON.stringify(payload)});
        closeModal(editor); form.reset(); editing=null; await load();
      } catch (error) { showStatus(String(error.message || error)); }
      finally { save.disabled = false; }
    });
    $(".vx-news-close", view).addEventListener("click", () => closeModal(modal));
    $(".vx-news-cancel", view).addEventListener("click", () => closeModal(editor));
    [modal,editor].forEach(el => el.addEventListener("click", event => { if (event.target === el) closeModal(el); }));
    $("#vx-news-prev", view).addEventListener("click", () => track.scrollBy({left:-Math.max(260,track.clientWidth*.82),behavior:"smooth"}));
    $("#vx-news-next", view).addEventListener("click", () => track.scrollBy({left:Math.max(260,track.clientWidth*.82),behavior:"smooth"}));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once:true});
  else mount();
})();