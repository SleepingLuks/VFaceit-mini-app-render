(function () {
  'use strict';

  function syncActiveNavigation() {
    const visibleView = Array.from(document.querySelectorAll('main#wrap .view'))
      .find(function (view) { return !view.hidden; });
    if (!visibleView) return;
    const viewName = (visibleView.id || '').replace(/^view-/, '');
    // The live match room is rendered inside the lobby view, while the
    // match centre can also be opened as a separate view. Both belong to Lobby.
    const activeTab = (viewName === 'matches' || viewName === 'lobby') ? 'lobby' : viewName;
    document.querySelectorAll('nav [data-tab]').forEach(function (button) {
      const active = button.dataset.tab === activeTab;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function showTab(tab) {
    const target = document.getElementById('view-' + tab);
    if (!target) return false;

    document.querySelectorAll('main#wrap .view').forEach(function (view) {
      view.hidden = view !== target;
      view.classList.toggle('active', view === target);
    });

    syncActiveNavigation();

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
    if (navButton && ['profile', 'settings', 'lobby'].includes(navButton.dataset.tab)) {
      if (showTab(navButton.dataset.tab)) {
        event.preventDefault();
        event.stopPropagation();
      }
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
      nav.style.setProperty('grid-template-columns', 'repeat(5, minmax(0, 1fr))', 'important');
      nav.style.setProperty('grid-template-rows', 'repeat(2, 52px)', 'important');
      nav.style.setProperty('grid-auto-flow', 'row', 'important');
      nav.style.setProperty('height', '118px', 'important');
      nav.style.setProperty('min-height', '118px', 'important');
      nav.style.setProperty('max-height', '118px', 'important');
      nav.style.setProperty('overflow', 'visible', 'important');
      settings.style.setProperty('display', 'flex', 'important');
      settings.style.setProperty('visibility', 'visible', 'important');
      settings.style.setProperty('opacity', '1', 'important');
    }
  }

  function initNavigationSync() {
    restoreSettingsNavigation();
    syncActiveNavigation();
    const main = document.querySelector('main#wrap');
    if (main && !main.__vortexNavObserver) {
      const observer = new MutationObserver(syncActiveNavigation);
      observer.observe(main, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
      main.__vortexNavObserver = observer;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavigationSync, { once: true });
  } else {
    initNavigationSync();
  }
})();