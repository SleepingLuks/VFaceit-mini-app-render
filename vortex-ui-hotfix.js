(function () {
  'use strict';

  function showTab(tab) {
    const target = document.getElementById('view-' + tab);
    if (!target) return false;
    document.querySelectorAll('main#wrap .view').forEach(function (view) {
      view.hidden = view !== target;
      view.classList.toggle('active', view === target);
    });
    document.querySelectorAll('nav [data-tab]').forEach(function (button) {
      const active = button.dataset.tab === tab;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
  }

  document.addEventListener('click', function (event) {
    const navButton = event.target.closest && event.target.closest('nav [data-tab]');
    if (navButton && (navButton.dataset.tab === 'settings' || navButton.dataset.tab === 'lobby')) {
      if (showTab(navButton.dataset.tab)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      return;
    }

    const modeCard = event.target.closest && event.target.closest('#view-lobby [data-vortex-mode]');
    if (!modeCard) return;
    const lobby = document.getElementById('view-lobby');
    if (!lobby) return;
    const mode = modeCard.dataset.vortexMode;
    lobby.querySelectorAll('[data-vortex-mode]').forEach(function (card) {
      const selected = card === modeCard;
      card.classList.toggle('selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });
    window.VORTEX_SELECTED_MODE = mode;
    const labels = {
      '4v4': '4×4 BOMB',
      '5v5': '5×5 BOMB',
      '1v1': '1×1 DUEL',
      'melee1v1': 'РЕЗНЯ 1×1',
      'melee2v2': 'РЕЗНЯ 2×2'
    };
    const choice = document.getElementById('vortex-mode-choice');
    if (choice) choice.textContent = 'Выбран режим ' + (labels[mode] || mode);
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    const settings = document.querySelector('nav [data-tab="settings"]');
    if (settings) {
      settings.style.display = 'flex';
      settings.style.visibility = 'visible';
      settings.style.opacity = '1';
    }
  });
})();