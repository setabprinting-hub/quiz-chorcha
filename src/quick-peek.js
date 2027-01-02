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
      #palla-qp-scrim { position:fixed; inset:0; z-index:9500; background:rgba(2,6,23,0.62); }
      #palla-qp-card {
        position:fixed; z-index:9510; width:min(440px, calc(100vw - 20px)); max-height:min(76vh, 560px);
        display:flex; flex-direction:column; gap:10px; padding:13px 14px; border-radius:16px;
        background:#0b1220; color:#e2e8f0; border:1px solid #2b3b55;
        box-shadow:0 20px 44px rgba(2,6,23,0.58); overflow:hidden;
        transform-origin:top center; opacity:0; transform:translate3d(0, 6px, 0) scale(0.98);
        transition:none;
      }
      #palla-qp-card.is-wide { width:min(740px, calc(100vw - 24px)); }
      #palla-qp-card.is-shown { opacity:1; transform:translate3d(0, 0, 0) scale(1); }
      #palla-qp-card.is-mobile-modal {
        left:10px !important; right:10px !important; width:auto !important;
        bottom:calc(12px + env(safe-area-inset-bottom, 0px)) !important; top:auto !important;
        max-height:78vh !important; border-radius:18px;
      }
      html.light-mode #palla-qp-card { background:#ffffff; color:#0f172a; border-color:#cbd5e1; box-shadow:0 18px 40px rgba(15,23,42,0.18); }
      .pqp-hdr { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
      .pqp-badge { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:800; border:1px solid transparent; }
      .pqp-badge.is-flow { background:rgba(192,38,211,0.16); border-color:rgba(217,70,239,0.45); color:#f0abfc; }
      .pqp-badge.is-graph { background:rgba(14,165,233,0.16); border-color:rgba(56,189,248,0.45); color:#7dd3fc; }
      .pqp-badge.is-twist { background:rgba(245,158,11,0.16); border-color:rgba(251,191,36,0.48); color:#fde68a; }
      .pqp-badge.is-alt { background:rgba(16,185,129,0.15); border-color:rgba(52,211,153,0.45); color:#a7f3d0; }
      html.light-mode .pqp-badge.is-flow { background:#fae8ff; color:#86198f; border-color:#d946ef; }
      html.light-mode .pqp-badge.is-graph { background:#e0f2fe; color:#0369a1; border-color:#38bdf8; }
      html.light-mode .pqp-badge.is-twist { background:#fef3c7; color:#92400e; border-color:#f59e0b; }
      html.light-mode .pqp-badge.is-alt { background:#d1fae5; color:#065f46; border-color:#10b981; }
      .pqp-title { font-size:14.5px; font-weight:800; line-height:1.35; margin:4px 0 0; }
      .pqp-close { width:28px; height:28px; border-radius:9px; border:1px solid #2b3b55; background:#141e30; color:#cbd5e1; cursor:pointer; font-size:14px; flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; }
      html.light-mode .pqp-close { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      .pqp-body { overflow-y:auto; overflow-x:hidden; min-height:0; display:flex; flex-direction:column; gap:9px; padding-right:2px; }
      .pqp-media { border-radius:11px; border:1px solid #223047; background:#090f1c; padding:10px; cursor:zoom-in; overflow:hidden; }
      html.light-mode .pqp-media { background:#f8fafc; border-color:#cbd5e1; }
      .pqp-media svg { width:100%; height:auto; max-height:220px; display:block; margin:0 auto; }
      .pqp-note-box { border-radius:11px; padding:10px 12px; font-size:13px; line-height:1.6; border:1px solid transparent; }
      .pqp-note-box.is-twist { background:rgba(245,158,11,0.1); border-color:rgba(245,158,11,0.38); color:#fef3c7; }
      .pqp-note-box.is-alt { background:rgba(16,185,129,0.1); border-color:rgba(16,185,129,0.36); color:#d1fae5; }
      html.light-mode .pqp-note-box.is-twist { background:#fffbeb; border-color:#f59e0b; color:#78350f; }
      html.light-mode .pqp-note-box.is-alt { background:#ecfdf5; border-color:#10b981; color:#064e3b; }
      .pqp-foot { display:flex; align-items:center; gap:8px; justify-content:flex-end; }
      .pqp-primary {
        width:100%; height:36px; border-radius:10px; border:0; cursor:pointer; font-size:12.5px; font-weight:800;
        background:linear-gradient(90deg, #4f46e5, #7c3aed); color:#ffffff;
        display:inline-flex; align-items:center; justify-content:center; gap:6px;
      }
      .pqp-primary.is-flow { background:linear-gradient(90deg, #c026d3, #be123c); }
      .pqp-primary.is-graph { background:linear-gradient(90deg, #0284c7, #2563eb); }
      .pqp-btn-chip { cursor:pointer !important; transition:border-color 120ms ease, transform 120ms ease; }
      .pqp-btn-chip:hover { filter:brightness(1.14); }
      .pqp-chip-twist { border-color:rgba(251,191,36,0.45) !important; background:rgba(245,158,11,0.14) !important; color:#fde68a !important; }
      .pqp-chip-alt { border-color:rgba(52,211,153,0.45) !important; background:rgba(16,185,129,0.14) !important; color:#a7f3d0 !important; }
      html.light-mode .pqp-chip-twist { background:#fef3c7 !important; color:#92400e !important; border-color:#f59e0b !important; }
      html.light-mode .pqp-chip-alt { background:#d1fae5 !important; color:#065f46 !important; border-color:#10b981 !important; }
      @media (max-width:640px) { .pqp-scroll-hint { display:none !important; } }
      html.shanto-mode #palla-qp-card { transition:none !important; }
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
