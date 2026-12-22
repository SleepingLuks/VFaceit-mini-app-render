(() => {
  "use strict";

  function mountSettingsAdmin() {
    const main = document.querySelector("main#wrap") || document.querySelector("main");
    const settingsView = document.getElementById("view-settings");
    const settingsNav = document.querySelector('body > nav [data-tab="settings"]');
    if (!main || !settingsView || !settingsNav) return false;

    settingsNav.hidden = false;
    settingsNav.style.display = "flex";
    settingsNav.style.visibility = "visible";
    settingsNav.setAttribute("aria-label", "Настройки и административная панель");

    if (!settingsNav.dataset.vortexSettingsHandler) {
      settingsNav.dataset.vortexSettingsHandler = "1";
      settingsNav.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        Array.from(main.children).filter(node => node.classList && node.classList.contains("view"))
          .forEach(node => {
            const active = node === settingsView;
            node.hidden = !active;
            node.classList.toggle("active", active);
          });
        settingsNav.closest("nav").querySelectorAll("[data-tab]").forEach(button => {
          button.classList.toggle("active", button === settingsNav);
        });
        settingsView.hidden = false;
        settingsView.classList.add("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, true);
    }

    let panel = document.getElementById("vortex-admin-settings-panel");
    if (!panel) {
      const existingFrame = document.getElementById("vortex-admin-frame");
      panel = existingFrame
        ? (existingFrame.closest(".vortex-accordion-card") || existingFrame.parentElement)
        : null;
    }

    if (!panel) {
      panel = document.createElement("section");
      panel.innerHTML = [
        '<div class="vortex-admin-settings-head">',
        '<div><small>VORTEX CONTROL</small><h3>АДМИНИСТРАТИВНАЯ ПАНЕЛЬ</h3>',
        '<p>Игроки · ELO · матчи · отчёты · доступ · аудит · Battle Pass</p></div>',
        '<button type="button" id="vortex-admin-reload">ОБНОВИТЬ</button></div>',
        '<iframe id="vortex-admin-frame" title="Административная панель VORTEX" ',
        'src="./admin.html?embed=1&v=20261223-2" loading="lazy"></iframe>'
      ].join("");
    }

    panel.id = "vortex-admin-settings-panel";
    panel.style.cssText = "display:block!important;visibility:visible!important;opacity:1!important;margin:18px 0 28px;padding:14px;border:1px solid rgba(174,139,235,.28);border-radius:18px;background:linear-gradient(145deg,rgba(39,32,57,.72),rgba(24,21,36,.82));";
    const settingsHeading = settingsView.querySelector(".section-title");
    if (settingsHeading) {
      if (settingsHeading.nextElementSibling !== panel) settingsHeading.insertAdjacentElement("afterend", panel);
    } else if (panel.parentElement !== settingsView) {
      settingsView.insertBefore(panel, settingsView.firstChild);
    }

    const styleId = "vortex-admin-settings-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = [
        "#vortex-admin-settings-panel .vortex-admin-settings-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}",
        "#vortex-admin-settings-panel small{color:#b99af2;font-size:10px;letter-spacing:.16em;font-weight:900}",
        "#vortex-admin-settings-panel h3{margin:5px 0;font-size:15px;color:#f4edff}",
        "#vortex-admin-settings-panel p{margin:5px 0;color:#a99fbb;font-size:10px;line-height:1.5}",
        "#vortex-admin-settings-panel button{padding:9px 12px;border:1px solid #604b80;border-radius:10px;background:#302544;color:#f4edff;font-size:10px;font-weight:800}",
        "#vortex-admin-frame{display:block;width:100%;height:1050px;border:0;border-radius:12px;background:#100e19}",
        "@media(max-width:520px){#vortex-admin-frame{height:1200px}#vortex-admin-settings-panel{padding:9px!important}}"
      ].join("");
      document.head.appendChild(style);
    }

    const reload = document.getElementById("vortex-admin-reload");
    const frame = document.getElementById("vortex-admin-frame");
    if (reload && frame && !reload.dataset.vortexBound) {
      reload.dataset.vortexBound = "1";
      reload.addEventListener("click", () => frame.contentWindow.location.reload());
    }
    if (frame && !frame.dataset.vortexSource) {
      frame.src = "./admin.html?embed=1&v=20261223-2";
      frame.dataset.vortexSource = "1";
    }
    return true;
  }

  function start() {
    if (mountSettingsAdmin()) return;
    let attempts = 0;
    const retry = () => {
      attempts += 1;
      if (mountSettingsAdmin() || attempts >= 12) return;
      window.setTimeout(retry, 250);
    };
    retry();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
