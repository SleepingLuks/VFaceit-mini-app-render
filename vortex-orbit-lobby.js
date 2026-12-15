(() => {
  "use strict";
  const init = () => {
    const screen = document.getElementById("view-lobby");
    if (!screen || screen.dataset.vortexModeReady === "1") return;
    screen.dataset.vortexModeReady = "1";
    const labels = {
      "4v4": "4×4 BOMB",
      "5v5": "5×5 BOMB",
      "1v1": "1×1 DUEL",
      "melee1v1": "РЕЗНЯ 1×1",
      "melee2v2": "РЕЗНЯ 2×2"
    };
    const cards = Array.from(screen.querySelectorAll("[data-vortex-mode]"));
    const choice = screen.querySelector("#vortex-mode-choice");
    const confirm = screen.querySelector("#vortex-mode-confirm");
    const toast = screen.querySelector("#vortex-mode-toast");
    let selected = null;
    let toastTimer = 0;
    cards.forEach(card => card.addEventListener("click", () => {
      cards.forEach(item => {
        const active = item === card;
        item.classList.toggle("selected", active);
        item.setAttribute("aria-pressed", String(active));
      });
      selected = card.dataset.vortexMode;
      if (choice) choice.textContent = labels[selected] || selected;
    }));
    confirm?.addEventListener("click", () => {
      if (toast) {
        toast.textContent = selected ? "Выбран режим: " + labels[selected] + " · Демо" : "Сначала выбери режим";
        toast.classList.add("show");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2400);
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();