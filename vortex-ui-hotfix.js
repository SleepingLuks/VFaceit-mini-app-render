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

    // Let the original app.js navigation handler process every tab so its
    // internal active-index stays synchronized with the visible screen.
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
    const nav = document.querySelector('main#wrap')?.parentElement?.querySelector('nav') || document.querySelector('nav');
    if (!nav || nav.dataset.vortexPremiumNav === '1') return;
    const primary = ['profile', 'lobby', 'rating', 'shop', 'settings'];
    const secondary = ['support', 'rules', 'tournaments', 'news'];
    const buttons = new Map(Array.from(nav.querySelectorAll(':scope > [data-tab]')).map(function (button) {
      return [button.dataset.tab, button];
    }));
    if (!primary.every(function (key) { return buttons.has(key); }) ||
        !secondary.every(function (key) { return buttons.has(key); }) || !buttons.has('settings')) return;

    const panel = document.createElement('div');
    panel.id = 'vortex-more-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Дополнительные разделы');
    const communityItems = [
      ['search', '⌕', 'Поиск игрока'],
      ['clans', '♧', 'Кланы'],
      ['leaderboard', '♜', 'Лидерборд'],
      ['clan-rating', '◈', 'Клановый рейтинг'],
      ['championship', '✦', 'VORTEX Championship']
    ];
    const communityHeading = document.createElement('div');
    communityHeading.textContent = 'СООБЩЕСТВО';
    communityHeading.style.cssText = 'grid-column:1/-1;padding:3px 5px 0;color:#b99cf5;font-size:9px;font-weight:900;letter-spacing:.16em';
    panel.appendChild(communityHeading);
    communityItems.forEach(function (item) {
      const entry = document.createElement('button');
      entry.type = 'button';
      entry.className = 'navitem';
      entry.dataset.vortexCommunityTarget = item[0];
      entry.innerHTML = '<i aria-hidden="true">' + item[1] + '</i><span class="nav-label">' + item[2] + '</span>';
      entry.addEventListener('click', function () {
        const ratingButton = document.querySelector('nav [data-tab="rating"]');
        if (ratingButton) ratingButton.click();
        const friendsHub = document.getElementById('players-hub');
        const moreHub = document.getElementById('players-more-hub');
        const friendsSubpage = document.getElementById('players-subpage');
        if (!friendsHub || !moreHub) return;
        friendsHub.hidden = true;
        if (friendsSubpage) friendsSubpage.hidden = true;
        moreHub.hidden = false;
        more.classList.add('active');
        const targets = {
          search: 'vortex-community-search',
          clans: 'players-clans-card',
          leaderboard: 'leaderboard-controls',
          'clan-rating': 'clan-rating-panel',
          championship: 'vortex-season-entry'
        };
        const targetNode = document.getElementById(targets[item[0]]);
        if (targetNode) window.setTimeout(function () {
          targetNode.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });
      panel.appendChild(entry);
    });
    const projectHeading = document.createElement('div');
    projectHeading.textContent = 'ПРОЕКТ';
    projectHeading.style.cssText = 'grid-column:1/-1;padding:9px 5px 0;color:#b99cf5;font-size:9px;font-weight:900;letter-spacing:.16em';
    panel.appendChild(projectHeading);
    secondary.forEach(function (key) { panel.appendChild(buttons.get(key)); });

    const more = document.createElement('button');
    more.type = 'button';
    more.id = 'vortex-more-button';
    more.className = 'navitem';
    more.setAttribute('aria-expanded', 'false');
    more.setAttribute('aria-controls', panel.id);
    more.innerHTML = '<i aria-hidden="true">•••</i><span class="nav-label">Ещё</span>';
    more.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      const open = panel.hidden;
      panel.hidden = !open;
      more.setAttribute('aria-expanded', String(open));
      more.classList.toggle('active', open || secondary.some(function (key) { return buttons.get(key).classList.contains('active'); }));
    });
    panel.addEventListener('click', function () {
      panel.hidden = true;
      more.setAttribute('aria-expanded', 'false');
      more.classList.remove('active');
    }, true);
    function closeMoreMenu() {
      panel.hidden = true;
      more.setAttribute('aria-expanded', 'false');
      more.classList.remove('active');
    }
    document.addEventListener('pointerdown', function (event) {
      if (!panel.contains(event.target) && !more.contains(event.target)) closeMoreMenu();
    }, true);
    primary.forEach(function (key) { nav.appendChild(buttons.get(key)); });
    nav.appendChild(more);
    nav.appendChild(buttons.get('settings'));
    nav.appendChild(panel);
    nav.dataset.vortexPremiumNav = '1';
    nav.style.setProperty('grid-template-columns', 'repeat(6, minmax(0, 1fr))', 'important');
    nav.style.setProperty('grid-template-rows', '54px', 'important');
    nav.style.setProperty('height', '62px', 'important');
    nav.style.setProperty('min-height', '62px', 'important');
    nav.style.setProperty('max-height', '62px', 'important');
    nav.style.setProperty('overflow', 'visible', 'important');
  }


  document.addEventListener('click', function (event) {
    const ratingButton = event.target && event.target.closest
      ? event.target.closest('nav [data-tab="rating"]') : null;
    if (!ratingButton) return;
    const friendsHub = document.getElementById('players-hub');
    const moreHub = document.getElementById('players-more-hub');
    const friendsSubpage = document.getElementById('players-subpage');
    if (friendsHub) friendsHub.hidden = false;
    if (moreHub) moreHub.hidden = true;
    if (friendsSubpage) friendsSubpage.hidden = true;
    const moreButton = document.getElementById('vortex-more-button');
    if (moreButton) moreButton.classList.remove('active');
  }, true);

  document.addEventListener('click', function (event) {
    const back = event.target && event.target.closest
      ? event.target.closest('#players-more-back') : null;
    if (!back) return;
    const friendsHub = document.getElementById('players-hub');
    const moreHub = document.getElementById('players-more-hub');
    if (friendsHub) friendsHub.hidden = false;
    if (moreHub) moreHub.hidden = true;
    const moreButton = document.getElementById('vortex-more-button');
    if (moreButton) moreButton.classList.remove('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, true);

  const ACTIVE_TAB_KEY = 'vortex_last_user_tab_v2';
  const VALID_TABS = ['profile', 'lobby', 'rating', 'shop', 'support', 'rules', 'tournaments', 'news', 'settings'];

  function saveSelectedTab(tab) {
    if (!VALID_TABS.includes(tab) || !document.getElementById('view-' + tab)) return;
    try { localStorage.setItem(ACTIVE_TAB_KEY, tab); } catch (_) {}
  }

  // Save every primary navigation choice, including items inside the More panel.
  document.addEventListener('click', function (event) {
    const button = event.target && event.target.closest
      ? event.target.closest('nav [data-tab]') : null;
    if (button && event.isTrusted) saveSelectedTab(button.dataset.tab);
  }, true);

  function restoreLastActiveTab() {
    let tab = '';
    try { tab = localStorage.getItem(ACTIVE_TAB_KEY) || ''; } catch (_) {}
    if (!VALID_TABS.includes(tab)) return;
    const button = document.querySelector('nav [data-tab="' + tab + '"]');
    if (!button) return;
    // Use the app's own handler to update both the view and its internal
    // active navigation index. Synthetic clicks are ignored by our save hook.
    button.click();
  }

  function initNavigationSync() {
    restoreSettingsNavigation();
    syncActiveNavigation();
    // Restore only a tab previously selected by a real user click.
    // Synthetic startup navigation must never overwrite the saved choice.
    window.addEventListener('load', function () {
      window.setTimeout(restoreLastActiveTab, 500);
    }, { once: true });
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