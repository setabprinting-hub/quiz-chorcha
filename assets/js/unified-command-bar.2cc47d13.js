/* ============================================================================
   Palla v88 — Universal Command Bar & Scroll-Up Quick Dock Controller
   - Single passive scroll listener + rAF (ZERO layout reads inside scroll!)
   - Scrollinger hides after 3px downward outside the 16px top zone.
   - Scroll up by 1px to reveal. Vault pages also provide a
     44px (42px mobile) view-specific Quick Dock with 1-tap essential controls:
       • Question Bank : ফিল্টার, উত্তর/লুকানো, ব্যাখ্যা, রিসেট, সেলফ পরীক্ষা, লাইভ রুম
       • Formula Vault : কার্ড মোডে ফিল্টার/ভিউ/A−/A+/ফুলস্ক্রিন/উপরে;
                         বই শিট ও ফুলস্ক্রিন মোডে synced #formula-chrome-stack
       • Graph Vault   : খোঁজা, ফিল্টার, + গ্রাফ, ফুলস্ক্রিন
       • Flowchart     : খোঁজা, ফিল্টার, হাইড, ফুলস্ক্রিন
   - Body-portaled fixed bar (immune to overflow/transform/contain traps!)
   ============================================================================ */
(function () {
  'use strict';

  const VAULT_IDS = ['view-qbank', 'view-formulas', 'view-graphs', 'view-flow'];
  let dock = null;
  let lastY = 0;
  let rafId = 0;
  let accumUp = 0;
  let accumDn = 0;
  let activeVault = '';
  let dockShown = false;
  let stackShown = true;

  const I = {
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    exp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h12M4 18h8"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    room: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    fs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
    view: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
    panel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/></svg>'
  };

  function getActiveVault() {
    for (let i = 0; i < VAULT_IDS.length; i++) {
      const el = document.getElementById(VAULT_IDS[i]);
      if (el && !el.classList.contains('hidden')) return VAULT_IDS[i];
    }
    return '';
  }

  function isFormulaSheetOrFs() {
    if (document.documentElement.classList.contains('formula-fullscreen-mode')) return true;
    const vf = document.getElementById('view-formulas');
    return Boolean(vf && vf.querySelector('.formula-book-table'));
  }

  function ensureDock() {
    if (dock) return dock;
    dock = document.createElement('div');
    dock.id = 'palla-quick-dock';
    dock.setAttribute('role', 'toolbar');
    dock.setAttribute('aria-label', 'দ্রুত অ্যাকশন বার');
    dock.className = 'palla-quick-dock';
    dock.addEventListener('click', handleDockClick);
    document.body.appendChild(dock);
    return dock;
  }

  function scrollTopAndFocus(inputId) {
    setDockShown(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (inputId) {
      setTimeout(() => {
        const el = document.getElementById(inputId);
        if (el) { try { el.focus({ preventScroll: true }); } catch (_) {} }
      }, 260);
    }
  }

  function clickReal(id, fallbackFn) {
    const el = document.getElementById(id);
    if (el) { el.click(); return true; }
    if (fallbackFn) fallbackFn();
    return false;
  }

  function handleDockClick(e) {
    const btn = e.target.closest('[data-qd]');
    if (!btn) return;
    const act = btn.getAttribute('data-qd');
    if (act === 'fold') {
      setFolded(btn.getAttribute('aria-expanded') === 'true');
      return;
    }
    if (act === 'sb') {
      window.PallaDesktopSidebar?.setMode?.('expanded');
      return;
    }
    if (act === 'top') {
      scrollTopAndFocus('');
      return;
    }
    if (act === 'fs') {
      if (activeVault === 'view-formulas') clickReal('formula-fullscreen-btn', () => window.PallaUnifiedHeader?.toggleFullscreen?.());
      else window.PallaUnifiedHeader?.toggleFullscreen?.();
      setDockShown(false);
      return;
    }
    // Question Bank actions
    if (act === 'qb-filter') {
      setDockShown(false);
      if (!document.getElementById('pqb-more-filter-btn')) scrollTopAndFocus('pqb-search-input');
      else clickReal('pqb-more-filter-btn');
    } else if (act === 'qb-ans') {
      clickReal('pqb-toggle-ans-btn');
      setTimeout(syncDynamicLabels, 60);
    } else if (act === 'qb-exp') {
      clickReal('pqb-toggle-exp-btn');
      setTimeout(syncDynamicLabels, 60);
    } else if (act === 'qb-reset') {
      clickReal('qbank-reset-marks-btn');
    } else if (act === 'qb-self') {
      setDockShown(false);
      clickReal('pqb-launch-self-btn');
    } else if (act === 'qb-room') {
      setDockShown(false);
      clickReal('pqb-launch-room-btn');
    }
    // Formula Vault actions (card mode)
    else if (act === 'fm-filter') scrollTopAndFocus('formula-search-input');
    else if (act === 'fm-view') {
      const btns = Array.from(document.querySelectorAll('#formula-view-tabs button[data-formula-view]'));
      const cur = btns.findIndex((b) => b.classList.contains('bg-emerald-600'));
      const next = btns[(cur + 1) % Math.max(1, btns.length)];
      if (next) next.click();
      setTimeout(syncFormulaStackMode, 80);
    } else if (act === 'fm-minus') {
      clickReal('formula-font-minus');
      setTimeout(syncDynamicLabels, 40);
    } else if (act === 'fm-plus') {
      clickReal('formula-font-plus');
      setTimeout(syncDynamicLabels, 40);
    } else if (act === 'fm-cols') {
      clickReal('formula-col-studio-btn');
    }
    // Graph Vault actions
    else if (act === 'gr-search') scrollTopAndFocus('graph-search-input');
    else if (act === 'gr-filter') clickReal('gr-unified-filter-btn');
    else if (act === 'gr-add') { scrollTopAndFocus(''); clickReal('graph-toggle-add-btn'); }
    // Flowchart actions
    else if (act === 'fl-search') scrollTopAndFocus('fl-search');
    else if (act === 'fl-filter') clickReal('fl-unified-filter-btn');
    else if (act === 'fl-hide') {
      clickReal('fl-quiz-toggle');
      setTimeout(syncDynamicLabels, 60);
    }
  }

  function btnHtml(act, ico, lbl, cls) {
    return `<button type="button" class="pqd-btn ${cls || ''}" data-qd="${act}" title="${lbl}" aria-label="${lbl}">${ico}<span>${lbl}</span></button>`;
  }

  const dockTitles = {
    'view-flow':'ফ্লো চার্ট', 'view-formulas':'সূত্র ভান্ডার',
    'view-graphs':'গ্রাফ ভান্ডার', 'view-qbank':'প্রশ্ন ব্যাংক'
  };
  let folded = false;
  function setFolded(value) {
    folded = value;
    const button = dock.querySelector('[data-qd="fold"]');
    if (!button) return;
    button.setAttribute('aria-expanded', String(!value));
    button.setAttribute('aria-label', dockTitles[dock.dataset.vault] + (value ? ' টুলবার খুলুন' : ' টুলবার গুটিয়ে রাখুন'));
    dock.querySelector('#pqd-actions').hidden = value;
  }

  function renderDockFor(vaultId) {
    const el = ensureDock();
    if (el.dataset.vault === vaultId) { syncDynamicLabels(); return; }
    el.dataset.vault = vaultId;
    const sbBtn = `<button type="button" class="pqd-btn pqd-ico-only pqd-sb-btn" data-qd="sb" title="সাইডবার খুলুন" aria-label="সাইডবার খুলুন">${I.panel}</button>`;
    let tools;
    if (vaultId === 'view-qbank') {
      tools =
        btnHtml('qb-filter', I.filter, 'ফিল্টার') +
        btnHtml('qb-ans', I.eye, 'লুকানো', 'pqd-dyn-ans') +
        btnHtml('qb-exp', I.exp, 'ব্যাখ্যা', 'pqd-hide-xs') +
        btnHtml('qb-reset', I.reset, 'রিসেট') +
        btnHtml('qb-self', I.play, 'সেলফ পরীক্ষা', 'is-emerald') +
        btnHtml('qb-room', I.room, 'লাইভ রুম', 'is-violet pqd-hide-xs') +
        btnHtml('fs', I.fs, 'বের হও', 'pqd-fs-exit-only');
    } else if (vaultId === 'view-formulas') {
      tools =
        btnHtml('fm-filter', I.search, 'খোঁজা / ফিল্টার') +
        btnHtml('fm-view', I.view, 'ভিউ') +
        `<div class="pqd-zoom-grp"><button type="button" class="pqd-zbtn" data-qd="fm-minus" aria-label="ফন্ট ছোট">A−</button><span id="pqd-fm-scale" class="pqd-zlbl">100%</span><button type="button" class="pqd-zbtn" data-qd="fm-plus" aria-label="ফন্ট বড়">A+</button></div>` +
        btnHtml('fs', I.fs, 'ফুলস্ক্রিন', 'pqd-fs-btn pqd-hide-xs');
    } else if (vaultId === 'view-graphs') {
      tools =
        btnHtml('gr-search', I.search, 'খোঁজা') +
        btnHtml('gr-filter', I.filter, 'ফিল্টার') +
        btnHtml('gr-add', I.plus, 'গ্রাফ', 'is-fuchsia') +
        btnHtml('fs', I.fs, 'ফুলস্ক্রিন', 'pqd-fs-btn pqd-hide-xs');
    } else if (vaultId === 'view-flow') {
      tools =
        btnHtml('fl-search', I.search, 'খোঁজা') +
        btnHtml('fl-filter', I.filter, 'ফিল্টার') +
        btnHtml('fl-hide', I.eye, 'হাইড', 'pqd-dyn-fl') +
        btnHtml('fs', I.fs, 'ফুলস্ক্রিন', 'pqd-fs-btn pqd-hide-xs');
    } else {
      el.replaceChildren();
      return;
    }
    // Only the two floating surfaces receive input. The gap belongs to the page.
    el.innerHTML = `<div class="pqd-inner">${sbBtn}
      <button type="button" class="pqd-btn pqd-fold" data-qd="fold" aria-controls="pqd-actions">
        <span>${dockTitles[vaultId]}</span>
        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
      </button>
      <div id="pqd-actions">${tools}</div>
    </div>
    <button type="button" class="pqd-btn pqd-ico-only pqd-up" data-qd="top" title="উপরে যাও" aria-label="উপরে যাও">${I.up}</button>`;
    setFolded(folded);
    syncDynamicLabels();
  }

  function syncDynamicLabels() {
    if (!dock) return;
    const ansSrc = document.getElementById('pqb-toggle-ans-btn');
    const ansDst = dock.querySelector('.pqd-dyn-ans span');
    if (ansSrc && ansDst) {
      const txt = (ansSrc.textContent || '').trim();
      const label = txt.includes('উত্তর') ? 'উত্তর' : 'লুকানো';
      if (ansDst.textContent !== label) ansDst.textContent = label;
      dock.querySelector('.pqd-dyn-ans')?.classList.toggle('is-active', txt.includes('উত্তর'));
    }
    const flSrc = document.getElementById('fl-quiz-toggle');
    const flBtn = dock.querySelector('.pqd-dyn-fl');
    if (flSrc && flBtn) {
      flBtn.classList.toggle('is-active', flSrc.classList.contains('is-active') || document.querySelector('#fl-list .ft-quiz-on'));
    }
    const scSrc = document.getElementById('formula-font-reset');
    const scDst = document.getElementById('pqd-fm-scale');
    if (scSrc && scDst) {
      const label = (scSrc.textContent || '100%').trim();
      if (scDst.textContent !== label) scDst.textContent = label;
    }
  }

  function setDockShown(show) {
    const el = ensureDock();
    dockShown = Boolean(show);
    el.classList.toggle('is-shown', dockShown);
    document.getElementById('fullscreen-home-pill')?.classList.toggle('palla-qd-shown', dockShown);
    el.inert = !dockShown;
  }

  function syncFormulaStackMode() {
    refreshLocks = true;
    const isFs = document.documentElement.classList.contains('formula-fullscreen-mode');
    const isSheet = isFormulaSheetOrFs();
    const stack = document.getElementById('formula-chrome-stack');
    document.documentElement.classList.toggle('v88-fm-card-mode', activeVault === 'view-formulas' && !isSheet);
    if (!stack) return;
    if (activeVault === 'view-formulas' && isFs) {
      stack.classList.remove('fcs-pe-none');
      stack.classList.add('fcs-visible');
      stack.style.transform = 'translate3d(0, 0, 0)';
      stackShown = true;
    } else if (activeVault === 'view-formulas' && isSheet) {
      const y = Math.max(0, window.scrollY || 0);
      if (y <= 140) {
        stack.classList.add('fcs-pe-none');
        stack.classList.remove('fcs-visible');
        stack.style.transform = 'translate3d(0, -110%, 0)';
        stackShown = false;
      }
    }
  }

  function setFormulaStackShown(show) {
    const stack = document.getElementById('formula-chrome-stack');
    if (!stack) return;
    stackShown = Boolean(show);
    stack.classList.toggle('fcs-visible', stackShown);
    stack.classList.toggle('fcs-pe-none', !stackShown);
    stack.classList.add('fcs-auto-anim');
    stack.style.transform = stackShown ? 'translate3d(0, 0, 0)' : 'translate3d(0, -110%, 0)';
    if (stackShown) {
      const tblBar = document.getElementById('formula-table-sticky-hdr');
      const hasTbl = Boolean(document.querySelector('#view-formulas .formula-book-table'));
      if (tblBar && hasTbl && (window.scrollY || 0) > 140) {
        tblBar.classList.remove('hidden');
        tblBar.classList.add('ftsh-visible');
      }
    }
  }

  function getAutoHidePref() {
    try { return localStorage.getItem('palla_auto_hide_chrome') !== '0'; } catch (_) { return true; }
  }
  function setAutoHidePref(on) {
    try { localStorage.setItem('palla_auto_hide_chrome', on ? '1' : '0'); } catch (_) {}
    if (!on) {
      document.documentElement.classList.remove('palla-chrome-hidden');
      setFormulaStackShown(true);
    }
  }
  function toggleFocusMode(force) {
    const next = typeof force === 'boolean' ? force : !document.documentElement.classList.contains('palla-focus-mode');
    document.documentElement.classList.toggle('palla-focus-mode', next);
    if (next) {
      setDockShown(false);
      document.documentElement.classList.add('palla-chrome-hidden');
      let exitBtn = document.getElementById('palla-focus-exit-btn');
      if (!exitBtn) {
        exitBtn = document.createElement('button');
        exitBtn.id = 'palla-focus-exit-btn';
        exitBtn.type = 'button';
        exitBtn.textContent = '✕ ফোকাস বন্ধ';
        exitBtn.setAttribute('aria-label', 'ফোকাস মোড বন্ধ করো');
        exitBtn.onclick = () => toggleFocusMode(false);
        document.body.appendChild(exitBtn);
      }
      exitBtn.classList.remove('hidden');
    } else {
      document.documentElement.classList.remove('palla-chrome-hidden');
      document.getElementById('palla-focus-exit-btn')?.classList.add('hidden');
    }
  }
  function mountHeaderUtilities() {
    // Add compact ↑ scroll-to-top button inside global #mobile-top-header (replaces floating FAB)
    const mh = document.getElementById('mobile-top-header');
    if (mh && !document.getElementById('palla-hdr-top-btn')) {
      const btn = document.createElement('button');
      btn.id = 'palla-hdr-top-btn';
      btn.type = 'button';
      btn.title = 'উপরে যাও';
      btn.setAttribute('aria-label', 'উপরে যাও');
      btn.className = 'palla-hdr-util-btn';
      btn.innerHTML = I.up;
      btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: document.documentElement.classList.contains('shanto-mode') ? 'auto' : 'smooth' }));
      mh.appendChild(btn);
    }
    // Add compact ? keyboard shortcut button inside Sidebar footer (replaces floating #palla-kbd-fab)
    const sb = document.getElementById('sidebar');
    if (sb && !document.getElementById('palla-sb-kbd-btn')) {
      const foot = sb.querySelector('.mt-auto, #sidebar-profile-card')?.parentElement || sb;
      const bar = document.createElement('div');
      bar.className = 'palla-sb-util-row';
      bar.innerHTML = `
        <button id="palla-sb-kbd-btn" type="button" class="palla-sb-util-btn" title="কীবোর্ড শর্টকাট (?)" aria-label="কীবোর্ড শর্টকাট">? শর্টকাট</button>
        <button id="palla-sb-autohide-btn" type="button" class="palla-sb-util-btn ${getAutoHidePref() ? 'is-on' : ''}" title="স্ক্রোলে বার অটো-হাইড টগল">⇅ অটো-হাইড</button>
        <button id="palla-sb-focus-btn" type="button" class="palla-sb-util-btn" title="ফুল-পেজ ফোকাস মোড">⛶ ফোকাস</button>
      `;
      foot.appendChild(bar);
      bar.querySelector('#palla-sb-kbd-btn')?.addEventListener('click', () => window.PallaOpenKbdHelp?.());
      bar.querySelector('#palla-sb-autohide-btn')?.addEventListener('click', (e) => {
        const next = !getAutoHidePref();
        setAutoHidePref(next);
        e.currentTarget.classList.toggle('is-on', next);
        window.showToast?.(next ? 'স্ক্রোলে অটো-হাইড চালু' : 'স্ক্রোলে অটো-হাইড বন্ধ', 'info');
      });
      bar.querySelector('#palla-sb-focus-btn')?.addEventListener('click', () => toggleFocusMode());
    }
  }

  // Query modal selectors only on UI changes. A scroll frame must not walk
  // thousands of offscreen KaTeX nodes to decide whether to hide the dock.
  const dialogSelector = '[role=dialog]:not(#ft-fs-overlay),.fixed[id$="-modal"],.puvf-backdrop,#formula-fbc-popover,#formula-fs-more-menu';
  let overlayOpen = false;
  let sheetMode = false;
  let refreshLocks = true;
  // Keep a small set of overlay references. Scanning every formula or
  // question for a dialog on each click costs more than a frame on mobile.
  const overlays = new Set();
  const floating = '.pqb-popover,.pqb-ms-pop,#pqb-fs-backdrop,#palla-qp-card';
  function refreshContext() {
    refreshLocks = false;
    overlayOpen = document.getElementById('sidebar')?.matches('.translate-x-0:not(.lg\\:translate-x-0)') || false;
    for (const el of overlays) {
      if (!el.isConnected) { overlays.delete(el); continue; }
      if (el.matches(floating) || (!el.classList.contains('hidden') &&
          (el.getAttribute('role') !== 'dialog' || el.getAttribute('aria-hidden') !== 'true'))) overlayOpen = true;
    }
    sheetMode = activeVault === 'view-formulas' && isFormulaSheetOrFs();
  }

  // Only invalidate the four fixed surfaces, never the entire document.
  let hideJump = false;
  function hideSurface(id, hidden) {
    const el = document.getElementById(id);
    if (el && el.hasAttribute('data-scroll-away') !== hidden) el.toggleAttribute('data-scroll-away', hidden);
  }

  function onTick() {
    rafId = 0;
    const resync = refreshLocks;
    const vault = resync ? getActiveVault() : activeVault;
    const vaultChanged = vault !== activeVault;
    if (vaultChanged) {
      activeVault = vault;
      accumUp = 0;
      accumDn = 0;
      renderDockFor(activeVault);
      syncFormulaStackMode();
      setDockShown(false);
    }
    const root = document.documentElement;
    const y = Math.max(0, window.scrollY);
    if (refreshLocks || vaultChanged) refreshContext();
    const dy = Math.max(-80, Math.min(80, y - lastY));
    lastY = y;
    if (window.visualViewport?.scale > 1) return;
    const rl = root.classList;
    const ae = document.activeElement;
    const isEditing = Boolean(ae && ae !== document.body && ae !== document.documentElement && (
      ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable
    ));
    const locked = overlayOpen || rl.contains('in-battle-active') || rl.contains('ft-fs-open') ||
      rl.contains('menu-drawer-open') || rl.contains('palla-modal-open') || rl.contains('palla-peek-open') ||
      isEditing ||
      (activeVault === 'view-formulas' && (holdAfterJump || window.PallaFormulaChrome?.isProgrammaticJump?.()));
    const wasDescending = descending;
    if (locked || y <= 16) {
      accumDn = accumUp = 0;
      descending = false;
    } else if (dy > 0) {
      accumUp = 0;
      accumDn += dy;
      if (accumDn >= 3) descending = true;
    } else if (dy < 0) {
      accumDn = 0;
      accumUp -= dy;
      if (accumUp >= 1) descending = false;
    }
    const auto = descending && options.header;
    const fixed = options.always;
    const wasHidden = hideJump;
    hideJump = fixed || (descending && options.jump);
    const sheet = sheetMode;
    // Only write visibility on a direction change or a context refresh.
    if (resync || wasDescending !== descending || wasHidden !== hideJump) {
      hideSurface('mobile-top-header', fixed || auto || root.classList.contains('palla-focus-mode'));
      hideSurface('palla-bottom-nav', descending && options.bottom);
      hideSurface('palla-mob-install-bar', descending && options.bottom);
      hideSurface('formula-chrome-stack', sheet && hideJump);
      if (sheet && wasHidden !== hideJump) window.PallaFormulaChrome?.requestStep?.();
      if (restore.hidden === fixed) restore.hidden = !fixed;
    }
    const show = !hideJump && (y > 110 || root.classList.contains('formula-fullscreen-mode'));
    if (sheet && !window.PallaFormulaChrome && stackShown !== show) setFormulaStackShown(show);
    const dock = !!activeVault && !sheet && show && !locked;
    if (dock !== dockShown) {
      if (dock) syncDynamicLabels();
      setDockShown(dock);
    }
  }

  const restore = document.createElement('button');
  restore.id = 'scrollinger-restore';
  restore.hidden = true;
  restore.type = 'button';
  restore.textContent = '⇣';
  restore.title = 'হেডার ও জাম্পার দেখাও';
  restore.setAttribute('aria-label',restore.title);
  let descending = false, holdAfterJump = false;
  const options = {};
  const setting = (key, fallback = true) => {
    try { return (localStorage.getItem('scrollinger-' + key) ?? String(+fallback)) === '1'; }
    catch { return fallback; }
  };
  function mountScrollinger() {
    const group = document.getElementById('scrollinger-settings');
    if (!group) return;
    document.body.append(restore);
    restore.onclick = () => {
      try { localStorage.removeItem('scrollinger-always'); } catch {}
      descending = false;
      sync();
    };
    const sync = () => {
      for (const input of group.querySelectorAll('input')) {
        const k = input.value;
        options[k] = input.checked = k === 'header' ? getAutoHidePref() : setting(k,k !== 'always');
      }
      document.getElementById('palla-sb-autohide-btn')?.classList.toggle('is-on',getAutoHidePref());
      onScroll();
    };
    group.addEventListener('change', ({target}) => {
      if (target.value === 'header') setAutoHidePref(target.checked);
      else try { localStorage.setItem('scrollinger-' + target.value, String(+target.checked)); } catch {}
      sync();
    });
    document.getElementById('palla-sb-autohide-btn')?.addEventListener('click', sync);
    for (const event of ['focusin','focusout','click','keydown']) document.addEventListener(event,onScroll,true);
    const selector = dialogSelector + ',' + floating;
    const observeDialog = el => {
      overlays.add(el);
      observer.observe(el,{attributes:true,attributeFilter:['class','aria-hidden']});
    };
    const observer = new MutationObserver(records => {
      let changed = false;
      for (const record of records) {
        if (record.type === 'attributes' || record.target === grid) changed = true;
        if (record.target !== document.body) continue;
        for (const el of record.addedNodes) {
          if (el.nodeType !== 1 || el.matches('.material-press,.pgc-ring,.pgc-touch-ripple')) continue;
          if (el.matches(selector)) { observeDialog(el); changed = true; }
          el.querySelectorAll(selector).forEach(node => { observeDialog(node); changed = true; });
        }
        if (record.removedNodes.length) {
          for (const el of overlays) if (!el.isConnected) { overlays.delete(el); changed = true; }
        }
      }
      if (changed) onScroll();
    });
    document.querySelectorAll(selector).forEach(observeDialog);
    const sidebar = document.getElementById('sidebar');
    if (sidebar) observer.observe(sidebar,{attributes:true,attributeFilter:['class']});
    const grid = document.getElementById('formula-list-grid');
    if (grid) observer.observe(grid, {childList:true});
    observer.observe(document.body,{childList:true});
    window.Scrollinger = {refresh:sync, get jumpHidden() { return hideJump; }, get holdingJump() { return holdAfterJump; }, holdJump() {
      holdAfterJump = true;
      const stack=document.getElementById('formula-chrome-stack');
      stack?.setAttribute('data-jump-held','');
      stack?.removeAttribute('data-scroll-away');
      onScroll();
    }};
    // Keep controls reachable while layout and scroll anchoring settle after a jump.
    // Release on a real scroll gesture, not a click on the revealed controls.
    // Native fullscreen can restore scroll after the first resize event.
    document.addEventListener('fullscreenchange', () => {
      if (document.documentElement.classList.contains('formula-fullscreen-mode')) window.Scrollinger.holdJump();
    });
    const releaseJumpHold = () => {
      if (!holdAfterJump) return;
      holdAfterJump = false;
      document.getElementById('formula-chrome-stack')?.removeAttribute('data-jump-held');
    };
    for (const event of ['touchmove', 'wheel']) {
      document.addEventListener(event, releaseJumpHold, {passive:true,capture:true});
    }
    document.addEventListener('keydown', event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key) &&
          !event.target.closest?.('button, input, textarea, select, [contenteditable]')) releaseJumpHold();
    }, true);
    window.addEventListener('pointerdown', event => {
      if (event.clientX >= document.documentElement.clientWidth - 8 && !event.target.closest?.('button,#formula-chrome-stack')) releaseJumpHold();
    }, {passive:true,capture:true});
    window.visualViewport?.addEventListener('resize',onScroll,{passive:true});
    sync();
  }

  function onScroll(event) {
    if (event?.type !== 'scroll') refreshLocks = true;
    // Native scrolling needs no JS rendering between threshold crossings.
    // Keep the last offset current so a single pixel of reverse travel still
    // reveals the controls. View changes, focus and popovers invalidate this.
    if (!refreshLocks && !rafId && event?.type === 'scroll' && !holdAfterJump) {
      const y = Math.max(0, window.scrollY);
      if ((y > 110) === (lastY > 110) && y > 16 && lastY > 16 &&
          ((descending && y >= lastY) || (!descending && y <= lastY))) {
        lastY = y;
        return;
      }
    }
    if (!rafId) rafId = requestAnimationFrame(onTick);
  }

  let lastMobHdrH = 0;
  function syncMobHeaderHeight() {
    if (window.innerWidth >= 1024) return;
    const mh = document.getElementById('mobile-top-header');
    if (!mh || mh.classList.contains('hidden')) return;
    const h = Math.round(mh.getBoundingClientRect().height || 56);
    if (h > 30 && h < 120 && h !== lastMobHdrH) {
      lastMobHdrH = h;
      document.documentElement.style.setProperty('--mob-top-h', h + 'px');
    }
  }

  function reset() {
    // Navigation must not inherit the preceding view’s scroll-hidden chrome.
    holdAfterJump = false;
    document.getElementById("formula-chrome-stack")?.removeAttribute("data-jump-held");
    document.documentElement.classList.remove('palla-chrome-hidden');
    descending = false;
    onScroll();
    activeVault = getActiveVault();
    syncMobHeaderHeight();
    lastY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    accumUp = 0;
    accumDn = 0;
    renderDockFor(activeVault);
    syncFormulaStackMode();
    setDockShown(false);
  }

  function init() {
    ensureDock();
    mountHeaderUtilities();
    mountScrollinger();
    // Neutralize legacy auto-hide sticky transform drift on command rows (v88 dock handles scroll-up cleanly!)
    ['palla-qb-top-chrome', 'fl-top-chrome', 'gr-top-chrome'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.transform = 'translate3d(0, 0, 0)';
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      syncMobHeaderHeight();
      syncFormulaStackMode();
      if (!activeVault) return;
      renderDockFor(activeVault);
      if ((window.scrollY || 0) <= 110) setDockShown(false);
    }, { passive: true });
    const obs = new MutationObserver(() => {
      const next = getActiveVault();
      if (next !== activeVault) reset();
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest?.('[data-nav]')) {
        setTimeout(() => { reset(); }, 40);
      }
      if (e.target.closest?.('#formula-view-tabs button[data-formula-view]')) {
        setTimeout(() => { syncFormulaStackMode(); }, 60);
      }
    }, true);
    if (typeof ResizeObserver === 'function') {
      const mh = document.getElementById('mobile-top-header');
      if (mh) {
        const ro = new ResizeObserver(() => syncMobHeaderHeight());
        ro.observe(mh);
      }
    }
    reset();
  }

  window.PallaUnifiedCommandBar = {
    reset,
    sync: syncFormulaStackMode,
    toggleFocusMode,
    setAutoHidePref,
    getAutoHidePref,
    showDock: () => { activeVault = getActiveVault(); renderDockFor(activeVault); setDockShown(true); },
    hideDock: () => setDockShown(false),
    getState: () => ({ activeVault, dockShown, stackShown, autoHide: getAutoHidePref(), focus: document.documentElement.classList.contains('palla-focus-mode') })
  };
  window.PallaQuickDock = {
    sync: syncDynamicLabels,
    show: () => { activeVault = getActiveVault(); renderDockFor(activeVault); setDockShown(true); },
    hide: () => setDockShown(false)
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 120), { once: true });
  } else {
    setTimeout(init, 120);
  }
})();
