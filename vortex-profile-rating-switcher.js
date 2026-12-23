(() => {
  "use strict";

  const modeIcon = name => {
    const value = String(name || "").toLowerCase();
    if (value.includes("резн") || value.includes("melee")) return "⚔";
    if (value.includes("bomb") || value.includes("бомб") || value.includes("×4") || value.includes("×5")) return "◈";
    if (value.includes("compact") || value.includes("компакт")) return "⌖";
    return "◇";
  };

  const modeName = row => {
    const node = row.querySelector(".profile-rating-name");
    if (!node) return row.dataset.modeLabel || row.dataset.mode || "Режим";
    const textNode = [...node.childNodes].find(child =>
      child.nodeType === Node.TEXT_NODE && child.textContent.trim()
    );
    return (textNode?.textContent || node.textContent).trim().replace(/\s+/g, " ");
  };

  const eloValue = row =>
    row.querySelector(".profile-rating-elo")?.textContent.trim()
      .replace(/\s+/g, " ").replace(/\s*ELO$/i, "") || "—";

  function enhanceRow(row) {
    if (row.dataset.vortexCoreEnhanced === "1") return;
    const main = row.querySelector(".profile-rating-main");
    const side = row.querySelector(".profile-rating-side");
    const elo = row.querySelector(".profile-rating-elo");
    const stats = row.querySelector(".profile-rating-stats");
    if (!elo || !stats) return;

    const heading = row.querySelector(".profile-rating-heading");
    const winring = row.querySelector(".profile-mode-winring");
    const ring = document.createElement("div");
    ring.className = "ring vortex-rating-elo-ring";
    ring.style.setProperty("--rs", "68px");
    ring.style.setProperty("--rt", "5px");
    ring.style.setProperty("--lc", "#a77be5");
    ring.style.setProperty("--lcr", "167,126,231");
    ring.style.setProperty("--s", "180deg");
    ring.style.setProperty("--a", "300deg");
    ring.style.setProperty("--e", "3deg");

    ["disc", "track", "arcglow", "arc"].forEach(name => {
      const layer = document.createElement("span");
      layer.className = name;
      ring.append(layer);
    });
    const center = document.createElement("span");
    center.className = "vortex-rating-ring-center";
    const centerValue = document.createElement("strong");
    const centerLabel = document.createElement("small");
    centerLabel.textContent = "ELO";
    center.append(centerValue, centerLabel);
    ring.append(center);

    const layout = document.createElement("div");
    layout.className = "vortex-rating-core-layout";
    const ringWrap = document.createElement("div");
    ringWrap.className = "vortex-rating-core-ring-wrap";
    ringWrap.append(ring);

    const data = document.createElement("div");
    data.className = "vortex-rating-core-data";
    if (heading) {
      heading.classList.add("vortex-rating-core-heading");
      data.append(heading);
    }
    const metricGrid = document.createElement("div");
    metricGrid.className = "vortex-rating-core-metrics";
    metricGrid.append(stats);

    const winrate = document.createElement("div");
    winrate.className = "vortex-rating-core-winrate";
    const winrateValue = document.createElement("strong");
    const winrateLabel = document.createElement("small");
    winrateLabel.textContent = "WIN RATE";
    winrate.append(winrateValue, winrateLabel);
    metricGrid.append(winrate);
    data.append(metricGrid);
    layout.append(ringWrap, data);
    row.append(layout);

    elo.classList.add("vortex-rating-source-elo");
    main?.classList.add("vortex-rating-source-main");
    side?.classList.add("vortex-rating-source-side");

    const sync = () => {
      const nextElo = eloValue(row);
      if (centerValue.textContent !== nextElo) centerValue.textContent = nextElo;

      const rate = winring?.querySelector("strong")?.textContent.trim() || "—";
      if (winrateValue.textContent !== rate) winrateValue.textContent = rate;

      const numericRate = Number.parseFloat(rate.replace(",", "."));
      if (Number.isFinite(numericRate)) {
        const nextAngle = (180 + Math.max(0, Math.min(100, numericRate)) * 1.8) + "deg";
        if (ring.style.getPropertyValue("--a") !== nextAngle) {
          ring.style.setProperty("--a", nextAngle);
        }
      }
    };
    sync();
    new MutationObserver(sync).observe(row, {
      childList: true, subtree: true, characterData: true, attributes: true
    });
    row.dataset.vortexCoreEnhanced = "1";
  }

  function boot() {
    const root = document.getElementById("view-profile");
    const list = document.getElementById("profile-ratings-list");
    if (!root || !list || list.dataset.vortexModeSwitcher === "1") return false;
    list.dataset.vortexModeSwitcher = "1";

    const isRetiredMode = row => {
      const key = String(row.dataset.mode || row.dataset.modeLabel || "").toLowerCase();
      const name = modeName(row).toLowerCase();
      return key === "melee1v1" ||
        /резня\s*1\s*[×x]\s*1|melee\s*1\s*[×x]\s*1|melee\s*1\s*v\s*1/.test(name);
    };

    const rowsInList = () => {
      const direct = [...list.children].filter(node => node.classList?.contains("profile-rating-row"));
      const rows = direct.length ? direct : [...list.querySelectorAll(".profile-rating-row")];
      return rows.filter(row => !isRetiredMode(row));
    };

    const requiredModes = [
    ["1v1", "Компакт 1×1"],
    ["4v4", "Бомба 4×4"],
    ["5v5", "Бомба 5×5"],
    ["melee2v2", "Резня 2×2"]
  ];
  function ensureRequiredModes(rows) {
    const allRows = rowsInList();
    requiredModes.forEach(([key, label]) => {
      const matches = allRows.filter(row => String(row.dataset.mode || "").toLowerCase() === key);
      if (matches.some(row => row.dataset.vortexDefaultRating !== "1")) {
        matches.filter(row => row.dataset.vortexDefaultRating === "1").forEach(row => row.remove());
        return;
      }
      if (matches.length) return;
      const row = document.createElement("article");
      row.className = "profile-rating-row vortex-rating-default-row";
      row.dataset.vortexDefaultRating = "1";
      row.dataset.mode = key;
      row.dataset.modeLabel = label;
      const heading = document.createElement("div");
      heading.className = "profile-rating-heading";
      const name = document.createElement("strong");
      name.className = "profile-rating-name";
      name.textContent = label;
      heading.append(name);
      const elo = document.createElement("strong");
      elo.className = "profile-rating-elo";
      elo.textContent = "1 000 ELO";
      const stats = document.createElement("div");
      stats.className = "profile-rating-stats";
      [["0","ПОБЕДЫ"],["0","ПОРАЖЕНИЯ"],["0","МАТЧИ"]].forEach(([value,label]) => {
        const cell = document.createElement("div");
        cell.className = "profile-rating-stat";
        const number = document.createElement("b");
        number.textContent = value;
        const caption = document.createElement("small");
        caption.textContent = label;
        cell.append(number,caption);
        stats.append(cell);
      });
      const winring = document.createElement("div");
      winring.className = "profile-mode-winring";
      const rate = document.createElement("strong");
      rate.textContent = "0%";
      winring.append(rate);
      row.append(heading,elo,stats,winring);
      list.append(row);
    });
    return rowsInList();
  }

  const render = () => {
      let rows = rowsInList();
      rows = ensureRequiredModes(rows);
      if (!rows.length) return;
      const currentShell = list.querySelector(":scope > .vortex-rating-switcher");
      if (currentShell && rows.every(row => currentShell.contains(row))) return;

      const shell = document.createElement("div");
      shell.className = "vortex-rating-switcher";
      const rail = document.createElement("div");
      rail.className = "vortex-rating-rail";
      rail.setAttribute("role", "tablist");
      rail.setAttribute("aria-label", "Режимы рейтинга");
      const details = document.createElement("div");
      details.className = "vortex-rating-details";
      const buttons = [];
      let active = 0;

      rows.forEach((row, index) => {
        const name = modeName(row);
        enhanceRow(row);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "vortex-rating-mode";
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", String(index === active));
        button.setAttribute("aria-label", "Выбрать режим " + name);
        const icon = document.createElement("span");
        icon.className = "vortex-rating-mode-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = modeIcon(name);
        const copy = document.createElement("span");
        copy.className = "vortex-rating-mode-copy";
        const title = document.createElement("strong");
        title.textContent = name;
        const elo = document.createElement("small");
        elo.textContent = eloValue(row) + " ELO";
        copy.append(title, elo);
        button.append(icon, copy);
        button.addEventListener("click", () => select(index, true));
        buttons.push(button);
        rail.append(button);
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
        if (scroll) buttons[index]?.scrollIntoView({
          behavior: "smooth", block: "nearest", inline: "nearest"
        });
      }

      shell.append(rail, details);
      list.replaceChildren(shell);
      select(active, false);

      const count = root.querySelector(".profile-ratings-title > span");
      if (count) count.textContent = rows.length + " MODES";
    };

    const observer = new MutationObserver(() => {
      if (!list.querySelector(":scope > .vortex-rating-switcher") ||
          !list.querySelector(".vortex-rating-details > .profile-rating-row")) render();
    });
    observer.observe(list, { childList: true, subtree: true });
    render();
    return true;
  }

  if (!boot()) {
    const startupObserver = new MutationObserver(() => {
      if (boot()) startupObserver.disconnect();
    });
    startupObserver.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => {
      if (boot()) startupObserver.disconnect();
    }, { once: true });
  }
})();