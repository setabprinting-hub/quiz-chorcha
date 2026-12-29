/* ============================================================================
   Palla v85 — Icon-First Minimalist UI, Label Mode & Accent Controller
   - Default label mode: 'icon-only' (cleanest Chorcha/Linear look, zero clutter)
     Options: 'icon-only' | 'hover-label' | 'always-label'
   - Accent palette: 'teal' (DEFAULT Calm Academic Teal) | 'indigo' | 'mono'
   - Google Sheets funnel filter icon everywhere
   - Right-aligned Flowchart card delete/question icon cluster (no floating মুছো!)
   - Smooth floating desktop hover tooltip (#palla-ico-tip)
   ============================================================================ */
(function () {
  'use strict';

  const LABEL_KEY = 'palla_label_mode';
  const ACCENT_KEY = 'palla_accent_palette';

  const FUNNEL_SVG = '<svg class="v85-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg>';
  const TRASH_SVG = '<svg class="v85-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';

  function getLabelMode() {
    try {
      const v = localStorage.getItem(LABEL_KEY);
      if (v === 'icon-only' || v === 'hover-label' || v === 'always-label') return v;
    } catch (_) {}
    return 'icon-only';
  }

  function getAccent() {
    try {
      const v = localStorage.getItem(ACCENT_KEY);
      if (v === 'teal' || v === 'indigo' || v === 'mono') return v;
    } catch (_) {}
    return 'teal';
  }

  function applyPrefs(labelMode, accent) {
    const lm = labelMode || getLabelMode();
    const ac = accent || getAccent();
    const root = document.documentElement;
    root.setAttribute('data-palla-labels', lm);
    root.setAttribute('data-palla-accent', ac);
    try {
      localStorage.setItem(LABEL_KEY, lm);
      localStorage.setItem(ACCENT_KEY, ac);
    } catch (_) {}
    document.querySelectorAll('[data-v85-lbl]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v85-lbl') === lm);
    });
    document.querySelectorAll('[data-v85-acc]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v85-acc') === ac);
    });
  }

  function upgradeFilterButtons() {
    ['fl-unified-filter-btn', 'gr-unified-filter-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.v85Funnel) return;
      btn.dataset.v85Funnel = '1';
      btn.setAttribute('title', 'ফিল্টার ও বাছাই');
      btn.setAttribute('aria-label', 'ফিল্টার ও বাছাই');
      btn.innerHTML = `${FUNNEL_SVG}<span class="v85-lbl-text">ফিল্টার</span>`;
    });
    // Also clean QBank filter button with crisp Google Sheets funnel icon
    const qbFilter = document.querySelector('#palla-qb-sticky-bar [data-pqb-action="filter"], #pqb-filter-open-btn');
    if (qbFilter && !qbFilter.dataset.v85Funnel) {
      qbFilter.dataset.v85Funnel = '1';
      const txt = (qbFilter.textContent || '').trim();
      qbFilter.setAttribute('title', txt || 'ফিল্টার ও বাছাই');
      qbFilter.insertAdjacentHTML('afterbegin', FUNNEL_SVG + ' ');
    }
  }

  function tidyFlowchartCardHeaders() {
    document.querySelectorAll('#fl-list .ft-board, #view-flow .ft-board').forEach((card) => {
      const del = card.querySelector('[data-fl-del]');
      if (!del || del.dataset.v85Tidied) return;
      del.dataset.v85Tidied = '1';
      del.classList.add('v85-fl-del');
      del.setAttribute('title', 'ফ্লোচার্ট মুছো');
      del.setAttribute('aria-label', 'ফ্লোচার্ট মুছো');
      del.innerHTML = TRASH_SVG;

      // Group delete icon cleanly beside the right-side question link pill
      const qBtn = card.querySelector('[data-fl-qs], .palla-link-chip.is-question, button[title*="প্রশ্ন"]');
      if (qBtn && qBtn.parentElement && qBtn.parentElement !== del.parentElement) {
        const hdr = del.closest('div.flex') || qBtn.closest('div.flex');
        if (hdr) {
          let grp = hdr.querySelector('.v85-fl-actions');
          if (!grp) {
            grp = document.createElement('div');
            grp.className = 'v85-fl-actions';
            hdr.appendChild(grp);
          }
          grp.appendChild(qBtn);
          grp.appendChild(del);
        }
      }
    });
  }

  function injectAppearanceCard() {
    if (document.getElementById('v85-appearance-card')) return;
    const anchor = document.getElementById('dsb-pref-card') || document.getElementById('palla-compact-ctrl-bar')?.closest('div.p-2\\.5');
    if (!anchor || !anchor.parentElement) return;

    const card = document.createElement('div');
    card.id = 'v85-appearance-card';
    card.innerHTML =
      '<div class="v85-app-row">' +
        '<span class="v85-app-lbl">থিম রং</span>' +
        '<div style="display:inline-flex;align-items:center;gap:6px;">' +
          '<button type="button" class="v85-acc-dot" data-v85-acc="teal" style="background:#14b8a6;" title="Calm Teal (শিক্ষা-ফোকাস)"></button>' +
          '<button type="button" class="v85-acc-dot" data-v85-acc="indigo" style="background:#6366f1;" title="Academic Indigo"></button>' +
          '<button type="button" class="v85-acc-dot" data-v85-acc="mono" style="background:#94a3b8;" title="Minimal Monochrome"></button>' +
        '</div>' +
      '</div>' +
      '<div class="v85-app-row">' +
        '<span class="v85-app-lbl">আইকন লেবেল</span>' +
        '<div class="v85-seg-grp">' +
          '<button type="button" class="v85-seg-btn" data-v85-lbl="icon-only" title="শুধু আইকন">আইকন</button>' +
          '<button type="button" class="v85-seg-btn" data-v85-lbl="hover-label" title="হোভার করলে নাম">হোভার</button>' +
          '<button type="button" class="v85-seg-btn" data-v85-lbl="always-label" title="সবসময় লেখা">লেখা</button>' +
        '</div>' +
      '</div>';

    anchor.insertAdjacentElement('afterend', card);
    card.addEventListener('click', (e) => {
      const ab = e.target.closest('[data-v85-acc]');
      if (ab) {
        applyPrefs(null, ab.getAttribute('data-v85-acc'));
        return;
      }
      const lb = e.target.closest('[data-v85-lbl]');
      if (lb) {
        applyPrefs(lb.getAttribute('data-v85-lbl'), null);
      }
    });
    applyPrefs();
  }

  /* ---- Smooth Desktop Hover Tooltip Portal ---- */
  function setupHoverTooltip() {
    if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
    if (document.getElementById('palla-ico-tip')) return;
    const tip = document.createElement('div');
    tip.id = 'palla-ico-tip';
    document.body.appendChild(tip);

    let activeEl = null;
    const hide = () => {
      activeEl = null;
      tip.classList.remove('is-shown');
    };
    document.addEventListener('pointerover', (e) => {
      const lm = document.documentElement.getAttribute('data-palla-labels') || 'icon-only';
      const inRail = e.target.closest?.('#sidebar.dsb-rail .nav-item');
      if (lm !== 'hover-label' && !inRail) return;
      const tgt = e.target.closest?.('button[title], button[aria-label], .puvf-trigger-btn, .palla-uh-fs-btn');
      if (!tgt) return;
      const text = (tgt.getAttribute('title') || tgt.getAttribute('aria-label') || '').trim();
      if (!text) return;
      activeEl = tgt;
      tip.textContent = text;
      const r = tgt.getBoundingClientRect();
      const x = Math.max(8, Math.min(window.innerWidth - 180, r.left + r.width / 2 - tip.offsetWidth / 2));
      const y = (r.bottom + 36 < window.innerHeight) ? (r.bottom + 6) : Math.max(8, r.top - 30);
      tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      tip.classList.add('is-shown');
    }, { passive: true });
    document.addEventListener('pointerout', (e) => {
      if (activeEl && !activeEl.contains(e.relatedTarget)) hide();
    }, { passive: true });
    window.addEventListener('scroll', hide, { passive: true });
  }

  function runPasses() {
    upgradeFilterButtons();
    tidyFlowchartCardHeaders();
    injectAppearanceCard();
  }

  function init() {
    applyPrefs();
    setupHoverTooltip();
    runPasses();
    let t = 0;
    const mo = new MutationObserver(() => {
      if (t) return;
      t = setTimeout(() => {
        t = 0;
        upgradeFilterButtons();
        tidyFlowchartCardHeaders();
        injectAppearanceCard();
      }, 160);
    });
    const fl = document.getElementById('view-flow');
    const gr = document.getElementById('view-graphs');
    const qb = document.getElementById('view-qbank');
    [fl, gr, qb].forEach((el) => { if (el) mo.observe(el, { childList: true, subtree: true }); });
  }

  window.PallaMinimalUI = {
    getLabelMode,
    setLabelMode: (m) => applyPrefs(m, null),
    getAccent,
    setAccent: (a) => applyPrefs(null, a),
    refresh: runPasses
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 240), { once: true });
  } else {
    setTimeout(init, 240);
  }
})();
