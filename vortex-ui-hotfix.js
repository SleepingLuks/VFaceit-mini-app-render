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

    if (tab === 'matches') {
      const lobbyPage = document.getElementById('matches-lobby-page');
      const historyPage = document.getElementById('matches-history-page');
      if (lobbyPage) lobbyPage.hidden = false;
      if (historyPage) historyPage.hidden = true;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
  }

  const modeLabels = {
    '4v4': '4×4 BOMB',
    '5v5': '5×5 BOMB',
    '1v1': '1×1 DUEL',
    'melee1v1': 'РЕЗНЯ 1×1',
    'melee2v2': 'РЕЗНЯ 2×2'
  };

  document.addEventListener('click', function (event) {
    const target = event.target;
    if (!target || !target.closest) return;

    const navButton = target.closest('nav [data-tab]');
    if (navButton && (navButton.dataset.tab === 'settings' || navButton.dataset.tab === 'lobby')) {
      if (showTab(navButton.dataset.tab)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    const confirm = target.closest('#vortex-mode-confirm');
    if (confirm) {
      const lobby = document.getElementById('view-lobby');
      const selectedCard = lobby && lobby.querySelector('[data-vortex-mode].selected');
      const mode = window.VORTEX_SELECTED_MODE || selectedCard?.dataset.vortexMode;
      const toast = document.getElementById('vortex-mode-toast');

      if (!mode || !modeLabels[mode]) {
        if (toast) {
          toast.textContent = 'Сначала выбери режим';
          toast.classList.add('show');
          window.setTimeout(function () { toast.classList.remove('show'); }, 2200);
        }
      } else {
        window.VORTEX_SELECTED_MODE = mode;
        const title = document.getElementById('match-lobby-title');
        const selected = document.getElementById('match-selected-mode');
        if (title) title.textContent = 'ТВОЯ КОМАНДА';
        if (selected) selected.textContent = modeLabels[mode];
        showTab('matches');
      }

      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const backButton = target.closest('#match-mode-back');
    if (backButton) {
      showTab('lobby');
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const modeCard = target.closest('#view-lobby [data-vortex-mode]');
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
    const choice = document.getElementById('vortex-mode-choice');
    if (choice) choice.textContent = 'Выбран режим ' + (modeLabels[mode] || mode);
  }, true);

  function restoreSettingsNavigation() {
    const settings = document.querySelector('nav [data-tab="settings"]');
    const nav = settings && settings.parentElement;
    if (nav) {
      nav.style.setProperty('grid-template-columns', 'repeat(8, minmax(0, 1fr))', 'important');
      nav.style.setProperty('grid-auto-flow', 'row', 'important');
      settings.style.setProperty('display', 'flex', 'important');
      settings.style.setProperty('visibility', 'visible', 'important');
      settings.style.setProperty('opacity', '1', 'important');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', restoreSettingsNavigation, { once: true });
  } else {
    restoreSettingsNavigation();
  }
})();