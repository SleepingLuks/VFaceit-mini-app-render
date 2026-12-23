(() => {
  "use strict";

  async function installSettings() {
    const settingsView = document.getElementById("view-settings");
    const nav = document.querySelector("body > nav");
    const settingsButton = nav && nav.querySelector('[data-tab="settings"]');
    if (!settingsView || !settingsButton) return false;

    settingsButton.hidden = false;
    settingsButton.style.setProperty("display", "flex", "important");
    settingsButton.style.setProperty("visibility", "visible", "important");
    settingsButton.setAttribute("aria-label", "Настройки");

    const panel = document.getElementById("vortex-admin-center")
      || document.getElementById("vortex-admin-settings-panel")
      || (document.getElementById("vortex-admin-frame") &&
          (document.getElementById("vortex-admin-frame").closest(".vortex-accordion-card")
           || document.getElementById("vortex-admin-frame").parentElement));
    if (!panel) return true;

    panel.id = "vortex-admin-center";
    panel.hidden = true;
    panel.style.setProperty("display", "none", "important");

    if (panel.dataset.vortexAdminCheck === "pending" || panel.dataset.vortexAdminCheck === "done") return true;
    panel.dataset.vortexAdminCheck = "pending";

    const apiBase = String(window.FACEIT_API_BASE || "").replace(/\\/+$/, "");
    if (!apiBase) {
      panel.dataset.vortexAdminCheck = "done";
      return true;
    }

    try {
      // The API is authoritative: a hidden UI is only an extra layer, not access control.
      const response = await fetch(apiBase + "/api/v1/admin/status", {
        credentials: "include",
        cache: "no-store",
        headers: {"Accept": "application/json"}
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.is_admin !== true) {
        panel.dataset.vortexAdminCheck = "done";
        return true;
      }

      panel.hidden = false;
      panel.style.setProperty("display", "block", "important");
      panel.style.setProperty("width", "100%", "important");
      panel.style.setProperty("margin", "22px 0 28px", "important");
      panel.style.setProperty("padding", "14px", "important");
      panel.style.setProperty("border", "1px solid rgba(174,139,235,.28)", "important");
      panel.style.setProperty("border-radius", "18px", "important");
      panel.style.setProperty("background", "linear-gradient(145deg,rgba(39,32,57,.72),rgba(24,21,36,.82))", "important");

      if (panel.parentElement !== settingsView || settingsView.lastElementChild !== panel) settingsView.appendChild(panel);

      let heading = panel.querySelector(".vortex-admin-settings-head");
      if (!heading) {
        heading = document.createElement("div");
        heading.className = "vortex-admin-settings-head";
        heading.innerHTML = '<div><small>РАЗДЕЛ ДЛЯ АДМИНИСТРАТОРОВ</small><h3>УПРАВЛЕНИЕ ПРОЕКТОМ VORTEX</h3><p>Игроки и рейтинг · матчи и проверка результатов · доступ · экономика · Battle Pass · журнал действий</p></div><button type="button" id="vortex-admin-reload">ОБНОВИТЬ ДАННЫЕ</button>';
        panel.insertBefore(heading, panel.firstChild);
      }

      const frame = panel.querySelector("#vortex-admin-frame");
      if (frame) {
        frame.title = "Административные инструменты VORTEX";
        frame.src = "./admin.html?embed=1&v=20261224-nav1";
        frame.style.setProperty("display", "block", "important");
        frame.style.setProperty("width", "100%", "important");
        frame.style.setProperty("height", "min(1900px, 84vh)", "important");
        frame.style.setProperty("min-height", "1900px", "important");
        frame.style.setProperty("border", "0", "important");
        frame.style.setProperty("border-radius", "12px", "important");
        frame.style.setProperty("background", "#100e19", "important");
      }

      const reload = panel.querySelector("#vortex-admin-reload");
      if (reload && frame && !reload.dataset.vortexBound) {
        reload.dataset.vortexBound = "1";
        reload.addEventListener("click", () => frame.contentWindow.location.reload());
      }
    } catch (_) {
      // Fail closed: do not expose admin UI when the server check cannot be completed.
      panel.hidden = true;
      panel.style.setProperty("display", "none", "important");
    }
    panel.dataset.vortexAdminCheck = "done";
    return true;
  }

  function start() {
    let tries = 0;
    const retry = () => {
      Promise.resolve(installSettings()).then(ready => {
        if (ready || ++tries >= 20) return;
        window.setTimeout(retry, 200);
      });
    };
    retry();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();