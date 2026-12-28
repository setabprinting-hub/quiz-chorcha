/* ============================================================================
   Palla Book-Sheet Native Aligned Sticky Header & Resizable Columns
   + Formula <-> Exam Question Count Badge Engine
   - REMOVES duplicate floating #palla-sheet-sticky-bar overlay (which misaligned
     & floated mid-screen cutting across rows!)
   - Attaches pointer drag-to-resize grips directly onto REAL .formula-book-table
     <thead> <th> cells — 100.0% pixel-aligned with actual table columns ALWAYS!
   - Tracks --palla-bar-vis-h (0px when top bar hidden, barH when revealed) so
     sticky <thead> hugs flush with ZERO gap!
   - Persists custom widths/density/font/wrap in localStorage['palla_sheet_prefs_v1']
   ============================================================================ */
(function () {
  'use strict';

  const PREF_KEY = 'palla_sheet_prefs_v1';
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (v) => String(v == null ? '' : v).replace(/[0-9]/g, (d) => BN[Number(d)]);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const DEFAULT_COLS = [
    { key: 'serial',  label: 'ক্রম',            w: 52,  min: 42,  vis: true },
    { key: 'title',   label: 'বস্তু ও চিত্র',   w: 190, min: 110, vis: true },
    { key: 'latex',   label: 'সূত্র (LaTeX)',   w: 360, min: 200, vis: true },
    { key: 'vars',    label: 'পরিচিতি',         w: 240, min: 130, vis: true },
    { key: 'unit',    label: 'একক',             w: 90,  min: 60,  vis: true },
    { key: 'actions', label: 'অ্যাকশন',         w: 100, min: 70,  vis: true }
  ];

  let prefs = { colWidths: {}, density: 'std', wrapEq: true, fontScale: 100 };
  function loadPrefs() {
    try {
      const s = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (s && typeof s === 'object') {
        if (s.colWidths && typeof s.colWidths === 'object') prefs.colWidths = s.colWidths;
        if (['compact', 'std', 'lg'].includes(s.density)) prefs.density = s.density;
        if (typeof s.wrapEq === 'boolean') prefs.wrapEq = s.wrapEq;
        if (Number.isFinite(Number(s.fontScale))) prefs.fontScale = Math.max(80, Math.min(135, Number(s.fontScale)));
      }
    } catch (e) {}
  }
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  function applyColVars() {
    const r = document.documentElement;
    r.setAttribute('data-bs-density', prefs.density);
    r.setAttribute('data-bs-wrap-eq', prefs.wrapEq ? '1' : '0');
    r.style.setProperty('--bs-font-scale', (prefs.fontScale / 100).toFixed(2));
    Object.entries(prefs.colWidths || {}).forEach(([k, w]) => {
      if (Number.isFinite(Number(w)) && Number(w) >= 40) {
        r.style.setProperty(`--bs-col-${k}`, `${Math.round(Number(w))}px`);
      }
    });
  }

  /* ---- Formula <-> Exam Question Inverted Index ---- */
  let examIndexCache = { sig: '', byFormula: new Map() };
  function buildExamIndex() {
    const qs = (window.PallaQBankAPI && window.PallaQBankAPI.getAll) ? window.PallaQBankAPI.getAll() : [];
    const fs = (window.PallaStore && window.PallaStore.getAllFormulas) ? window.PallaStore.getAllFormulas() : [];
    const sig = `${qs.length}_${fs.length}_${qs[0]?.id || ''}_${qs[qs.length - 1]?.id || ''}`;
    if (examIndexCache.sig === sig && sig !== '0_0__') return examIndexCache.byFormula;
    const map = new Map();
    const add = (fid, q) => {
      if (!fid || !q?.id) return;
      if (!map.has(fid)) map.set(fid, new Map());
      map.get(fid).set(q.id, q);
    };
    qs.forEach((q) => {
      if (Array.isArray(q.formulaIds)) q.formulaIds.forEach((fid) => add(fid, q));
    });
    fs.forEach((f) => {
      const cv = window.PallaCrossVault?.getLinksForFormula?.(f.id);
      if (cv?.questionIds?.length) {
        cv.questionIds.forEach((qid) => {
          const q = qs.find((x) => x.id === qid);
          if (q) add(f.id, q);
        });
      }
    });
    examIndexCache = { sig, byFormula: map };
    return map;
  }
  function getExamsForFormula(fid) {
    const qMap = buildExamIndex().get(fid);
    return qMap ? Array.from(qMap.values()) : [];
  }
  function plainSnippet(s, maxLen) {
    const txt = String(s || '')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
      .replace(/\\(?:circ|degree)/g, '°')
      .replace(/\\[a-zA-Z]+/g, '').replace(/\$+/g, '').replace(/[{}]/g, '')
      .replace(/\s+/g, ' ').trim();
    const m = maxLen || 64;
    return txt.length > m ? txt.slice(0, m) + '…' : txt;
  }
  function getPracticeMark(qid) {
    try {
      const s = JSON.parse(localStorage.getItem('palla_qbank_practice_v1') || '{}');
      if (s.marks && Object.prototype.hasOwnProperty.call(s.marks, qid)) return s.marks[qid];
    } catch (e) {}
    return null;
  }

  /* ---- Formula -> Exam Questions Hover/Tap Preview Popover ---- */
  let popHideTimer = 0;
  function closeExamPop() {
    clearTimeout(popHideTimer);
    document.getElementById('palla-fex-pop')?.remove();
  }
  function showExamPopover(anchor, fid, formulaTitle, pinned) {
    const qs = getExamsForFormula(fid);
    closeExamPop();
    const pop = document.createElement('div');
    pop.id = 'palla-fex-pop';
    pop.setAttribute('role', 'dialog');
    pop.style.cssText = 'position:fixed;z-index:9200;width:min(340px,calc(100vw - 24px));max-height:360px;overflow:auto;border-radius:14px;border:1px solid var(--pt-border-strong);background:var(--pt-surface-solid);color:var(--pt-text);box-shadow:0 12px 32px rgba(0,0,0,0.4);padding:12px;';

    const rows = qs.slice(0, 8).map((q) => {
      const ex = q.exams && q.exams[0] ? `${q.exams[0].institution || ''} ${q.exams[0].year || ''}`.trim() : (q.reference || 'পরীক্ষা');
      const mark = getPracticeMark(q.id);
      const dotCol = mark === null ? '#64748b' : (mark === q.correctIndex ? '#10b981' : '#f43f5e');
      return `<div style="display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:9px;border:1px solid var(--pt-border);background:var(--pt-surface-elev);font-size:11.5px;">
        <span style="width:7px;height:7px;border-radius:99px;background:${dotCol};margin-top:5px;flex-shrink:0;"></span>
        <div style="min-width:0;flex:1;">
          <div style="font-weight:800;font-size:11px;color:var(--pt-accent-text);">${esc(ex)}${q.number ? ` (#${bn(q.number)})` : ''}</div>
          <div style="color:var(--pt-text-muted);line-height:1.35;">${esc(plainSnippet(q.stem || q.question, 72))}</div>
        </div>
      </div>`;
    }).join('');

    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong style="font-size:12.5px;">পরীক্ষার প্রশ্ন (${bn(qs.length)})</strong>
        <button type="button" id="fex-close" style="background:transparent;border:0;color:var(--pt-text-muted);font-size:15px;cursor:pointer;">✕</button>
      </div>
      ${qs.length
        ? `<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">${rows}</div>
           ${qs.length > 8 ? `<div style="font-size:10.5px;color:var(--pt-text-muted);margin-bottom:8px;">আরও ${bn(qs.length - 8)}টি প্রশ্ন…</div>` : ''}
           <button type="button" id="fex-open-qb" class="palla-peek-primary" style="width:100%;min-height:36px;font-size:12px;">প্রশ্ন ব্যাংকে দেখো (${bn(qs.length)}) ↗</button>`
        : '<div style="font-size:12px;color:var(--pt-text-muted);padding:8px 0;">এখনো কোনো প্রশ্ন এই সূত্রের সাথে যুক্ত হয়নি।</div>'
      }
    `;
    pop.addEventListener('pointerenter', () => clearTimeout(popHideTimer));
    pop.addEventListener('pointerleave', () => { if (!pinned) popHideTimer = setTimeout(closeExamPop, 220); });
    pop.querySelector('#fex-close').onclick = closeExamPop;
    pop.querySelector('#fex-open-qb')?.addEventListener('click', () => {
      const prevY = window.scrollY || 0;
      const lbl = plainSnippet(formulaTitle || 'সূত্র', 28);
      closeExamPop();
      if (window.PallaQBankUI?.filterByFormula) {
        window.showView?.('qbank');
        setTimeout(() => {
          window.PallaQBankUI.filterByFormula(lbl, qs.map((q) => q.id), { fromView: 'formulas', scrollTop: prevY });
        }, 60);
      } else window.showView?.('qbank');
    });
    document.body.appendChild(pop);

    if (anchor) {
      const ar = anchor.getBoundingClientRect();
      const pr = pop.getBoundingClientRect();
      const left = Math.min(window.innerWidth - pr.width - 12, Math.max(12, ar.left - pr.width / 2 + ar.width / 2));
      let top = ar.bottom + 8;
      if (top + pr.height > window.innerHeight - 12) top = Math.max(12, ar.top - pr.height - 8);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    }
  }

  /* ---- Column Customizer Modal (Density, Font, Wrap, Width Reset) ---- */
  function openColumnCustomizer() {
    document.getElementById('palla-bs-col-pop')?.remove();
    const pop = document.createElement('div');
    pop.id = 'palla-bs-col-pop';
    pop.className = 'palla-modal-bd';
    const close = () => pop.remove();
    const card = document.createElement('div');
    card.className = 'palla-modal-card';
    card.style.maxWidth = '400px';
    pop.appendChild(card);

    const draw = () => {
      card.innerHTML = `
        <div class="palla-modal-hdr">
          <strong style="font-size:14px;">বই শিট ভিউ ও কলাম মাপ</strong>
          <button type="button" class="palla-peek-close" id="bs-col-close">✕</button>
        </div>
        <div class="palla-modal-body" style="gap:12px;">
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>ডেনসিটি</span></div>
            <div class="pcs-seg">
              ${[['compact', 'কমপ্যাক্ট'], ['std', 'স্ট্যান্ডার্ড'], ['lg', 'বড়']].map(([v, l]) => `<button type="button" class="pcs-seg-btn ${prefs.density === v ? 'is-active' : ''}" data-bs-den="${v}">${l}</button>`).join('')}
            </div>
          </div>
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>ফন্ট স্কেল</span><span>${bn(prefs.fontScale)}%</span></div>
            <div class="pcs-seg">
              <button type="button" class="pcs-seg-btn" id="bs-fs-m">A−</button>
              <button type="button" class="pcs-seg-btn" id="bs-fs-r">100%</button>
              <button type="button" class="pcs-seg-btn" id="bs-fs-p">A+</button>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;">
            <input type="checkbox" id="bs-wrap-chk" ${prefs.wrapEq ? 'checked' : ''} style="accent-color:var(--pt-accent);" />
            <span>সমীকরণ মাল্টি-লাইন র‍্যাপ চালু</span>
          </label>
          <p style="margin:0;font-size:11px;color:var(--pt-text-muted);line-height:1.45;">কলামের প্রস্থ বদলাতে টেবিলের আসল হেডারের ডান প্রান্ত টেনে রিসাইজ করুন (ডাবল-ক্লিকে রিসেট)।</p>
        </div>
        <div class="palla-modal-foot">
          <button type="button" class="pcs-seg-btn" id="bs-reset-all">সব মাপ রিসেট</button>
          <button type="button" class="pcs-seg-btn is-active" id="bs-done">সম্পন্ন</button>
        </div>
      `;
      card.querySelector('#bs-col-close').onclick = close;
      card.querySelector('#bs-done').onclick = close;
      card.querySelector('#bs-reset-all').onclick = () => {
        prefs = { colWidths: {}, density: 'std', wrapEq: true, fontScale: 100 };
        savePrefs();
        DEFAULT_COLS.forEach((c) => document.documentElement.style.removeProperty(`--bs-col-${c.key}`));
        applyColVars();
        document.querySelectorAll('.formula-book-table th[data-bs-resized]').forEach((th) => {
          th.style.width = ''; th.style.minWidth = ''; delete th.dataset.bsResized;
        });
        window.PallaFormulaChrome?.syncHeader?.();
        draw();
      };
      card.querySelectorAll('[data-bs-den]').forEach((b) => {
        b.onclick = () => { prefs.density = b.dataset.bsDen; savePrefs(); applyColVars(); requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.()); draw(); };
      });
      card.querySelector('#bs-fs-m').onclick = () => { prefs.fontScale = Math.max(80, prefs.fontScale - 5); savePrefs(); applyColVars(); requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.()); draw(); };
      card.querySelector('#bs-fs-r').onclick = () => { prefs.fontScale = 100; savePrefs(); applyColVars(); requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.()); draw(); };
      card.querySelector('#bs-fs-p').onclick = () => { prefs.fontScale = Math.min(135, prefs.fontScale + 5); savePrefs(); applyColVars(); requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.()); draw(); };
      card.querySelector('#bs-wrap-chk').onchange = (e) => { prefs.wrapEq = e.target.checked; savePrefs(); applyColVars(); requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.()); };
    };
    pop.onclick = (e) => { if (e.target === pop) close(); };
    draw();
    document.body.appendChild(pop);
  }

  /* ---- Remove Legacy Duplicate Sticky Overlay & Enhance REAL Table <thead> ---- */
  function attachRealTableHeaders() {
    // Always remove legacy floating duplicate bar so columns NEVER misalign or float mid-screen!
    document.getElementById('palla-sheet-sticky-bar')?.remove();
    const view = document.getElementById('view-formulas');
    if (!view || view.classList.contains('hidden')) return;

    view.querySelectorAll('.formula-book-table thead th').forEach((th) => {
      if (th.dataset.bsGripReady === '1') return;
      th.dataset.bsGripReady = '1';
      th.style.position = 'sticky';
      const key = th.dataset.colKey || '';
      if (key && prefs.colWidths[key]) {
        th.style.width = `${Math.round(prefs.colWidths[key])}px`;
        th.dataset.bsResized = '1';
      }
      if (!th.querySelector('.pbs-grip')) {
        const grip = document.createElement('span');
        grip.className = 'pbs-grip';
        grip.title = 'টেনে প্রস্থ বদলাও • ডাবল-ক্লিক রিসেট';
        grip.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          th.style.width = '';
          delete th.dataset.bsResized;
          if (key) { delete prefs.colWidths[key]; savePrefs(); }
          requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.());
        });
        grip.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          const startX = e.clientX;
          const startW = Math.max(42, Math.round(th.getBoundingClientRect().width));
          grip.setPointerCapture?.(e.pointerId);
          let raf = 0, pendingW = startW;
          const onMove = (ev) => {
            pendingW = Math.max(42, Math.min(720, startW + (ev.clientX - startX)));
            if (!raf) raf = requestAnimationFrame(() => {
              raf = 0;
              th.style.width = `${Math.round(pendingW)}px`;
              th.dataset.bsResized = '1';
              if (key) { prefs.colWidths[key] = pendingW; }
              window.PallaFormulaChrome?.syncHeader?.();
            });
          };
          const onUp = () => {
            grip.removeEventListener('pointermove', onMove);
            grip.removeEventListener('pointerup', onUp);
            grip.removeEventListener('pointercancel', onUp);
            savePrefs();
            requestAnimationFrame(() => window.PallaFormulaChrome?.syncHeader?.());
          };
          grip.addEventListener('pointermove', onMove);
          grip.addEventListener('pointerup', onUp);
          grip.addEventListener('pointercancel', onUp);
        });
        th.appendChild(grip);
      }
    });
  }

  /* ---- Inject Formula -> Exam Question Count Badges ---- */
  function decorateFormulaExamBadges() {
    const view = document.getElementById('view-formulas');
    if (!view || view.classList.contains('hidden')) return;
    view.querySelectorAll('[data-formula-id]').forEach((el) => {
      if (el.dataset.fexDecorated === '1') return;
      el.dataset.fexDecorated = '1';
      const fid = el.dataset.formulaId;
      if (!fid) return;
      const qs = getExamsForFormula(fid);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palla-fex-badge ${qs.length ? 'has-qs' : 'is-zero'}`;
      btn.dataset.fexFid = fid;
      btn.title = qs.length ? `${bn(qs.length)}টি পরীক্ষার প্রশ্ন — হোভার/ক্লিক করো` : 'এখনো কোনো প্রশ্ন যুক্ত নেই';
      btn.setAttribute('aria-label', `পরীক্ষার প্রশ্ন ${bn(qs.length)}টি`);
      btn.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg><span>${bn(qs.length)}</span>`;
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(popHideTimer);
        const fTitle = el.querySelector('span, .text-white')?.textContent || 'সূত্র';
        showExamPopover(btn, fid, fTitle, false);
      });
      btn.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        popHideTimer = setTimeout(closeExamPop, 240);
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const fTitle = el.querySelector('span, .text-white')?.textContent || 'সূত্র';
        showExamPopover(btn, fid, fTitle, true);
      });
      const host = el.querySelector('.formula-star-btn')?.parentElement || el.querySelector('td:last-child .flex');
      if (host) host.insertBefore(btn, host.firstChild);
    });
  }

  function boot() {
    loadPrefs();
    applyColVars();
    document.documentElement.classList.add('fv-compact-mode');
    document.getElementById('palla-sheet-sticky-bar')?.remove();

    let scheduled = false;
    const sync = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        attachRealTableHeaders();
        decorateFormulaExamBadges();
      });
    };
    const grid = document.getElementById('formula-list-grid');
    if (grid) new MutationObserver(sync).observe(grid, { childList: true, subtree: true });
    document.addEventListener('click', (e) => {
      if (!e.target.closest?.('#palla-fex-pop') && !e.target.closest?.('.palla-fex-badge')) closeExamPop();
    });
    window.addEventListener('palla:formulas-ready', () => { examIndexCache.sig = ''; sync(); });
    setTimeout(sync, 450);
  }

  window.PallaBookSheet = {
    openColumnCustomizer,
    renderHeader: attachRealTableHeaders,
    decorateBadges: decorateFormulaExamBadges,
    invalidateExamIndex: () => { examIndexCache.sig = ''; },
    getExamsForFormula
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
