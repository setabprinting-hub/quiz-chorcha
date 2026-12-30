/* ============================================================================
   Palla Desktop Sidebar Modes Controller (v82)
   3 Persistent Desktop States (>= 1024px ONLY — zero mobile impact!):
     - 'expanded' : full 256px sidebar
     - 'rail'     : sleek 68px centered mini-icon rail (no floating corner ≡!)
     - 'hidden'   : full zen canvas with crisp circular docked ≡ button
   User chooses preferred collapse target ('rail' | 'hidden') via sidebar toggle.
   ============================================================================ */
(function () {
  'use strict';

  const MODE_KEY = 'palla_desktop_sb_mode';
  const PREF_KEY = 'palla_desktop_sb_collapse_pref';
  const LEGACY_KEY = 'qc3x_sidebar_collapsed';
  const DESKTOP_MQ = '(min-width: 1024px)';

  function readPref() {
    try {
      const v = localStorage.getItem(PREF_KEY);
      if (v === 'hidden' || v === 'rail') return v;
    } catch (_) {}
    return 'rail';
  }

  function readMode() {
    try {
      const v = localStorage.getItem(MODE_KEY);
      if (v === 'expanded' || v === 'rail' || v === 'hidden') return v;
      if (localStorage.getItem(LEGACY_KEY) === '1') return readPref();
    } catch (_) {}
    return 'expanded';
  }

  function saveMode(m) {
    try {
      localStorage.setItem(MODE_KEY, m);
      localStorage.setItem(LEGACY_KEY, m === 'hidden' ? '1' : '0');
    } catch (_) {}
  }

  function savePref(p) {
    try { localStorage.setItem(PREF_KEY, p); } catch (_) {}
  }

  function isDesktop() {
    return window.matchMedia && window.matchMedia(DESKTOP_MQ).matches;
  }

  function notifyLayoutSync() {
    const syncChrome = () => {
      try {
        if (window.PallaFormulaChrome && typeof window.PallaFormulaChrome.sync === 'function') {
          window.PallaFormulaChrome.sync();
        }
      } catch (_) {}
      try {
        window.dispatchEvent(new Event('resize'));
      } catch (_) {}
    };
    requestAnimationFrame(() => {
      syncChrome();
      setTimeout(syncChrome, 240);
    });
  }

  function syncNavTooltips() {
    const mode = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
    document.querySelectorAll('#sidebar .nav-item').forEach((btn) => {
      const lbl = btn.querySelector('.truncate')?.textContent?.trim() || '';
      if (mode === 'rail' && lbl) {
        if (!btn.dataset.origTitle) btn.dataset.origTitle = btn.getAttribute('title') || '';
        btn.setAttribute('title', lbl);
        btn.setAttribute('aria-label', lbl);
      } else if (btn.dataset.origTitle !== undefined) {
        if (btn.dataset.origTitle) btn.setAttribute('title', btn.dataset.origTitle);
        else btn.removeAttribute('title');
      }
    });
    const profBtn = document.getElementById('open-profile-switcher-btn');
    if (profBtn) {
      if (mode === 'rail') {
        const u = document.getElementById('sidebar-username')?.textContent?.trim() || 'প্রোফাইল';
        profBtn.setAttribute('title', u);
        profBtn.setAttribute('aria-label', u);
      } else {
        profBtn.removeAttribute('title');
      }
    }
  }

  function syncToggleUI() {
    const pref = readPref();
    const mode = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
    document.querySelectorAll('[data-dsb-pref-btn]').forEach((b) => {
      const active = b.getAttribute('data-dsb-pref-btn') === pref;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const collapseBtn = document.getElementById('desktop-collapse-sidebar-btn');
    if (collapseBtn) {
      const isRail = mode === 'rail';
      collapseBtn.setAttribute('title', isRail ? 'সাইডবার বড় করো (J)' : (pref === 'rail' ? 'মিনি আইকন রেল (J)' : 'সাইডবার লুকাও (J)'));
      collapseBtn.setAttribute('aria-label', isRail ? 'সাইডবার বড় করো' : (pref === 'rail' ? 'মিনি আইকন রেল' : 'সাইডবার লুকাও'));
      collapseBtn.innerHTML = isRail
        ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>'
        : '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/></svg>';
    }
  }

  function applyMode(nextMode, opts = {}) {
    const mode = (nextMode === 'rail' || nextMode === 'hidden') ? nextMode : 'expanded';
    const root = document.documentElement;
    const sidebar = document.getElementById('sidebar');
    const appMain = document.getElementById('app-main');
    const expandBtn = document.getElementById('desktop-expand-sidebar-btn');

    root.setAttribute('data-dsb-mode', mode);
    if (!opts.skipSave) saveMode(mode);

    if (sidebar && isDesktop()) {
      const isHidden = mode === 'hidden';
      const isRail = mode === 'rail';
      sidebar.classList.toggle('dsb-rail', isRail);
      sidebar.classList.toggle('pc-collapsed', isHidden);
      sidebar.classList.toggle('lg:sticky', !isHidden);
      sidebar.classList.toggle('lg:translate-x-0', !isHidden);
    }

    if (appMain && isDesktop()) {
      appMain.classList.remove('lg:pl-14');
    }

    // Keep single layout state owner in sync so switchView() NEVER re-adds lg:pl-14!
    try {
      localStorage.setItem(LEGACY_KEY, mode === 'hidden' ? '1' : '0');
      if (window.PallaLayoutState && typeof window.PallaLayoutState.setCollapsed === 'function') {
        window.PallaLayoutState.setCollapsed(mode === 'hidden');
      }
      if (window.state) window.state.sidebarCollapsed = (mode === 'hidden');
    } catch (_) {}

    if (expandBtn && isDesktop()) {
      // Inline Linear/Notion toggle inside each header replaces the floating corner ≡ button!
      expandBtn.classList.add('hidden');
      expandBtn.classList.remove('lg:inline-flex');
      expandBtn.style.display = 'none';
    }

    if (mode === 'rail') {
      root.style.setProperty('--sidebar-w', '68px');
      root.style.setProperty('--fcs-left', '68px');
    } else if (mode === 'hidden') {
      root.style.setProperty('--sidebar-w', '0px');
      root.style.setProperty('--fcs-left', '0px');
    } else if (isDesktop()) {
      root.style.setProperty('--sidebar-w', '256px');
      root.style.setProperty('--fcs-left', '256px');
    }

    syncNavTooltips();
    syncToggleUI();
    notifyLayoutSync();
  }

  function injectPrefControl() {
    if (document.getElementById('dsb-pref-card')) return;
    const ctrlBar = document.getElementById('palla-compact-ctrl-bar');
    const hostCard = ctrlBar?.closest('div.p-2\\.5') || ctrlBar?.parentElement;
    if (!hostCard || !hostCard.parentElement) return;

    const wrap = document.createElement('div');
    wrap.id = 'dsb-pref-card';
    wrap.className = 'hidden lg:flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl bg-[#151823] border border-[#252A3B]';
    wrap.innerHTML =
      '<span class="text-[10.5px] font-bold text-slate-400 shrink-0">মেনু মোড</span>' +
      '<div class="dsb-seg-group" role="group" aria-label="ডেস্কটপ সাইডবার কলাপ্স মোড">' +
        '<button type="button" data-dsb-pref-btn="rail" class="dsb-seg-btn" title="আইকন-অনলি মিনি রেল">মিনি রেল</button>' +
        '<button type="button" data-dsb-pref-btn="hidden" class="dsb-seg-btn" title="পুরোপুরি লুকিয়ে রাখো">হাইড</button>' +
      '</div>';
    hostCard.insertAdjacentElement('afterend', wrap);

    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dsb-pref-btn]');
      if (!btn) return;
      const pref = btn.getAttribute('data-dsb-pref-btn') === 'hidden' ? 'hidden' : 'rail';
      savePref(pref);
      const cur = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
      if (cur !== 'expanded') {
        applyMode(pref);
      } else {
        syncToggleUI();
      }
    });
  }

  function hookButtons() {
    // Capture-phase listener cleanly overrides legacy pc-collapsed-only button behavior on desktop
    document.addEventListener('click', (e) => {
      if (!isDesktop()) return;
      const collapseBtn = e.target.closest('#desktop-collapse-sidebar-btn');
      if (collapseBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const cur = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
        applyMode(cur === 'expanded' ? readPref() : 'expanded');
        return;
      }
      const expandBtn = e.target.closest('#desktop-expand-sidebar-btn');
      if (expandBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        applyMode('expanded');
        return;
      }
      // Re-assert gutter after any sidebar/nav view switch
      if (e.target.closest('[data-nav]')) {
        const cur = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
        setTimeout(() => applyMode(cur, { skipSave: true }), 40);
      }
    }, true);

    // Keyboard shortcut 'J' cycles cleanly using preferred collapse mode
    document.addEventListener('keydown', (e) => {
      if (!isDesktop()) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const cur = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
        applyMode(cur === 'expanded' ? readPref() : 'expanded');
      }
    }, true);

    // Re-sync cleanly when crossing 1024px breakpoint
    const mq = window.matchMedia(DESKTOP_MQ);
    const onMq = () => {
      const sidebar = document.getElementById('sidebar');
      if (!mq.matches) {
        sidebar?.classList.remove('dsb-rail');
        document.documentElement.style.removeProperty('--sidebar-w');
        document.documentElement.style.removeProperty('--fcs-left');
      } else {
        applyMode(readMode(), { skipSave: true });
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  function init() {
    injectPrefControl();
    hookButtons();
    if (isDesktop()) {
      // Delay one tick so legacy safeBootStep('sidebar') runs first, then apply authoritative 3-state mode
      setTimeout(() => applyMode(readMode(), { skipSave: true }), 0);
      setTimeout(() => applyMode(readMode(), { skipSave: true }), 180);
    } else {
      document.documentElement.setAttribute('data-dsb-mode', 'expanded');
    }
  }

  window.PallaDesktopSidebar = {
    getMode: () => document.documentElement.getAttribute('data-dsb-mode') || 'expanded',
    getCollapsePref: readPref,
    setCollapsePref: (p) => { savePref(p === 'hidden' ? 'hidden' : 'rail'); syncToggleUI(); },
    setMode: (m, opts) => applyMode(m, opts),
    toggle: () => {
      const cur = document.documentElement.getAttribute('data-dsb-mode') || 'expanded';
      applyMode(cur === 'expanded' ? readPref() : 'expanded');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
