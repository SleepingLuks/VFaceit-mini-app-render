(() => {
  "use strict";

  function installSettings() {
    const settingsView = document.getElementById("view-settings");
    const nav = document.querySelector("body > nav");
    const settingsButton = nav && nav.querySelector('[data-tab="settings"]');
    if (!settingsView || !settingsButton) return false;

    // Keep the existing site's native navigation handler. Only make the
    // Settings destination visible and ensure the admin tools live INSIDE it.
    settingsButton.hidden = false;
    settingsButton.style.setProperty("display", "flex", "important");
    settingsButton.style.setProperty("visibility", "visible", "important");
    settingsButton.setAttribute("aria-label", "Настройки");

    // The navigation has ten destinations; give every item one visible slot.
    nav.style.setProperty("grid-template-columns", "repeat(10,minmax(0,1fr))", "important");
    nav.style.setProperty("grid-auto-flow", "column", "important");
    nav.style.setProperty("overflow-x", "auto", "important");
    nav.style.setProperty("overflow-y", "hidden", "important");

    const panel = document.getElementById("vortex-admin-center")
      || document.getElementById("vortex-admin-settings-panel")
      || (document.getElementById("vortex-admin-frame") &&
          (document.getElementById("vortex-admin-frame").closest(".vortex-accordion-card")
           || document.getElementById("vortex-admin-frame").parentElement));
    if (!panel) return true;

    panel.id = "vortex-admin-center";
    panel.hidden = false;
    panel.style.setProperty("display", "block", "important");
    panel.style.setProperty("width", "100%", "important");
    panel.style.setProperty("margin", "22px 0 28px", "important");
    panel.style.setProperty("padding", "14px", "important");
    panel.style.setProperty("border", "1px solid rgba(174,139,235,.28)", "important");
    panel.style.setProperty("border-radius", "18px", "important");
    panel.style.setProperty("background", "linear-gradient(145deg,rgba(39,32,57,.72),rgba(24,21,36,.82))", "important");

    // Keep admin controls at the END of the Settings screen, after personal settings.
    if (panel.parentElement !== settingsView || settingsView.lastElementChild !== panel) {
      settingsView.appendChild(panel);
    }

    let heading = panel.querySelector(".vortex-admin-settings-head");
    if (!heading) {
      heading = document.createElement("div");
      heading.className = "vortex-admin-settings-head";
      heading.innerHTML = '<div><small>VORTEX CONTROL</small><h3>АДМИНИСТРАТИВНЫЕ ИНСТРУМЕНТЫ</h3><p>Игроки · ELO · наказания · матчи · экономика · Battle Pass · аудит</p></div><button type="button" id="vortex-admin-reload">ОБНОВИТЬ</button>';
      panel.insertBefore(heading, panel.firstChild);
    }

    const frame = panel.querySelector("#vortex-admin-frame");
    if (frame) {
      frame.title = "Административные инструменты VORTEX";
      frame.src = "./admin.html?embed=1&v=20261223-3";
      frame.style.setProperty("display", "block", "important");
      frame.style.setProperty("width", "100%", "important");
      frame.style.setProperty("height", "min(1500px, 78vh)", "important");
      frame.style.setProperty("min-height", "1050px", "important");
      frame.style.setProperty("border", "0", "important");
      frame.style.setProperty("border-radius", "12px", "important");
      frame.style.setProperty("background", "#100e19", "important");
    }

    const reload = panel.querySelector("#vortex-admin-reload");
    if (reload && frame && !reload.dataset.vortexBound) {
      reload.dataset.vortexBound = "1";
      reload.addEventListener("click", () => frame.contentWindow.location.reload());
    }
    return true;
  }

  function start() {
    if (installSettings()) return;
    let tries = 0;
    const retry = () => {
      if (installSettings() || ++tries >= 20) return;
      window.setTimeout(retry, 200);
    };
    retry();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();