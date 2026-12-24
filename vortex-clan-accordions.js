/* VORTEX Control Center — compact collapsible clan sections. */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const clean = value => String(value || "").replace(/\s+/g, " ").trim();
  const wrappers = new Map();
  let scheduled = false;

  function titleFor(element, fallback) {
    const heading = element.querySelector(
      "h1,h2,h3,h4,.players-preview-head strong,.section-title strong,strong"
    );
    const text = clean(heading?.textContent);
    return text && text.length <= 90 ? text : fallback;
  }

  function wrap(element, key, label) {
    if (!element || !element.parentNode) return null;
    if (element.matches(".vca-accordion") || element.closest(".vca-accordion")) return null;
    if (element.dataset.vcaWrapped === "1") return wrappers.get(key) || null;

    const details = document.createElement("details");
    details.className = "vca-accordion";
    details.dataset.vcaKey = key;

    const summary = document.createElement("summary");
    summary.className = "vca-accordion-summary";
    summary.textContent = titleFor(element, label);

    const body = document.createElement("div");
    body.className = "vca-accordion-body";

    const parent = element.parentNode;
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
      if (element.matches("script,style,.vca-accordion,.vcc-clan-root") || element.dataset.vcaWrapped === "1") return;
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
    // The unified Clan Center owns section navigation and panel placement.
    if (document.body.classList.contains("vcc-clan-active")) return;
    const page = $("#players-subpage");
    const title = clean($("#players-page-title")?.textContent).toLocaleUpperCase("ru");
    const isClanPage = Boolean((title.includes("КЛАН") || title.includes("CLAN")) && page && !page.hidden);

    if (isClanPage) {
      wrap($("#vortex-clan-wars"), "wars", "КЛАНОВЫЕ МАТЧИ");
      wrap($("#clan-rating-panel"), "rating", "КЛАНОВЫЙ РЕЙТИНГ");
      wrap($("#vortex-clan-directory"), "directory", "НАЙТИ СОПЕРНИКА");
      wrapPlaceholderChildren($("#players-placeholder"));
    }

    for (const [key, details] of wrappers) {
      if (!details.isConnected) {
        wrappers.delete(key);
        continue;
      }
      const shouldHide = !isClanPage;
      if (details.hidden !== shouldHide) details.hidden = shouldHide;
    }
  }

  function scheduleApply() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      apply();
    });
  }

  function init() {
    const page = $("#players-subpage");
    const placeholder = $("#players-placeholder");
    if (!page || !placeholder || page.dataset.vcaReady === "1") return;
    page.dataset.vcaReady = "1";

    // Observe only the inputs that can change clan visibility or add clan sections.
    // Watching the entire page subtree caused unnecessary observer churn during renders.
    const pageObserver = new MutationObserver(scheduleApply);
    pageObserver.observe(page, { attributes: true, attributeFilter: ["hidden"] });

    const placeholderObserver = new MutationObserver(scheduleApply);
    placeholderObserver.observe(placeholder, { childList: true });

    const title = $("#players-page-title");
    if (title) {
      const titleObserver = new MutationObserver(scheduleApply);
      titleObserver.observe(title, { childList: true, characterData: true, subtree: true });
    }

    apply();
    [100, 350, 900].forEach(delay => setTimeout(scheduleApply, delay));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
