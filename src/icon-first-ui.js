/* ============================================================================
   Palla v86 — Linear/Notion Inline Header Sidebar Toggle, Icon-Only Toolbars
               & Accessible 350ms Hover Tooltip Controller
   - ZERO wasted left gutter: injects crisp inline ≡ button inside EVERY view's
     header left slot (ONLY visible on desktop when sidebar is hidden!)
   - Converts Formula Vault hero & Flowchart wordy controls into crisp geometric
     1.75px-stroke icons (default: 'icon-only', switchable to 'hover-label' or
     'always-label' inside sidebar!)
   - NEVER detaches or deletes Flowchart card প্রশ্ন (N) buttons!
   - 350ms intentional hover delay (research-backed anti-flicker tooltip!)
   ============================================================================ */
(function () {
  'use strict';

  const LABEL_KEY = 'palla_label_mode';

  const ICO = {
    panel: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/></svg>',
    back: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    plus: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    cols: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>',
    font: '<span class="v86-keep" style="font-size:13px;font-weight:800;line-height:1;">অ</span>',
    fs: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
    more: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/></svg>',
    eyeOff: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    funnel: '<svg class="v86-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg>',
    trash: '<svg class="v86-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>'
  };

  function getLabelMode() {
    try {
      const v = localStorage.getItem(LABEL_KEY);
      if (v === 'icon-only' || v === 'hover-label' || v === 'always-label') return v;
    } catch (_) {}
    return 'icon-only';
  }

  function applyLabelMode(lm) {
    const mode = (lm === 'icon-only' || lm === 'hover-label' || lm === 'always-label') ? lm : getLabelMode();
    document.documentElement.setAttribute('data-palla-labels', mode);
    try { localStorage.setItem(LABEL_KEY, mode); } catch (_) {}
    document.querySelectorAll('[data-v85-lbl]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v85-lbl') === mode);
    });
  }

  function makeInlineSidebarBtn(id) {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.className = 'palla-inline-sb-btn';
    b.setAttribute('title', 'সাইডবার খুলুন (J)');
    b.setAttribute('aria-label', 'সাইডবার খুলুন');
    b.innerHTML = ICO.panel;
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (window.PallaDesktopSidebar && typeof window.PallaDesktopSidebar.setMode === 'function') {
        window.PallaDesktopSidebar.setMode('expanded');
      }
    });
    return b;
  }

  function injectInlineSidebarToggles() {
    const slots = [
      { id: 'sb-inl-dash', sel: '#view-dashboard .day-intro' },
      { id: 'sb-inl-home', sel: '#banner-profile-card > div:first-child' },
      { id: 'sb-inl-rooms', sel: '#view-rooms > header' },
      { id: 'sb-inl-saved', sel: '#view-saved-quizzes > header' },
      { id: 'sb-inl-qb', sel: '#palla-qb-top-chrome .pqb-row1, #palla-qb-top-chrome .pqb-hdr-l, #palla-qb-top-chrome > div:first-child' },
      { id: 'sb-inl-fl', sel: '#fl-top-chrome > div:first-child > div:first-child' },
      { id: 'sb-inl-gr', sel: '#gr-cmd-left, #gr-top-chrome > div:first-child' },
      { id: 'sb-inl-fm', sel: '#formula-cmd-left, #formula-hero-header > div:first-child' },
      { id: 'sb-inl-prof', sel: '#view-profiles > header' },
      { id: 'sb-inl-hist', sel: '#view-history > header' },
      { id: 'sb-inl-adm', sel: '#view-admin > header' },
      { id: 'sb-inl-vic', sel: '#view-victory > header' }
    ];
    slots.forEach(({ id, sel }) => {
      if (document.getElementById(id)) return;
      const host = document.querySelector(sel);
      if (host) host.insertBefore(makeInlineSidebarBtn(id), host.firstChild);
    });
  }

  function upgradeFormulaHeroIcons() {
    const map = [
      ['formula-return-btn', ICO.back, 'আগের পেজে ফিরে যাও'],
      ['formula-toggle-add-btn', ICO.plus, 'নতুন সূত্র যোগ করো'],
      ['formula-col-studio-btn', ICO.cols, 'কলাম ও ভিউ সেটিংস'],
      ['formula-hero-font-btn', ICO.font, 'বাংলা ও ম্যাথ ফন্ট'],
      ['formula-fullscreen-btn', ICO.fs, 'ফুলস্ক্রিন মোড'],
      ['formula-more-tools-btn', ICO.more, 'আরও টুলস ও অপশন']
    ];
    map.forEach(([id, svgHtml, tip]) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      // If JS overwrote innerHTML (e.g. #formula-return-btn changing to ← ড্যাশবোর্ড), restore icon cleanly!
      const hasIcon = id === 'formula-hero-font-btn' ? !!btn.querySelector('.v86-keep') : !!btn.querySelector('svg.v86-ico');
      if (btn.dataset.v86Iconized && hasIcon) return;
      btn.dataset.v86Iconized = '1';
      const origTxt = (btn.textContent || '').trim().replace(/\s+/g, ' ');
      const effectiveTip = (id === 'formula-return-btn' && origTxt) ? origTxt.replace(/^[←‹]\s*/, '') + ' এ ফিরে যাও' : tip;
      btn.setAttribute('title', effectiveTip);
      btn.setAttribute('aria-label', effectiveTip);
      btn.innerHTML = `${svgHtml}<span class="v85-lbl-text" style="font-size:11.5px;font-weight:700;">${origTxt}</span>`;
    });
  }

  function upgradeFlowAndFilterIcons() {
    const hideBtn = document.getElementById('fl-quiz-toggle');
    if (hideBtn && !hideBtn.dataset.v86Iconized) {
      hideBtn.dataset.v86Iconized = '1';
      hideBtn.setAttribute('title', 'উৎপাদ লুকাও / দেখাও');
      hideBtn.setAttribute('aria-label', 'উৎপাদ লুকাও বা দেখাও');
      hideBtn.innerHTML = `${ICO.eyeOff}<span class="v85-lbl-text">হাইড</span>`;
      window.PallaDrawIcon?.(hideBtn.querySelector('svg'),hideBtn.classList.contains('active')?'eyeOff':'eye');
    }
    ['fl-unified-filter-btn', 'gr-unified-filter-btn'].forEach((id) => {
      const b = document.getElementById(id);
      if (!b || b.dataset.v86Iconized) return;
      b.dataset.v86Iconized = '1';
      b.setAttribute('title', 'ফিল্টার ও বাছাই');
      b.setAttribute('aria-label', 'ফিল্টার ও বাছাই');
      b.innerHTML = `${ICO.funnel}<span class="v85-lbl-text">ফিল্টার</span>`;
    });
    // Style delete icon ONLY — NEVER move or detach sibling প্রশ্ন (N) buttons!
    document.querySelectorAll('#fl-list [data-fl-del], #view-flow [data-fl-del]').forEach((del) => {
      if (del.dataset.v86Trash) return;
      del.dataset.v86Trash = '1';
      del.setAttribute('title', 'ফ্লোচার্ট মুছো');
      del.setAttribute('aria-label', 'ফ্লোচার্ট মুছো');
      del.innerHTML = ICO.trash;
    });
  }

  function injectLabelModeCard() {
    if (document.getElementById('v85-appearance-card')) return;
    const anchor = document.getElementById('dsb-pref-card') || document.getElementById('palla-compact-ctrl-bar')?.closest('div.p-2\\.5');
    if (!anchor || !anchor.parentElement) return;
    const card = document.createElement('div');
    card.id = 'v85-appearance-card';
    card.innerHTML =
      '<span class="v85-app-lbl">আইকন লেবেল</span>' +
      '<div class="v85-seg-grp" role="group" aria-label="টুলবার আইকন লেবেল মোড">' +
        '<button type="button" class="v85-seg-btn" data-v85-lbl="icon-only" title="শুধু আইকন">আইকন</button>' +
        '<button type="button" class="v85-seg-btn" data-v85-lbl="hover-label" title="হোভার করলে নাম">হোভার</button>' +
        '<button type="button" class="v85-seg-btn" data-v85-lbl="always-label" title="সবসময় লেখা">লেখা</button>' +
      '</div>';
    anchor.insertAdjacentElement('afterend', card);
    card.addEventListener('click', (e) => {
      const lb = e.target.closest('[data-v85-lbl]');
      if (lb) applyLabelMode(lb.getAttribute('data-v85-lbl'));
    });
    applyLabelMode();
  }

  /* ---- Unified Material Expressive Tooltip (Smart Delay + Warm Handoff + Caret!) ---- */
  function setupHoverTooltip() {
    if (document.getElementById('palla-ico-tip')) return;
    const tip = document.createElement('div');
    tip.id = 'palla-ico-tip';
    tip.setAttribute('role', 'tooltip');
    tip.innerHTML = '<span class="pit-text"></span><kbd class="pit-kbd" hidden></kbd><span class="pit-arrow" aria-hidden="true"></span>';
    document.body.append(tip);
    const txtEl = tip.querySelector('.pit-text');
    const kbdEl = tip.querySelector('.pit-kbd');
    const arrowEl = tip.querySelector('.pit-arrow');
    const selector = '.palla-inline-sb-btn,.puvf-trigger-btn,.palla-uh-fs-btn,#formula-hero-header button,#fl-quiz-toggle,#sidebar.dsb-rail .nav-item,[data-voice-badge][title],.victory-omr-btn[title],.victory-q-chip[title],#victory-rematch-btn[title],button[aria-label],button[title],button[data-kbd],a[title]';
    const hoverDevice = matchMedia('(any-hover: hover)');
    let active = null, timer = 0, lastHideAt = 0, title = '';

    function hide(markWarm = false) {
      if (!active && !timer) return;
      clearTimeout(timer); timer = 0;
      if (active) {
        if (title && !active.hasAttribute('title')) active.title = title;
        active.removeAttribute('data-m-tip');
        if (active.getAttribute('aria-describedby') === tip.id) active.removeAttribute('aria-describedby');
      }
      active = null;
      title = '';
      if (tip.classList.contains('is-shown')) {
        if (markWarm) lastHideAt = performance.now();
        tip.classList.remove('is-shown');
      }
    }

    function placeTip(b) {
      const r = b.getBoundingClientRect();
      const w = tip.offsetWidth || 120;
      const h = tip.offsetHeight || 36;
      const cx = r.left + r.width / 2;
      const x = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2));
      const below = r.bottom + h + 14 <= innerHeight;
      const y = below ? r.bottom + 9 : Math.max(8, r.top - h - 9);
      const ax = Math.max(12, Math.min(w - 12, cx - x));
      tip.dataset.side = below ? 'bottom' : 'top';
      tip.style.setProperty('--pit-ax', `${Math.round(ax)}px`);
      tip.style.transformOrigin = `${Math.round(ax)}px ${below ? 'top' : 'bottom'}`;
      tip.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
      if (arrowEl) arrowEl.style.left = `${Math.round(ax)}px`;
    }

    function enter(e) {
      if (e.pointerType === 'touch' || (e.type === 'pointerover' && (window.__pallaIsScrolling || !hoverDevice.matches))) return;
      const b = e.target.closest?.(selector);
      if (!b || active === b || b.closest('.math-render,.battle-option-btn,[data-qp-kind],[data-pqb-goto-formula],[data-pqb-goto-graph],[data-pqb-goto-flow]') ||
        (e.type === 'focusin' && !b.matches(':focus-visible'))) return;
      // Allow tooltip on disabled rematch button so users learn why it is locked
      if (b.disabled && b.id !== 'victory-rematch-btn') return;
      const key = document.documentElement.classList.contains('hide-kbd-hints') ? '' : (b.dataset.kbd || '');
      const label = (b.title || b.getAttribute('aria-label') || b.querySelector('.truncate')?.textContent || '').trim();
      if (!key && (!label || label === b.textContent.trim())) return;
      const wasWarm = tip.classList.contains('is-shown') || (performance.now() - lastHideAt < 260);
      hide(true);
      active = b; title = b.title || '';
      if (title) b.removeAttribute('title');
      if (!b.hasAttribute('aria-label') && !b.textContent.trim()) b.setAttribute('aria-label', label);
      b.dataset.mTip = '1';
      const showNow = () => {
        if (active !== b || !b.isConnected || !b.getClientRects().length) return hide(false);
        const suffix = '[' + key + ']';
        txtEl.textContent = key && label.endsWith(suffix) ? label.slice(0, -suffix.length).trim() : label;
        if (key && key !== label) {
          kbdEl.textContent = key;
          kbdEl.hidden = false;
        } else {
          kbdEl.hidden = true;
          kbdEl.textContent = '';
        }
        if (!b.hasAttribute('aria-describedby')) b.setAttribute('aria-describedby', tip.id);
        placeTip(b);
        tip.classList.add('is-shown');
      };
      if (e.type === 'focusin' || wasWarm) showNow();
      else timer = setTimeout(showNow, 220);
    }
    hoverDevice.addEventListener('change', () => hide(false));
    document.addEventListener('pointerover', enter, { passive: true });
    document.addEventListener('focusin', enter);
    document.addEventListener('pointerout', (e) => { if (active && !active.contains(e.relatedTarget)) hide(true); }, { passive: true });
    for (const name of ['focusout', 'pointerdown', 'scroll', 'resize', 'blur']) window.addEventListener(name, () => hide(false), { capture: true, passive: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(false); });
  }

  function setupGraphMorePortal() {
    const btn = document.getElementById('graph-more-btn');
    const menu = document.getElementById('graph-more-menu');
    if (!btn || !menu) return;
    if (menu.parentElement !== document.body) document.body.appendChild(menu);
    if (btn.dataset.v88Portal) return;
    btn.dataset.v88Portal = '1';
    const syncPos = () => {
      if (menu.classList.contains('hidden')) return;
      const r = btn.getBoundingClientRect();
      menu.style.position = 'fixed';
      menu.style.top = Math.min(window.innerHeight - 120, Math.round(r.bottom + 6)) + 'px';
      menu.style.right = Math.max(10, Math.round(window.innerWidth - r.right)) + 'px';
      menu.style.left = 'auto';
      menu.style.bottom = 'auto';
      menu.style.width = '220px';
      menu.style.zIndex = '9600';
    };
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      menu.classList.toggle('hidden');
      requestAnimationFrame(syncPos);
    });
    menu.addEventListener('click', (e) => {
      const item = e.target.closest('button, label');
      if (item && item.tagName !== 'LABEL') setTimeout(() => menu.classList.add('hidden'), 60);
    });
    window.addEventListener('resize', syncPos, { passive: true });
    document.addEventListener('click', (e) => {
      if (!menu.classList.contains('hidden') && !e.target.closest('#graph-more-menu') && !e.target.closest('#graph-more-btn')) {
        menu.classList.add('hidden');
      }
    });
  }

  function setupFormulaExtraOpts() {
    const btn = document.getElementById('formula-extra-opts-btn');
    const pop = document.getElementById('formula-extra-opts-pop');
    if (!btn || !pop || btn.dataset.v88Extra) return;
    btn.dataset.v88Extra = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = pop.classList.contains('hidden');
      pop.classList.toggle('hidden', !willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      btn.classList.toggle('is-active', willOpen);
    });
  }

  function runAll() {
    injectInlineSidebarToggles();
    upgradeFormulaHeroIcons();
    upgradeFlowAndFilterIcons();
    injectLabelModeCard();
    setupGraphMorePortal();
    setupFormulaExtraOpts();
  }

  function init() {
    applyLabelMode();
    setupHoverTooltip();
    runAll();
    let t = 0;
    const mo = new MutationObserver(records => {
      // Ignore temporary ink strokes, ripple and KaTeX mutations.
      if (t || !records.some(r => !r.target.closest?.('svg,.katex') &&
          [...r.addedNodes].some(n => n.nodeType === 1 && !n.matches('.material-press') &&
            (n.matches('button,.fl-card') || n.querySelector('button'))))) return;
      t = setTimeout(() => { t = 0; runAll(); }, 180);
    });
    ['view-flow', 'view-graphs', 'view-qbank', 'view-formulas'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { childList: true, subtree: true });
    });
  }

  window.PallaMinimalUI = { getLabelMode, setLabelMode: applyLabelMode, refresh: runAll };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 220), { once: true });
  } else {
    setTimeout(init, 220);
  }
})();
