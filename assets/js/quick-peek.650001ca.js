/* Palla Unified 5-Chip Quick-Peek Engine (v74)
 * One smooth, zero-blur, GPU-friendly hover (PC) + tap/click (Mobile & PC) preview system for ALL 5 chips:
 *   1. ∑ সূত্র     (inline KaTeX formula card)
 *   2. ফ্লোচার্ট   (REAL interactive .ft-tree visual flowchart diagram — same as Flowchart Dashboard!)
 *   3. ∿ গ্রাফ     (adaptive SVG graph preview + click-to-zoom lightbox)
 *   4. টুইস্ট      (amber exam-twist / trap preview card)
 *   5. বিকল্প      (emerald alternative / shortcut preview card)
 * Strict target-ID isolation: reads qid + itemId directly from hovered/clicked button (never bleeds from next card!).
 */
(function () {
  'use strict';

  let showTimer = 0;
  let hideTimer = 0;
  let activeKey = '';
  let activePinned = false;

  const esc = (s) => (window.PallaQBEngine?.escapeHtml
    ? window.PallaQBEngine.escapeHtml(s)
    : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const richInline = (s) => (window.PallaQBEngine?.renderRichMathInline
    ? window.PallaQBEngine.renderRichMathInline(String(s == null ? '' : s))
    : esc(s));

  const richBlock = (s) => (window.PallaQBEngine?.renderRichMathText
    ? window.PallaQBEngine.renderRichMathText(String(s == null ? '' : s))
    : esc(s));

  const bn = (n) => (window.PallaQBEngine?.toBnDigits ? window.PallaQBEngine.toBnDigits(n) : String(n));

  function injectStyles() {
    if (document.getElementById('palla-qp-style')) return;
    const st = document.createElement('style');
    st.id = 'palla-qp-style';
    st.textContent = `
      #palla-qp-scrim { position:fixed; inset:0; z-index:9500; background:rgb(10 8 18 / 0.54); }
      #palla-qp-card {
        position:fixed; z-index:9510; width:min(440px, calc(100vw - 20px)); max-height:min(76vh, 560px);
        display:flex; flex-direction:column; gap:10px; padding:15px 16px; border-radius:22px;
        background:var(--material-high, var(--sc-panel, #1b1821));
        color:var(--sc-ink, #f4f4f5);
        border:1px solid color-mix(in srgb, var(--sc-line, #35303d) 76%, transparent);
        box-shadow:0 18px 44px rgba(0,0,0,0.38); overflow:hidden;
        transform-origin:top center; opacity:0; transform:translate3d(0, 6px, 0) scale(0.96);
        transition:opacity 160ms ease, transform 240ms cubic-bezier(.22,1.24,.36,1);
      }
      #palla-qp-card.is-wide { width:min(740px, calc(100vw - 24px)); }
      #palla-qp-card.is-shown { opacity:1; transform:translate3d(0, 0, 0) scale(1); }
      #palla-qp-card.is-mobile-modal {
        left:10px !important; right:10px !important; width:auto !important;
        bottom:calc(12px + env(safe-area-inset-bottom, 0px)) !important; top:auto !important;
        max-height:78vh !important; border-radius:24px;
      }
      html.light-mode #palla-qp-card { box-shadow:0 16px 38px rgba(15,23,42,0.16); }
      .pqp-hdr { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
      .pqp-badge { display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:750; border:0; background:var(--ex-wash, rgba(255,178,195,0.16)); color:var(--ex-accent, #ffb2c3); }
      .pqp-badge.is-flow { background:var(--ex-wash); color:var(--ex-accent); }
      .pqp-badge.is-graph { background:color-mix(in srgb, var(--sc-sky, #90d5ff) 16%, var(--sc-panel, #101012)); color:var(--sc-sky, #90d5ff); }
      .pqp-badge.is-twist { background:color-mix(in srgb, var(--sc-sun, #ffd28a) 16%, var(--sc-panel, #101012)); color:var(--sc-sun, #ffd28a); }
      .pqp-badge.is-alt { background:var(--sc-mint-wash, rgba(110,231,194,0.14)); color:var(--sc-mint, #6ee7c2); }
      .pqp-title { font-size:14.5px; font-weight:750; line-height:1.38; margin:5px 0 0; color:var(--sc-ink); }
      .pqp-close { width:32px; height:32px; border-radius:999px; border:0; background:var(--material-low, var(--sc-panel)); color:var(--sc-ink); cursor:pointer; font-size:15px; flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; }
      .pqp-close:hover { background:var(--ex-wash); color:var(--ex-accent); }
      .pqp-body { overflow-y:auto; overflow-x:hidden; min-height:0; display:flex; flex-direction:column; gap:9px; padding-right:2px; color:var(--sc-ink); }
      .pqp-media { border-radius:16px; border:1px solid color-mix(in srgb, var(--sc-line) 68%, transparent); background:var(--material-low, var(--sc-bg)); padding:10px; cursor:zoom-in; overflow:hidden; }
      .pqp-media svg { width:100%; height:auto; max-height:220px; display:block; margin:0 auto; }
      .pqp-note-box { border-radius:16px; padding:11px 13px; font-size:13px; line-height:1.6; border:1px solid transparent; background:var(--material-low, var(--sc-panel)); color:var(--sc-ink); }
      .pqp-note-box.is-twist { background:color-mix(in srgb, var(--sc-sun, #ffd28a) 12%, var(--sc-panel)); border-color:color-mix(in srgb, var(--sc-sun, #ffd28a) 30%, transparent); }
      .pqp-note-box.is-alt { background:color-mix(in srgb, var(--sc-mint, #6ee7c2) 12%, var(--sc-panel)); border-color:color-mix(in srgb, var(--sc-mint, #6ee7c2) 30%, transparent); }
      .pqp-foot { display:flex; align-items:center; gap:8px; justify-content:flex-end; }
      .pqp-primary {
        width:100%; min-height:40px; border-radius:999px; border:0; cursor:pointer; font-size:13px; font-weight:750;
        background:var(--ex-accent); color:var(--sc-panel);
        display:inline-flex; align-items:center; justify-content:center; gap:6px;
      }
      .pqp-primary:is(.is-flow,.is-graph) { background:var(--ex-accent); color:var(--sc-panel); }
      .pqp-btn-chip { cursor:pointer !important; transition:border-color 140ms ease, background-color 140ms ease, transform 140ms ease; }
      .pqp-btn-chip:hover { filter:brightness(1.08); }
      .pqp-chip-twist { border-color:color-mix(in srgb, var(--sc-sun, #ffd28a) 38%, transparent) !important; background:color-mix(in srgb, var(--sc-sun, #ffd28a) 13%, var(--sc-panel)) !important; color:var(--sc-sun, #ffd28a) !important; }
      .pqp-chip-alt { border-color:color-mix(in srgb, var(--sc-mint, #6ee7c2) 38%, transparent) !important; background:var(--sc-mint-wash) !important; color:var(--sc-mint, #6ee7c2) !important; }
      @media (max-width:640px) { .pqp-scroll-hint { display:none !important; } }
      html.shanto-mode #palla-qp-card, html.canvas-quietMotion #palla-qp-card { transition:none !important; }
      @media (prefers-reduced-motion: reduce) { #palla-qp-card { transition:none !important; } }
    `;
    document.head.appendChild(st);
  }

  function closePeek() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    activeKey = '';
    activePinned = false;
    document.getElementById('palla-qp-card')?.remove();
    document.getElementById('palla-qp-scrim')?.remove();
  }

  function scheduleHide(ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (activePinned) return;
      closePeek();
    }, ms || 220);
  }

  function findQuestion(qid) {
    if (!qid) return null;
    const all = window.PallaQBankAPI?.getAll?.() || [];
    return all.find((q) => q && q.id === qid) || null;
  }

  function extractAltText(raw) {
    if (!raw) return [];
    const list = [];
    if (Array.isArray(raw.alternatives)) list.push(...raw.alternatives);
    else if (raw.alternative) list.push(raw.alternative);
    if (!list.length) {
      const exp = typeof raw.explanation === 'string'
        ? raw.explanation
        : (raw.explanation?.fullText || raw.explanation?.mainFormula || '');
      const m = String(exp).match(/বিকল্প(?:\s*কৌশল|\s*পদ্ধতি|\s*শর্টকাট)?\s*[:：]\s*([^\n]+)/i);
      if (m && m[1]) list.push(m[1].trim());
    }
    return list.map((x) => String(x || '').trim()).filter(Boolean);
  }

  function extractTwistText(raw) {
    if (!raw) return [];
    const list = [];
    if (Array.isArray(raw.twists)) list.push(...raw.twists);
    else if (raw.twist) list.push(raw.twist);
    return list.map((x) => String(x || '').trim()).filter(Boolean);
  }

  function positionCard(card, anchorEl, isMobile) {
    if (isMobile || !anchorEl) return;
    const ar = anchorEl.getBoundingClientRect();
    const cr = { width:card.offsetWidth, height:card.offsetHeight };
    let left = Math.min(window.innerWidth - cr.width - 12, Math.max(12, ar.right - cr.width));
    if (left < 12) left = 12;
    let top = ar.top - cr.height - 10;
    if (top < 12) top = Math.min(window.innerHeight - cr.height - 12, ar.bottom + 10);
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
    const pivot = Math.max(0, Math.min(cr.width,ar.left + ar.width/2 - left));
    card.style.transformOrigin = `${pivot}px ${top < ar.top ? 'bottom' : 'top'}`;
  }

  function renderAndShow(anchorEl, kind, itemId, qid, opts) {
    injectStyles();
    const pinned = Boolean(opts && opts.pinned);
    const isMobileModal = window.innerWidth <= 640 && pinned;
    const caption = window.PallaGraphCaption || richInline;
    const key = `${kind}:${itemId}:${qid}`;
    if (!pinned && activeKey === key && document.getElementById('palla-qp-card')) return;

    let html = '';
    let isWide = false;
    let onMount = null;

    if (kind === 'flow') {
      const flows = window.PallaFlowAPI?.getAll?.() || [];
      const fcRaw = flows.find((f) => f && f.id === itemId);
      if (!fcRaw) return;
      const fc = window.PallaFlowEngine?.normalizeFlowchart ? window.PallaFlowEngine.normalizeFlowchart(fcRaw) : fcRaw;
      isWide = true;
      const treeHtml = window.PallaFlowEngine?.renderFlowTreeHtml
        ? window.PallaFlowEngine.renderFlowTreeHtml(fc, { compact: true })
        : '';
      const qObj = findQuestion(qid);
      const qLbl = qObj?.number ? `প্রশ্ন #${bn(qObj.number)}` : 'প্রশ্ন ব্যাংক';
      html = `
        <div class="pqp-hdr">
          <div style="min-width:0;">
            <span class="pqp-badge is-flow">ফ্লোচার্ট • ${richInline(fc.root || '')}</span>
            <h3 class="pqp-title">${richInline(fc.title || 'ফ্লোচার্ট')}</h3>
          </div>
          <button type="button" class="pqp-close" data-pqp-close aria-label="বন্ধ করো">×</button>
        </div>
        <div class="pqp-body">
          ${treeHtml}
          <div class="pqp-scroll-hint" style="font-size:10.5px;opacity:0.7;">←→ ডানে-বামে স্ক্রল করে সব শাখা ও তীর দেখো</div>
        </div>
        <div class="pqp-foot">
          <button type="button" class="pqp-primary is-flow" id="pqp-open-full-btn">ফ্লোচার্ট সেকশনে খোলো ↗</button>
        </div>`;
      onMount = (card) => {
        card.querySelector('#pqp-open-full-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          const scrollY = window.scrollY || 0;
          closePeek();
          window.PallaCrossVault?.showReturnPill?.(`← ${qLbl}-এ ফেরো`, 'qbank', scrollY, qid);
          window.PallaFlowAPI?.focusFlow?.(fc.id);
        });
      };
    } else if (kind === 'graph') {
      const graphs = window.PallaGraphsAPI?.getAll?.() || [];
      const g = graphs.find((x) => x && x.id === itemId);
      if (!g) return;
      const svg = g.rawSvg || g.svg || '';
      const safeSvg = window.PallaQBEngine?.sanitizeSvg ? window.PallaQBEngine.sanitizeSvg(svg) : svg;
      const qObj = findQuestion(qid);
      const qLbl = qObj?.number ? `প্রশ্ন #${bn(qObj.number)}` : 'প্রশ্ন ব্যাংক';
      html = `
        <div class="pqp-hdr">
          <div style="min-width:0;">
            <span class="pqp-badge is-graph">∿ গ্রাফ ভান্ডার</span>
            <h3 class="pqp-title">${caption(g.title || 'গ্রাফ')}</h3>
          </div>
          <button type="button" class="pqp-close" data-pqp-close aria-label="বন্ধ করো">×</button>
        </div>
        <div class="pqp-body">
          ${safeSvg ? `<div class="pqp-media" data-pqp-zoom title="বড় করে দেখো">${safeSvg}</div>` : ''}
          ${g.note || g.desc ? `<div style="font-size:12.5px;line-height:1.55;">${caption(g.note || g.desc)}</div>` : ''}
        </div>
        <div class="pqp-foot">
          <button type="button" class="pqp-primary is-graph" id="pqp-open-full-btn">গ্রাফ ভান্ডারে খোলো ↗</button>
        </div>`;
      onMount = (card) => {
        card.querySelector('[data-pqp-zoom]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          window.PallaCrossVault?.openLightbox?.({ svg: safeSvg, title: g.title });
        });
        card.querySelector('#pqp-open-full-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          const scrollY = window.scrollY || 0;
          closePeek();
          window.PallaCrossVault?.showReturnPill?.(`← ${qLbl}-এ ফেরো`, 'qbank', scrollY, qid);
          window.PallaGraphsAPI?.focusGraph?.(g.id);
        });
      };
    } else if (kind === 'twist') {
      const qObj = findQuestion(qid);
      const twists = extractTwistText(qObj);
      if (!twists.length) return;
      html = `
        <div class="pqp-hdr">
          <div style="min-width:0;">
            <span class="pqp-badge is-twist">⚡ ঘোরানো / টুইস্ট (${bn(twists.length)})</span>
            <h3 class="pqp-title">প্রশ্ন ঘুরিয়ে দিলে কী হবে?</h3>
          </div>
          <button type="button" class="pqp-close" data-pqp-close aria-label="বন্ধ করো">×</button>
        </div>
        <div class="pqp-body">
          ${twists.map((t) => `<div class="pqp-note-box is-twist">${richBlock(t)}</div>`).join('')}
        </div>
        <div class="pqp-foot">
          <button type="button" class="pqp-primary" id="pqp-open-full-btn">সম্পূর্ণ ব্যাখ্যা খোলো ▾</button>
        </div>`;
      onMount = (card) => {
        card.querySelector('#pqp-open-full-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          closePeek();
          const qCard = document.querySelector(`.pqb-card[data-pqb-card="${CSS && CSS.escape ? CSS.escape(qid) : qid}"]`);
          const expBtn = qCard?.querySelector('[data-pqb-foot-toggle]');
          if (expBtn && expBtn.getAttribute('aria-expanded') !== 'true') expBtn.click();
        });
      };
    } else if (kind === 'alt') {
      const qObj = findQuestion(qid);
      const alts = extractAltText(qObj);
      if (!alts.length) return;
      html = `
        <div class="pqp-hdr">
          <div style="min-width:0;">
            <span class="pqp-badge is-alt">✦ বিকল্প কৌশল / শর্টকাট (${bn(alts.length)})</span>
            <h3 class="pqp-title">দ্রুত সমাধানের টিপস</h3>
          </div>
          <button type="button" class="pqp-close" data-pqp-close aria-label="বন্ধ করো">×</button>
        </div>
        <div class="pqp-body">
          ${alts.map((a) => `<div class="pqp-note-box is-alt">${richBlock(a)}</div>`).join('')}
        </div>
        <div class="pqp-foot">
          <button type="button" class="pqp-primary" id="pqp-open-full-btn">সম্পূর্ণ ব্যাখ্যা খোলো ▾</button>
        </div>`;
      onMount = (card) => {
        card.querySelector('#pqp-open-full-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          closePeek();
          const qCard = document.querySelector(`.pqb-card[data-pqb-card="${CSS && CSS.escape ? CSS.escape(qid) : qid}"]`);
          const expBtn = qCard?.querySelector('[data-pqb-foot-toggle]');
          if (expBtn && expBtn.getAttribute('aria-expanded') !== 'true') expBtn.click();
        });
      };
    }

    if (!html) return;
    closePeek();
    // Always close Formula Peek card so two hover cards NEVER overlap or fight!
    document.getElementById('pqb-formula-peek')?.remove();
    document.getElementById('pqb-formula-peek-scrim')?.remove();
    activeKey = key;
    activePinned = pinned;

    if (isMobileModal) {
      const scrim = document.createElement('div');
      scrim.id = 'palla-qp-scrim';
      scrim.addEventListener('click', closePeek);
      document.body.appendChild(scrim);
    }

    const card = document.createElement('div');
    card.id = 'palla-qp-card';
    card.setAttribute('role', 'dialog');
    card.dataset.qpKind = kind;
    card.dataset.qpQid = qid || '';
    if (isWide) card.classList.add('is-wide');
    if (isMobileModal) card.classList.add('is-mobile-modal');
    card.innerHTML = html;

    card.querySelector('[data-pqp-close]')?.addEventListener('click', (e) => { e.stopPropagation(); closePeek(); });
    card.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !activePinned) scheduleHide(200); });
    card.addEventListener('click', (e) => e.stopPropagation());

    document.body.appendChild(card);
    if (typeof onMount === 'function') onMount(card);
    positionCard(card, anchorEl, isMobileModal);
    if (isMobileModal) card.style.transformOrigin='center bottom';
    card.classList.add('is-shown');
    if (!document.documentElement.matches('.shanto-mode,.canvas-quietMotion') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Play on insertion even if the browser coalesces the first style update.
      card.animate([
        {scale:'.955', opacity:0, easing:'cubic-bezier(.2,.7,.25,1)'},
        {scale:'1.009', opacity:1, offset:.58, easing:'ease-out'},
        {scale:'1', opacity:1}
      ],{duration:285,id:'palla-peek-spring'});
    }
  }

  /* ---- Global Delegated Hover (PC) + Click (PC/Mobile) Listeners (pointerover/out prevents child-span flicker!) ---- */
  function wireDelegation() {
    document.addEventListener('pointerover', (e) => {
        if (window.__pallaIsScrolling) return;
      if (e.pointerType !== 'mouse') return;
      const btn = e.target?.closest?.('[data-qp-kind], [data-cv-open="flow"], [data-cv-open="graph"]');
      if (!btn || btn.closest('#palla-qp-card') || btn.closest('#palla-peek-drawer')) return;
      if (e.relatedTarget && btn.contains(e.relatedTarget)) return; // ignore internal span moves!
      const kind = btn.dataset.qpKind || btn.dataset.cvOpen;
      const itemId = btn.dataset.qpId || btn.dataset.cvId || '';
      const qid = btn.dataset.qpQid || btn.dataset.cvFromQ || btn.closest('[data-pqb-card]')?.dataset.pqbCard || '';
      if (!kind || !qid) return;
      const key = `${kind}:${itemId}:${qid}`;
      clearTimeout(hideTimer);
      if (activeKey === key && document.getElementById('palla-qp-card')) return;
      clearTimeout(showTimer);
      showTimer = setTimeout(() => renderAndShow(btn, kind, itemId, qid, { pinned: false }), 140);
    }, true);

    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse') return;
      const btn = e.target?.closest?.('[data-qp-kind], [data-cv-open="flow"], [data-cv-open="graph"]');
      if (!btn) return;
      if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
      clearTimeout(showTimer);
      scheduleHide(260);
    }, true);

    window.addEventListener('scroll', () => {
      if (!activePinned && document.getElementById('palla-qp-card')) closePeek();
    }, { passive: true });

    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-qp-kind], [data-cv-open="flow"], [data-cv-open="graph"]');
      if (btn && !btn.closest('#palla-qp-card') && !btn.closest('#palla-peek-drawer')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        const kind = btn.dataset.qpKind || btn.dataset.cvOpen;
        const itemId = btn.dataset.qpId || btn.dataset.cvId || '';
        const qid = btn.dataset.qpQid || btn.dataset.cvFromQ || btn.closest('[data-pqb-card]')?.dataset.pqbCard || '';
        renderAndShow(btn, kind, itemId, qid, { pinned: true });
        return;
      }
      if (!e.target?.closest?.('#palla-qp-card')) closePeek();
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePeek();
    });
  }

  injectStyles();
  wireDelegation();

  window.PallaQuickPeek = {
    open: renderAndShow,
    close: closePeek,
    extractAltText,
    extractTwistText
  };
})();
