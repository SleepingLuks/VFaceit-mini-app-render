(() => {
  "use strict";
  const root = document.getElementById("view-profile");
  const list = document.getElementById("profile-ratings-list");
  if (!root || !list || list.dataset.vortexModeSwitcher === "1") return;
  list.dataset.vortexModeSwitcher = "1";

  const directRows = () => [...list.children].filter(node => node.classList?.contains("profile-rating-row"));
  const modeIcon = name => {
    const value = name.toLowerCase();
    if (value.includes("резн") || value.includes("melee")) return "⚔";
    if (value.includes("bomb") || value.includes("бомб") || value.includes("×4") || value.includes("×5")) return "◈";
    if (value.includes("compact")) return "⌖";
    return "◇";
  };
  const modeName = row => {
    const node = row.querySelector(".profile-rating-name");
    if (!node) return "Режим";
    const textNode = [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    return (textNode?.textContent || node.textContent).trim().replace(/\s+/g, " ");
  };
  const eloValue = row => row.querySelector(".profile-rating-elo")?.textContent.trim().replace(/\s+/g, " ").replace(/\s*ELO$/i, "") || "—";

  const render = () => {
    if (list.querySelector(":scope > .vortex-rating-switcher")) return;
    const rows = directRows();
    if (!rows.length) return;

    const shell = document.createElement("div");
    shell.className = "vortex-rating-switcher";
    const rail = document.createElement("div");
    rail.className = "vortex-rating-rail";
    rail.setAttribute("role", "tablist");
    rail.setAttribute("aria-label", "Режимы рейтинга");
    const details = document.createElement("div");
    details.className = "vortex-rating-details";

    let active = 0;
    const buttons = [];
    rows.forEach((row, index) => {
      const name = modeName(row);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vortex-rating-mode";
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(index === active));
      button.setAttribute("aria-label", "Выбрать режим " + name);
      button.innerHTML = '<span class="vortex-rating-mode-icon" aria-hidden="true">' + modeIcon(name) + '</span><span class="vortex-rating-mode-copy"><strong></strong><small></small></span>';
      const strong = button.querySelector("strong");
      if (strong) strong.textContent = name;
      const small = button.querySelector("small");
      if (small) small.textContent = eloValue(row) + " ELO";
      button.addEventListener("click", () => select(index, true));
      buttons.push(button);
      rail.append(button);
      row.hidden = index !== active;
      details.append(row);
    });

    function select(index, scroll) {
      active = index;
      rows.forEach((row, rowIndex) => { row.hidden = rowIndex !== active; });
      buttons.forEach((button, buttonIndex) => {
        const selected = buttonIndex === active;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-selected", String(selected));
        button.tabIndex = selected ? 0 : -1;
      });
      if (scroll) buttons[index].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }

    shell.append(rail, details);
    list.replaceChildren(shell);
    select(active, false);
  };

  const observer = new MutationObserver(() => {
    if (!list.querySelector(":scope > .vortex-rating-switcher")) render();
  });
  observer.observe(list, { childList: true });
  render();
})();
