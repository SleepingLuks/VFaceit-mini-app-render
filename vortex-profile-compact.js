(() => {
  "use strict";
  const root = document.getElementById("view-profile");
  if (!root || root.dataset.vortexCompactProfile === "1") return;
  root.dataset.vortexCompactProfile = "1";

  const setText = (node, value) => { if (node) node.textContent = value; };

  const enhanceSummary = section => {
    const summary = section.querySelector(".vortex-history-summary");
    if (!summary || summary.dataset.compact === "1") return;
    const items = [...summary.children];
    if (items.length < 8) return;
    const primary = document.createElement("div");
    primary.className = "vortex-compact-primary";
    const secondary = document.createElement("div");
    secondary.className = "vortex-compact-secondary";
    items.forEach((item, index) => (index < 4 ? primary : secondary).append(item));
    summary.replaceChildren(primary, secondary);
    summary.dataset.compact = "1";
  };

  const enhanceMaps = section => {
    const maps = section.querySelector(".vortex-history-maps");
    const grid = maps?.querySelector(".vortex-history-map-grid");
    if (!maps || !grid || maps.dataset.compact === "1") return;
    const heading = maps.querySelector(".vortex-history-subhead");
    if (!heading) return;
    const count = grid.children.length;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "vortex-compact-toggle vortex-compact-map-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.innerHTML = '<span>Статистика по картам <small>' + count + '</small></span><b>＋</b>';
    const panel = document.createElement("div");
    panel.className = "vortex-compact-panel";
    panel.hidden = true;
    panel.append(grid);
    heading.replaceWith(toggle);
    maps.append(panel);
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      setText(toggle.querySelector("b"), open ? "−" : "＋");
    });
    maps.dataset.compact = "1";
  };

  const enhanceMatches = section => {
    const list = section.querySelector(".vortex-history-list");
    if (!list) return;
    const cards = [...list.querySelectorAll(".vortex-history-card")];
    const signature = cards.map(card => card.getAttribute("data-match-id") || "").join("|");
    if (list.dataset.compactSignature === signature && (cards.length <= 3 || list.querySelector(".vortex-compact-more"))) return;
    list.dataset.compactSignature = signature;
    list.querySelectorAll(".vortex-compact-more").forEach(node => node.remove());
    cards.forEach((card, index) => { card.hidden = index >= 3; });
    if (cards.length <= 3) return;
    const more = document.createElement("button");
    more.type = "button";
    more.className = "vortex-compact-toggle vortex-compact-more";
    more.setAttribute("aria-expanded", "false");
    more.innerHTML = '<span>Показать все матчи <small>' + cards.length + '</small></span><b>＋</b>';
    list.append(more);
    more.addEventListener("click", () => {
      const open = more.getAttribute("aria-expanded") !== "true";
      more.setAttribute("aria-expanded", String(open));
      cards.forEach((card, index) => { card.hidden = !open && index >= 3; });
      const label = more.querySelector("span");
      if (label?.firstChild) label.firstChild.textContent = open ? "Свернуть список " : "Показать все матчи ";
      setText(more.querySelector("b"), open ? "−" : "＋");
    });
  };

  const enhance = () => {
    const section = document.getElementById("vortex-player-match-history");
    if (!section) return;
    enhanceSummary(section);
    enhanceMaps(section);
    enhanceMatches(section);
  };
  const observer = new MutationObserver(enhance);
  observer.observe(root, { childList: true, subtree: true });
  enhance();
})();
