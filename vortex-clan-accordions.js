/* VORTEX Control Center — compact collapsible clan sections. */
(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const clean = value => String(value || "").replace(/\s+/g, " ").trim();
  const wrappers = new Map();

  function titleFor(element, fallback) {
    const heading = element.querySelector("h1,h2,h3,h4,.players-preview-head strong,.section-title strong,strong");
    const text = clean(heading?.textContent);
    return text && text.length <= 90 ? text : fallback;
  }

  function wrap(element, key, label) {
    if (!element || element.dataset.vcaWrapped === "1") return wrappers.get(key);
    const details = document.createElement("details");
    details.className = "vca-accordion";
    details.dataset.vcaKey = key;
    const summary = document.createElement("summary");
    summary.className = "vca-accordion-summary";
    summary.textContent = titleFor(element, label);
    const body = document.createElement("div");
    body.className = "vca-accordion-body";
    const parent = element.parentNode;
    if (!parent) return null;
    parent.insertBefore(details, element);
    details.append(summary, body);
    body.append(element);
    element.dataset.vcaWrapped = "1";
    wrappers.set(key, details);
    return details;
  }

  function wrapPlaceholderChildren(placeholder) {
    if (!placeholder) return;
    Array.from(placeholder.children).forEach((element, index) => {
      if (element.matches("script,style") || element.dataset.vcaWrapped === "1") return;
      const className = typeof element.className === "string" ? element.className : "";
      const fallback = /invitation/i.test(className) ? "ПРИГЛАШЕНИЯ"
        : /application/i.test(className) ? "ЗАЯВКИ"
        : /clan/i.test(className) ? "МОЙ КЛАН"
        : "РАЗДЕЛ КЛАНА";
      const key = "placeholder-" + (element.id || className.split(" ")[0] || index);
      wrap(element, key, fallback);
    });
  }

  function apply() {
    const page = $("#players-subpage");
    const title = clean($("#players-page-title")?.textContent).toLocaleUpperCase("ru");
    const isClanPage = (title.includes("КЛАН") || title.includes("CLAN")) && page && !page.hidden;
    const placeholder = $("#players-placeholder");
    if (isClanPage) {
      wrap($("#vortex-clan-wars"), "wars", "КЛАНОВЫЕ МАТЧИ");
      wrap($("#clan-rating-panel"), "rating", "КЛАНОВЫЙ РЕЙТИНГ");
      wrap($("#vortex-clan-directory"), "directory", "НАЙТИ СОПЕРНИКА");
      wrapPlaceholderChildren(placeholder);
    }
    for (const [key, details] of wrappers) {
      const inner = details.querySelector("[data-vca-wrapped='1']");
      details.hidden = !isClanPage || Boolean(inner?.hidden);
    }
  }

  function init() {
    const page = $("#players-subpage");
    const placeholder = $("#players-placeholder");
    if (!page || !placeholder || page.dataset.vcaReady) return;
    page.dataset.vcaReady = "1";
    const observer = new MutationObserver(apply);
    observer.observe(page, {childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
    observer.observe(placeholder, {childList:true,subtree:true,characterData:true});
    const title = $("#players-page-title");
    if (title) observer.observe(title, {childList:true,subtree:true,characterData:true});
    apply();
    [0,100,300,800,1500].forEach(delay => setTimeout(apply, delay));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
