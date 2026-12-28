/* ============================================================================
   Palla Book-Sheet Resizable Sticky Header + Formula<->Exam Count Engine
   + Compact 2-Row Formula Vault Header Mode
   - Pinned resizable column header directly below Book Sheet toolbar (desktop + mobile!)
   - Drag-to-resize grips (mouse/touch/pointer + double-click reset) via CSS vars (0 layout thrash!)
   - Column Customizer popover (show/hide, reorder ▲/▼, density, font scale, wrap toggle, reset)
   - Formula -> Varsity/Exam Question Count Badge (hover preview + click loads in QBank w/ Return Pill!)
   ============================================================================ */
(function () {
  'use strict';

  const PREF_KEY = 'palla_sheet_prefs_v1';
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (v) => String(v == null ? '' : v).replace(/[0-9]/g, (d) => BN[Number(d)]);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const DEFAULT_COLS = [
    { key: 'serial',  label: '#',                  w: 52,  min: 38,  vis: true },
    { key: 'topic',   label: 'টপিক ও শিরোনাম',     w: 170, min: 100, vis: true },
    { key: 'latex',   label: 'মূল সমীকরণ ও শর্ত',  w: 320, min: 190, vis: true },
    { key: 'vars',    label: 'রাশি পরিচিতি ও শর্ত', w: 230, min: 120, vis: true },
    { key: 'exam',    label: 'প্রশ্ন',             w: 84,  min: 62,  vis: true },
    { key: 'links',   label: 'গ্রাফ/ফ্লো',         w: 92,  min: 68,  vis: true },
    { key: 'actions', label: 'নোট/অ্যাকশন',        w: 112, min: 76,  vis: true }
  ];

  let prefs = { cols: DEFAULT_COLS.map((c) => ({ ...c })), density: 'std', wrapEq: true, fontScale: 100 };
  function loadPrefs() {
    try {
      const s = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (s && Array.isArray(s.cols) && s.cols.length) {
        const merged = [];
        s.cols.forEach((sc) => {
          const def = DEFAULT_COLS.find((d) => d.key === sc.key);
          if (def) merged.push({ ...def, w: Math.max(def.min, Number(sc.w) || def.w), vis: sc.vis !== false });
        });
        DEFAULT_COLS.forEach((d) => { if (!merged.some((m) => m.key === d.key)) merged.push({ ...d }); });
        prefs.cols = merged;
      }
      if (['compact', 'std', 'lg'].includes(s?.density)) prefs.density = s.density;
      if (typeof s?.wrapEq === 'boolean') prefs.wrapEq = s.wrapEq;
      if (Number.isFinite(Number(s?.fontScale))) prefs.fontScale = Math.max(80, Math.min(135, Number(s.fontScale)));
    } catch (e) {}
  }
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  function applyColVars() {
    const r = document.documentElement;
    prefs.cols.forEach((c) => r.style.setProperty(`--bs-col-${c.key}`, `${Math.round(c.w)}px`));
    r.setAttribute('data-bs-density', prefs.density);
    r.setAttribute('data-bs-wrap-eq', prefs.wrapEq ? '1' : '0');
    r.style.setProperty('--bs-font-scale', (prefs.fontScale / 100).toFixed(2));
  }

  /* ---- Formula <-> Exam Question Inverted Index (100% Offline, Fast & Strict!) ---- */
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

    // 1. Explicit formulaIds (highest precision — 374/400 pre-linked in v62+)
    qs.forEach((q) => {
      if (Array.isArray(q.formulaIds)) q.formulaIds.forEach((fid) => add(fid, q));
    });

    // 2. Cross-vault overlay links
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
    const idx = buildExamIndex();
    const qMap = idx.get(fid);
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
    pop.style.cssText = 'position:fixed;z-index:9200;width:min(340px,calc(100vw - 24px));max-height:360px;overflow:auto;border-radius:14px;border:1px solid var(--pt-border-strong);background:var(--pt-surface-solid);color:var(--pt-text);box-shadow:var(--pt-glass-shadow);padding:12px;';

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
      } else {
        window.showView?.('qbank');
      }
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

  /* ---- Column Customizer Popover (Show/Hide, Reorder, Density, Font, Wrap, Reset) ---- */
  function openColumnCustomizer(anchor) {
    document.getElementById('palla-bs-col-pop')?.remove();
    const pop = document.createElement('div');
    pop.id = 'palla-bs-col-pop';
    pop.className = 'palla-modal-bd';
    const close = () => { pop.remove(); };
    const card = document.createElement('div');
    card.className = 'palla-modal-card';
    card.style.maxWidth = '420px';
    pop.appendChild(card);

    const draw = () => {
      card.innerHTML = `
        <div class="palla-modal-hdr">
          <strong style="font-size:14px;">বই শিট কলাম কাস্টমাইজ</strong>
          <button type="button" class="palla-peek-close" id="bs-col-close">✕</button>
        </div>
        <div class="palla-modal-body" style="gap:10px;">
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${prefs.cols.map((c, i) => `
              <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--pt-border);border-radius:10px;background:var(--pt-surface-elev);font-size:12px;">
                <input type="checkbox" data-bs-vis="${c.key}" ${c.vis ? 'checked' : ''} style="accent-color:var(--pt-accent);" />
                <span style="flex:1;font-weight:700;">${esc(c.label)}</span>
                <span style="font-size:10.5px;color:var(--pt-text-muted);">${bn(Math.round(c.w))}px</span>
                <button type="button" class="pcs-seg-btn" style="min-height:26px;padding:0 7px;" data-bs-up="${i}" ${i === 0 ? 'disabled' : ''}>▲</button>
                <button type="button" class="pcs-seg-btn" style="min-height:26px;padding:0 7px;" data-bs-dn="${i}" ${i === prefs.cols.length - 1 ? 'disabled' : ''}>▼</button>
              </div>
            `).join('')}
          </div>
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
        </div>
        <div class="palla-modal-foot">
          <button type="button" class="pcs-seg-btn" id="bs-reset-all">সব কলাম ও প্রস্থ রিসেট</button>
          <button type="button" class="pcs-seg-btn is-active" id="bs-done">সম্পন্ন</button>
        </div>
      `;
      card.querySelector('#bs-col-close').onclick = close;
      card.querySelector('#bs-done').onclick = close;
      card.querySelector('#bs-reset-all').onclick = () => {
        prefs = { cols: DEFAULT_COLS.map((c) => ({ ...c })), density: 'std', wrapEq: true, fontScale: 100 };
        savePrefs(); applyColVars(); renderStickyBookHeader(); draw();
      };
      card.querySelectorAll('[data-bs-vis]').forEach((inp) => {
        inp.onchange = () => {
          const c = prefs.cols.find((x) => x.key === inp.dataset.bsVis);
          if (c) { c.vis = inp.checked; savePrefs(); applyColVars(); renderStickyBookHeader(); }
        };
      });
      card.querySelectorAll('[data-bs-up]').forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.bsUp);
          if (i > 0) { [prefs.cols[i - 1], prefs.cols[i]] = [prefs.cols[i], prefs.cols[i - 1]]; savePrefs(); renderStickyBookHeader(); draw(); }
        };
      });
      card.querySelectorAll('[data-bs-dn]').forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.bsDn);
          if (i < prefs.cols.length - 1) { [prefs.cols[i], prefs.cols[i + 1]] = [prefs.cols[i + 1], prefs.cols[i]]; savePrefs(); renderStickyBookHeader(); draw(); }
        };
      });
      card.querySelectorAll('[data-bs-den]').forEach((b) => {
        b.onclick = () => { prefs.density = b.dataset.bsDen; savePrefs(); applyColVars(); draw(); };
      });
      card.querySelector('#bs-fs-m').onclick = () => { prefs.fontScale = Math.max(80, prefs.fontScale - 5); savePrefs(); applyColVars(); draw(); };
      card.querySelector('#bs-fs-r').onclick = () => { prefs.fontScale = 100; savePrefs(); applyColVars(); draw(); };
      card.querySelector('#bs-fs-p').onclick = () => { prefs.fontScale = Math.min(135, prefs.fontScale + 5); savePrefs(); applyColVars(); draw(); };
      card.querySelector('#bs-wrap-chk').onchange = (e) => { prefs.wrapEq = e.target.checked; savePrefs(); applyColVars(); };
    };

    pop.onclick = (e) => { if (e.target === pop) close(); };
    draw();
    document.body.appendChild(pop);
  }

  /* ---- Rock-Solid Pinned Resizable Sticky Book-Sheet Column Header ---- */
  function renderStickyBookHeader() {
    const view = document.getElementById('view-formulas');
    if (!view || view.classList.contains('hidden')) {
      document.getElementById('palla-sheet-sticky-bar')?.classList.add('hidden');
      return;
    }
    const hasTable = Boolean(view.querySelector('.formula-book-table'));
    const isBookMode = hasTable || document.documentElement.classList.contains('formula-fullscreen-mode');
    let bar = document.getElementById('palla-sheet-sticky-bar');
    if (!isBookMode) {
      bar?.classList.add('hidden');
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'palla-sheet-sticky-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'বই শিট রিসাইজেবল কলাম হেডার');
      const grid = document.getElementById('formula-list-grid');
      if (grid && grid.parentElement) grid.parentElement.insertBefore(bar, grid);
      else view.appendChild(bar);
    }
    bar.classList.remove('hidden');

    const visCols = prefs.cols.filter((c) => c.vis);
    bar.innerHTML = `
      <div class="pbs-scroll" id="pbs-scroll">
        ${visCols.map((c) => `
          <div class="pbs-th" data-bs-col="${c.key}" style="width:var(--bs-col-${c.key},${c.w}px);min-width:${c.min}px;">
            <span class="pbs-lbl">${esc(c.label)}</span>
            <span class="pbs-grip" data-bs-grip="${c.key}" title="টেনে প্রস্থ বদলাও • ডাবল-ক্লিক রিসেট" aria-label="${esc(c.label)} রিসাইজ"></span>
          </div>
        `).join('')}
      </div>
      <button type="button" class="pbs-col-btn" id="pbs-open-cols" title="কলাম কাস্টমাইজ">কলাম ▾</button>
    `;
    bar.querySelector('#pbs-open-cols')?.addEventListener('click', (e) => openColumnCustomizer(e.currentTarget));

    // Bidirectional horizontal scroll sync between sticky header & Book-Sheet tables
    const pbsScroll = bar.querySelector('#pbs-scroll');
    if (pbsScroll) {
      let syncing = false;
      pbsScroll.addEventListener('scroll', () => {
        if (syncing) return;
        syncing = true;
        const sl = pbsScroll.scrollLeft;
        view.querySelectorAll('.formula-table-scroll').forEach((ts) => { ts.scrollLeft = sl; });
        syncing = false;
      }, { passive: true });
      view.querySelectorAll('.formula-table-scroll').forEach((ts) => {
        if (ts.dataset.bsScrollSynced) return;
        ts.dataset.bsScrollSynced = '1';
        ts.addEventListener('scroll', () => {
          if (syncing) return;
          syncing = true;
          pbsScroll.scrollLeft = ts.scrollLeft;
          syncing = false;
        }, { passive: true });
      });
    }

    // Interactive Drag-to-Resize (mouse + touch via Pointer Events, zero layout thrash!)
    bar.querySelectorAll('[data-bs-grip]').forEach((grip) => {
      const key = grip.dataset.bsGrip;
      grip.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        const def = DEFAULT_COLS.find((d) => d.key === key);
        const col = prefs.cols.find((c) => c.key === key);
        if (def && col) { col.w = def.w; savePrefs(); applyColVars(); }
      });
      grip.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const col = prefs.cols.find((c) => c.key === key);
        if (!col) return;
        const startX = e.clientX;
        const startW = col.w;
        grip.setPointerCapture?.(e.pointerId);
        let raf = 0, pendingW = startW;
        const onMove = (ev) => {
          pendingW = Math.max(col.min, Math.min(720, startW + (ev.clientX - startX)));
          if (!raf) raf = requestAnimationFrame(() => {
            raf = 0;
            col.w = pendingW;
            document.documentElement.style.setProperty(`--bs-col-${key}`, `${Math.round(pendingW)}px`);
          });
        };
        const onUp = () => {
          grip.removeEventListener('pointermove', onMove);
          grip.removeEventListener('pointerup', onUp);
          grip.removeEventListener('pointercancel', onUp);
          savePrefs();
        };
        grip.addEventListener('pointermove', onMove);
        grip.addEventListener('pointerup', onUp);
        grip.addEventListener('pointercancel', onUp);
      });
    });
  }

  /* ---- Inject Formula -> Exam Question Count Badges onto Cards & Table Rows ---- */
  function decorateFormulaExamBadges() {
    const view = document.getElementById('view-formulas');
    if (!view || view.classList.contains('hidden')) return;
    const nodes = view.querySelectorAll('[data-formula-id]');
    nodes.forEach((el) => {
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

  /* ---- Compact 2-Row Formula Vault Header Mode ---- */
  function enhanceFormulaHeaderCompact() {
    document.documentElement.classList.add('fv-compact-mode');
    const hero = document.getElementById('formula-hero-header');
    if (hero && !document.getElementById('fv-fs-col-btn')) {
      const fsBar = document.getElementById('formula-fs-bar');
      const colBtn = fsBar?.querySelector('#formula-fs-studio-btn');
      if (colBtn && !colBtn.dataset.bsBound) {
        colBtn.dataset.bsBound = '1';
        colBtn.addEventListener('click', () => setTimeout(() => openColumnCustomizer(colBtn), 10));
      }
    }
  }

  function boot() {
    loadPrefs();
    applyColVars();
    enhanceFormulaHeaderCompact();

    let scheduled = false;
    const sync = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        renderStickyBookHeader();
        decorateFormulaExamBadges();
      });
    };
    const grid = document.getElementById('formula-list-grid');
    if (grid) new MutationObserver(sync).observe(grid, { childList: true, subtree: true });
    document.addEventListener('click', (e) => {
      if (!e.target.closest?.('#palla-fex-pop') && !e.target.closest?.('.palla-fex-badge')) closeExamPop();
    });
    window.addEventListener('palla:formulas-ready', () => { examIndexCache.sig = ''; sync(); });
    setTimeout(sync, 500);
  }

  window.PallaBookSheet = {
    openColumnCustomizer,
    renderHeader: renderStickyBookHeader,
    decorateBadges: decorateFormulaExamBadges,
    invalidateExamIndex: () => { examIndexCache.sig = ''; },
    getExamsForFormula
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
