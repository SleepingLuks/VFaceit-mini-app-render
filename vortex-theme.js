(() => {
  "use strict";
  const KEY = "vortex.faceit.theme.v1";
  const PRESETS = [
    ["Фиолетовый", "#8b5cf6"], ["Синий", "#4388ff"],
    ["Бирюзовый", "#22b8a6"], ["Зелёный", "#46b978"],
    ["Красный", "#ed536b"], ["Розовый", "#e46ab7"],
    ["Оранжевый", "#e58a42"], ["Золотой", "#c9a34f"]
  ];
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  function rgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m ? m.slice(1).map(v => parseInt(v, 16)) : [139, 92, 246];
  }
  function mix(a, b, t) { return a.map((v, i) => Math.round(v * (1 - t) + b[i] * t)); }
  function rgba(a, alpha) { return "rgba(" + a.join(",") + "," + alpha + ")"; }
  function valid(value) { return /^#[0-9a-f]{6}$/i.test(value || ""); }
  function apply(color, save) {
    if (!valid(color)) color = PRESETS[0][1];
    const accent = rgb(color);
    const dark = mix([18, 16, 31], accent, .12);
    const panel = mix([30, 27, 48], accent, .13);
    const line = mix([125, 105, 195], accent, .36);
    const root = document.documentElement;
    root.style.setProperty("--vortex-accent", color);
    root.style.setProperty("--vortex-accent-rgb", accent.join(","));
    root.style.setProperty("--violet", color);
    root.style.setProperty("--lc", color);
    root.style.setProperty("--lcr", accent.join(","));
    root.style.setProperty("--bg", "rgb(" + dark.join(",") + ")");
    root.style.setProperty("--panel", rgba(panel, .78));
    root.style.setProperty("--line", rgba(line, .34));
    root.style.setProperty("--vortex-accent-soft", rgba(accent, .16));
    root.style.setProperty("--vortex-accent-border", rgba(accent, .42));
    root.style.setProperty("--vortex-accent-glow", rgba(accent, .24));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "rgb(" + dark.join(",") + ")");
    if (save) {
      try { localStorage.setItem(KEY, color); } catch (_) {}
    }
    const picker = document.getElementById("vortex-theme-color");
    if (picker && picker.value.toLowerCase() !== color.toLowerCase()) picker.value = color;
    document.querySelectorAll("[data-vortex-theme-color]").forEach(button => {
      const active = button.dataset.vortexThemeColor.toLowerCase() === color.toLowerCase();
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const value = document.getElementById("vortex-theme-value");
    if (value) value.textContent = color.toUpperCase();
  }
  function mount() {
    const settings = document.getElementById("view-settings");
    if (!settings || document.getElementById("vortex-theme-panel")) return;
    const language = settings.querySelector(".language-card");
    if (!language) return;
    const panel = document.createElement("section");
    panel.className = "vortex-theme-panel";
    panel.id = "vortex-theme-panel";
    panel.innerHTML =
      '<div class="vortex-theme-head"><div><strong>ЦВЕТ ИНТЕРФЕЙСА</strong><small>Настрой акцент всего VORTEX FACEIT</small></div><span id="vortex-theme-value">#8B5CF6</span></div>' +
      '<div class="vortex-theme-presets" aria-label="Готовые цвета">' +
      PRESETS.map(([name, color]) => '<button type="button" class="vortex-theme-swatch" data-vortex-theme-color="' + color + '" aria-label="' + name + '" title="' + name + '"><i></i><span>' + name + '</span></button>').join("") +
      '</div>' +
      '<label class="vortex-theme-custom" for="vortex-theme-color"><span><b>СВОЙ ЦВЕТ</b><small>Выбери любой оттенок</small></span><input id="vortex-theme-color" type="color" value="#8b5cf6" aria-label="Свой цвет интерфейса"></label>' +
      '<button type="button" class="vortex-theme-reset" id="vortex-theme-reset">СБРОСИТЬ ЦВЕТ</button>' +
      '<p class="vortex-theme-note">Настройка сохраняется на этом устройстве.</p>';
    language.insertAdjacentElement("afterend", panel);
    panel.addEventListener("click", event => {
      const button = event.target.closest("[data-vortex-theme-color]");
      if (button) apply(button.dataset.vortexThemeColor, true);
      if (event.target.closest("#vortex-theme-reset")) apply(PRESETS[0][1], true);
    });
    panel.querySelector("#vortex-theme-color").addEventListener("input", event => apply(event.target.value, true));
    let saved = "";
    try { saved = localStorage.getItem(KEY) || ""; } catch (_) {}
    apply(valid(saved) ? saved : PRESETS[0][1], false);
  }
  function boot() {
    let saved = "";
    try { saved = localStorage.getItem(KEY) || ""; } catch (_) {}
    apply(valid(saved) ? saved : PRESETS[0][1], false);
    mount();
    const settings = document.getElementById("view-settings");
    if (settings) new MutationObserver(mount).observe(settings, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", mount, { once: true });
    window.addEventListener("storage", event => { if (event.key === KEY && valid(event.newValue)) apply(event.newValue, false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();