/* ============================================================================
   Palla Bidirectional Cross-Vault Engine (Formulas <-> Graphs <-> Questions <-> Flowcharts)
   + Non-Destructive Peek Sheet/Drawer + Interactive Zoom/Pan Lightbox
   + Smart Auto-Ingestion & Deduplication + Admin Unified Topic Bundle Studio
   + Smart Top-Jumper + Undo Toast (6s) + Desktop Keyboard Shortcuts
   ============================================================================ */
(function () {
  'use strict';

  const LINKS_KEY = 'palla_cross_vault_links_v1';
  const BUNDLE_SNAPSHOT_KEY = 'palla_admin_bundle_default_v1';
  const GH_SYNC_KEY = 'palla_gh_sync_cfg_local_v1'; // Strictly localStorage — never committed!

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const bn = (v) => String(v == null ? '' : v).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const SUBJ_NORM = {
    physics: 'physics', 'পদার্থবিজ্ঞান': 'physics', 'পদার্থ': 'physics',
    chemistry: 'chemistry', 'রসায়ন': 'chemistry', 'রসায়ন': 'chemistry',
    math: 'math', 'উচ্চতর গণিত': 'math', 'গণিত': 'math'
  };
  const SUBJ_BN = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত' };
  const PAPER_BN = { '1': '১ম পত্র', '2': '২য় পত্র' };

  function normSubj(s) {
    const k = String(s || '').trim().toLowerCase().normalize('NFC');
    if (SUBJ_NORM[k]) return SUBJ_NORM[k];
    if (k.includes('পদার্থ') || k.includes('phys')) return 'physics';
    if (k.includes('রসায়') || k.includes('রসায়') || k.includes('chem')) return 'chemistry';
    if (k.includes('গণিত') || k.includes('math')) return 'math';
    return '';
  }

  function normPaper(p) {
    const s = String(p || '').trim().toLowerCase().replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));
    if (s.includes('2') || s.includes('ii')) return '2';
    if (s.includes('1') || s.includes('i')) return '1';
    return '';
  }

  function normMathSig(s) {
    return String(s || '').toLowerCase()
      .replace(/\$\$/g, '').replace(/\$/g, '')
      .replace(/\\(?:text|mathrm|mathbf|left|right|quad|qquad|cdot|times|displaystyle)\b/g, '')
      .replace(/[\s{}()\[\]_,.;:'"`\\]+/g, '')
      .slice(0, 80);
  }

  function hashStr(s) {
    const str = String(s || '');
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function richMath(s) {
    const E = window.PallaQBEngine;
    if (E && typeof E.renderRichMathText === 'function') return E.renderRichMathText(String(s || ''));
    return esc(s);
  }

  function sanitizeSvg(svg) {
    const E = window.PallaQBEngine;
    if (E && typeof E.sanitizeSvg === 'function') return E.sanitizeSvg(svg);
    if (!svg || !/<svg/i.test(svg)) return '';
    return String(svg)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '');
  }

  function plainChipLabel(s, maxLen) {
    let txt = String(s || '')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
      .replace(/\\(?:circ|degree)/g, '°')
      .replace(/\\(?:vec|hat|bar|mathbf|mathrm|text|displaystyle|left|right)\b/g, '')
      .replace(/\\sqrt\{([^}]*)\}/g, '√$1')
      .replace(/\\[a-zA-Z]+/g, '')
      .replace(/\$\$/g, '').replace(/\$/g, '')
      .replace(/[{}]/g, '')
      .replace(/\s+/g, ' ').trim();
    const lim = maxLen || 28;
    return txt.length > lim ? txt.slice(0, lim) + '…' : txt;
  }

  /* ---- Deterministic Keyword Rules for Formulas/Questions <-> Graphs & Flowcharts ---- */
  const GRAPH_RULES = [
    { id: 'g_p1_vt', subj: 'physics', rx: /v\s*[–\-]\s*t|বেগ\s*বনাম\s*সময়|সমত্বরণ.*বেগ|v\s*=\s*u\s*\+\s*at/i },
    { id: 'g_p1_st', subj: 'physics', rx: /s\s*[–\-]\s*t|সরণ\s*বনাম\s*সময়|s\s*=\s*(?:ut\s*\+\s*)?(?:1\/2|\\frac\{1\}\{2\})\s*at\^?2/i },
    { id: 'g_p1_proj', subj: 'physics', rx: /প্রক্ষেপক|প্রাস|projectile|আনুভূমিক\s*পাল্লা|tan\s*(?:\\theta|θ).*x\s*\/\s*R/i },
    { id: 'g_p1_vec', subj: 'physics', rx: /সামান্তরিক.*লব্ধি|ভেক্টর\s*লব্ধি|লব্ধি.*sqrt|\\sqrt\{P\^?2\s*\+\s*Q\^?2|নদী.*নৌকা/i },
    { id: 'g_p1_shm', subj: 'physics', rx: /সরল\s*ছন্দিত|পর্যাবৃত্ত\s*গতি|SHM|x\s*=\s*A\s*(?:\\sin|sin|cos)|omega\s*t|ωt/i },
    { id: 'g_p2_pv', subj: 'physics', rx: /সমোষ্ণ|রুদ্ধতাপীয়|isothermal|adiabatic|P\s*[–\-]\s*V|PV\^?(?:\\gamma|γ)|তাপগতিবিদ্যা/i },
    { id: 'g_p2_diode', subj: 'physics', rx: /ডায়োড|diode|ওহমীয়|I\s*[–\-]\s*V|নী[\s\-]?ভোল্টেজ|সেমিকন্ডাক্টর/i },
    { id: 'g_p2_decay', subj: 'physics', rx: /তেজস্ক্রিয়|অর্ধায়ু|radioactive|N_?0\s*e\^?\{?-\\?lambda|half[\s\-]?life/i },
    { id: 'g_p2_photo', subj: 'physics', rx: /আলোকতড়িৎ|photoelectric|সূচন\s*কম্পাঙ্ক|hf\s*[-−]\s*(?:\\phi|φ)|কার্যাপেক্ষক/i },
    { id: 'g_c1_order1', subj: 'chemistry', rx: /প্রথম\s*ক্রম|১ম\s*ক্রম|first\s*order|\\ln\s*\[A\]|ln\[A\]|t_?\{?1\/2\}?.*0\.693/i },
    { id: 'g_c2_boyle', subj: 'chemistry', rx: /বয়েলের\s*সূত্র|বয়েল|Boyle|P\s*বনাম\s*1\/V|P\s*\\propto\s*1\/V|PV\s*=\s*(?:k|ধ্রুবক)/i },
    { id: 'g_c2_titration', subj: 'chemistry', rx: /টাইট্রেশন|titration|তুল্যতা\s*বিন্দু|ফেনলফথ্যালিন|মিথাইল\s*অরেঞ্জ|pH\s*=\s*-\\?log/i },
    { id: 'g_m1_line', subj: 'math', rx: /সরলরেখা|y\s*=\s*mx\s*\+\s*c|ঢাল[\s–\-]+ছেদক|স্পর্শকের\s*ঢাল/i },
    { id: 'g_m1_quad', subj: 'math', rx: /পরাবৃত্ত|parabola|y\s*=\s*x\^?2|দ্বিঘাত|কণিক/i },
    { id: 'g_m1_trig', subj: 'math', rx: /\\sin\s*x|\\cos\s*x|sin\(x\)|cos\(x\)|ত্রিকোণমিতিক\s*লেখচিত্র|পর্যায়\s*2π/i },
    { id: 'g_m2_exp_inv', subj: 'math', rx: /e\^\{?-?x\}?|সূচকীয়\s*ফাংশন|exponential|লগারিদমিক/i }
  ];

  const FLOW_RULES = [
    { id: 'fc_acetic', rx: /অ্যাসিটিক\s*এসিড|CH[₃3]COOH|ইথানোয়িক\s*এসিড/i },
    { id: 'fc_acetone', rx: /অ্যাসিটোন|CH[₃3]COCH[₃3]|প্রোপানোন/i },
    { id: 'fc_ald_ket', rx: /অ্যালডিহাইড|কিটোন|যুত\s*বিক্রিয়া|গ্রিগনার্ড|টলেন|ফেহলিং|আয়োডোফর্ম/i },
    { id: 'fc_diazonium', rx: /ডায়াজোনিয়াম|স্যান্ডমেয়ার|C[₆6]H[₅5]N[₂2]\+?|অ্যাজো\s*রঞ্জক/i },
    { id: 'fc_phenol', rx: /ফেনল|C[₆6]H[₅5]OH|পিকরিক\s*এসিড|ক্রেসল|ফেনলের/i }
  ];

  /* ---- Persistent Link Overlay Store ---- */
  function loadLinksOverlay() {
    try {
      const o = JSON.parse(localStorage.getItem(LINKS_KEY) || 'null');
      if (o && typeof o === 'object') return {
        f2g: o.f2g || {}, q2g: o.q2g || {}, q2f: o.q2f || {}, q2fc: o.q2fc || {},
        sources: o.sources || {} // itemId -> originating qId
      };
    } catch (e) {}
    return { f2g: {}, q2g: {}, q2f: {}, q2fc: {}, sources: {} };
  }
  let overlay = loadLinksOverlay();
  function saveLinksOverlay() {
    try { localStorage.setItem(LINKS_KEY, JSON.stringify(overlay)); } catch (e) {}
  }
  function pushUnique(map, key, val) {
    if (!key || !val) return;
    if (!Array.isArray(map[key])) map[key] = [];
    if (!map[key].includes(val)) map[key].push(val);
  }

  /* ---- Data Accessors (Single Source of Truth wrappers) ---- */
  function getFormulas() {
    const api = window.PallaQBankAPI;
    const fromApi = api && typeof api.getFormulas === 'function' ? api.getFormulas() : [];
    if (fromApi && fromApi.length) return fromApi;
    return (window.PallaStore && window.PallaStore.getAllFormulas) ? window.PallaStore.getAllFormulas() : [];
  }
  function getGraphs() {
    return (window.PallaGraphsAPI && window.PallaGraphsAPI.getAll) ? window.PallaGraphsAPI.getAll() : [];
  }
  function getFlows() {
    return (window.PallaFlowAPI && window.PallaFlowAPI.getAll) ? window.PallaFlowAPI.getAll() : [];
  }
  function getQuestions() {
    return (window.PallaQBankAPI && window.PallaQBankAPI.getAll) ? window.PallaQBankAPI.getAll() : [];
  }
  function isAdmin() {
    try { return Boolean(window.PallaIsAdmin && window.PallaIsAdmin()); } catch (e) { return false; }
  }

  /* ---- Hot Bidirectional Index Cache ---- */
  let idxCache = { sig: '', fToG: new Map(), gToF: new Map(), qToG: new Map(), gToQ: new Map(), qToFc: new Map(), fcToQ: new Map(), fToQ: new Map() };

  function ensureIndex() {
    const fs = getFormulas(), gs = getGraphs(), fcs = getFlows(), qs = getQuestions();
    const sig = `${fs.length}_${gs.length}_${fcs.length}_${qs.length}_${Object.keys(overlay.f2g).length}_${Object.keys(overlay.q2g).length}_${Object.keys(overlay.q2fc).length}`;
    if (idxCache.sig === sig && sig !== '0_0_0_0_0_0_0') return idxCache;

    const addMap = (m, k, v) => {
      if (!k || !v) return;
      if (!m.has(k)) m.set(k, new Set());
      m.get(k).add(v);
    };

    const fToG = new Map(), gToF = new Map(), qToG = new Map(), gToQ = new Map(), qToFc = new Map(), fcToQ = new Map(), fToQ = new Map();
    const gIds = new Set(gs.map((g) => g.id));
    const fcIds = new Set(fcs.map((c) => c.id));

    // Formulas <-> Graphs
    fs.forEach((f) => {
      if (!f || !f.id) return;
      const fSubj = normSubj(f.subject);
      const hay = `${f.title || ''} ${f.topic || ''} ${f.latex || ''} ${f.tip || ''}`;
      if (Array.isArray(f.graphIds)) f.graphIds.forEach((gid) => { if (gIds.has(gid)) { addMap(fToG, f.id, gid); addMap(gToF, gid, f.id); } });
      if (Array.isArray(overlay.f2g[f.id])) overlay.f2g[f.id].forEach((gid) => { if (gIds.has(gid)) { addMap(fToG, f.id, gid); addMap(gToF, gid, f.id); } });
      GRAPH_RULES.forEach((r) => {
        if (gIds.has(r.id) && (!fSubj || fSubj === r.subj) && r.rx.test(hay)) {
          addMap(fToG, f.id, r.id);
          addMap(gToF, r.id, f.id);
        }
      });
    });

    // Questions <-> Graphs / Flowcharts / Formulas
    qs.forEach((q) => {
      if (!q || !q.id) return;
      const qSubj = normSubj((q.topics && q.topics[0] && q.topics[0].subject) || q.subject);
      const hay = `${q.stem || q.question || ''} ${(q.formulas || []).join(' ')} ${(q.concepts || []).join(' ')} ${(q.topics || []).map((t) => `${t.chapter || ''} ${t.subtopic || ''}`).join(' ')} ${typeof q.explanation === 'object' ? (q.explanation.mainFormula || q.explanation.fullText || '') : (q.explanation || '')}`;

      // Explicit IDs + overlay
      (q.graphIds || []).forEach((gid) => { if (gIds.has(gid)) { addMap(qToG, q.id, gid); addMap(gToQ, gid, q.id); } });
      (overlay.q2g[q.id] || []).forEach((gid) => { if (gIds.has(gid)) { addMap(qToG, q.id, gid); addMap(gToQ, gid, q.id); } });
      (q.flowchartIds || []).forEach((fcid) => { if (fcIds.has(fcid)) { addMap(qToFc, q.id, fcid); addMap(fcToQ, fcid, q.id); } });
      (overlay.q2fc[q.id] || []).forEach((fcid) => { if (fcIds.has(fcid)) { addMap(qToFc, q.id, fcid); addMap(fcToQ, fcid, q.id); } });
      (q.formulaIds || []).forEach((fid) => addMap(fToQ, fid, q.id));
      (overlay.q2f[q.id] || []).forEach((fid) => addMap(fToQ, fid, q.id));

      // Deterministic auto-match against built-in graph & STRICT flowchart engine (zero "ফেনল" in "ফেনলফথ্যালিন" hijack!)
      GRAPH_RULES.forEach((r) => {
        if (gIds.has(r.id) && (!qSubj || qSubj === r.subj) && r.rx.test(hay)) {
          addMap(qToG, q.id, r.id);
          addMap(gToQ, r.id, q.id);
        }
      });
      if (window.PallaFlowEngine && typeof window.PallaFlowEngine.matchFlowchartsForQuestion === 'function') {
        const matchedFcs = window.PallaFlowEngine.matchFlowchartsForQuestion(q, fcs);
        matchedFcs.forEach((fcid) => {
          if (fcIds.has(fcid)) {
            addMap(qToFc, q.id, fcid);
            addMap(fcToQ, fcid, q.id);
          }
        });
      } else if (!qSubj || qSubj === 'chemistry') {
        FLOW_RULES.forEach((r) => {
          if (fcIds.has(r.id) && r.rx.test(hay)) {
            addMap(qToFc, q.id, r.id);
            addMap(fcToQ, r.id, q.id);
          }
        });
      }
      // Custom graph matching by normalized latex/title
      gs.forEach((g) => {
        if (g.isDefault || !g.id || (qSubj && g.subject && normSubj(g.subject) !== qSubj)) return;
        const gTitle = String(g.title || '').trim().toLowerCase();
        if (gTitle.length >= 6 && hay.toLowerCase().includes(gTitle)) {
          addMap(qToG, q.id, g.id); addMap(gToQ, g.id, q.id);
        }
      });
      // Custom flowcharts matching by source or title
      fcs.forEach((fc) => {
        if (!fc || !fc.id || fc.isDefault) return;
        if (fc.sourceQuestionId === q.id || (fc.title && fc.title.length >= 6 && hay.toLowerCase().includes(fc.title.toLowerCase()))) {
          addMap(qToFc, q.id, fc.id); addMap(fcToQ, fc.id, q.id);
        }
      });
    });

    idxCache = { sig, fToG, gToF, qToG, gToQ, qToFc, fcToQ, fToQ };
    return idxCache;
  }

  function toArr(set) { return set ? Array.from(set) : []; }

  function getLinksForQuestion(q) {
    const idx = ensureIndex();
    const qid = typeof q === 'string' ? q : q?.id;
    const fIds = new Set(toArr(typeof q === 'object' ? new Set(q.formulaIds || []) : null));
    (overlay.q2f[qid] || []).forEach((id) => fIds.add(id));
    return {
      formulaIds: Array.from(fIds),
      graphIds: toArr(idx.qToG.get(qid)),
      flowchartIds: toArr(idx.qToFc.get(qid))
    };
  }
  function getLinksForFormula(fid) {
    const idx = ensureIndex();
    return { graphIds: toArr(idx.fToG.get(fid)), questionIds: toArr(idx.fToQ.get(fid)) };
  }
  function getLinksForGraph(gid) {
    const idx = ensureIndex();
    return { formulaIds: toArr(idx.gToF.get(gid)), questionIds: toArr(idx.gToQ.get(gid)) };
  }
  function getLinksForFlowchart(fcid) {
    const idx = ensureIndex();
    return { questionIds: toArr(idx.fcToQ.get(fcid)) };
  }

  /* ---- Sleek Floating Undo Toast (6s progress bar) ---- */
  let undoTimer = 0;
  function showUndoToast(msg, onUndo, durationMs) {
    const dur = durationMs || 6000;
    let el = document.getElementById('palla-undo-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'palla-undo-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    clearTimeout(undoTimer);
    el.innerHTML = `<div class="put-row"><span style="flex:1 1 auto;min-width:0;">${esc(msg)}</span>${onUndo ? '<button type="button" class="put-undo-btn" id="put-undo-act">আগের মতো করো</button>' : ''}<button type="button" id="put-close-act" style="background:transparent;border:0;color:var(--pt-text-muted);font-size:16px;cursor:pointer;padding:2px 6px;" aria-label="বন্ধ">✕</button></div><div class="put-bar"></div>`;
    const bar = el.querySelector('.put-bar');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(1)';
      requestAnimationFrame(() => {
        bar.style.transition = `transform ${dur}ms linear`;
        bar.style.transform = 'scaleX(0)';
      });
    }
    el.querySelector('#put-undo-act')?.addEventListener('click', () => {
      clearTimeout(undoTimer);
      el.classList.remove('is-shown');
      try { onUndo && onUndo(); } catch (e) {}
    });
    el.querySelector('#put-close-act')?.addEventListener('click', () => {
      clearTimeout(undoTimer);
      el.classList.remove('is-shown');
    });
    el.classList.add('is-shown');
    undoTimer = setTimeout(() => el.classList.remove('is-shown'), dur);
  }

  /* ---- Interactive Zoom / Pan Lightbox ---- */
  function openLightbox(opts) {
    const { svg, imageUrl, title } = opts || {};
    if (!svg && !imageUrl) return;
    document.getElementById('palla-lightbox-root')?.remove();
    const root = document.createElement('div');
    root.id = 'palla-lightbox-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', title || 'চিত্র প্রিভিউ');
    const isLightInit = document.documentElement.classList.contains('light-mode');
    if (isLightInit) root.classList.add('is-canvas-light');

    const safeSvg = svg ? sanitizeSvg(svg) : '';
    const inner = safeSvg ? safeSvg : `<img src="${esc(imageUrl)}" alt="${esc(title || 'চিত্র')}" />`;
    root.innerHTML = `
      <div class="plb-bar">
        <span class="plb-title">${esc(title || 'হাই-রেজ প্রিভিউ')}</span>
        <div class="plb-actions">
          <button type="button" class="plb-btn" data-plb="out" aria-label="ছোট করো">−</button>
          <button type="button" class="plb-btn" data-plb="reset" id="plb-zoom-lbl">100%</button>
          <button type="button" class="plb-btn" data-plb="in" aria-label="বড় করো">+</button>
          <button type="button" class="plb-btn" data-plb="theme" aria-label="ব্যাকগ্রাউন্ড বদলাও">◐</button>
          ${safeSvg ? '<button type="button" class="plb-btn" data-plb="dl">SVG</button>' : ''}
          <button type="button" class="plb-btn" data-plb="close" aria-label="বন্ধ করো">✕</button>
        </div>
      </div>
      <div class="plb-stage" id="plb-stage"><div class="plb-content" id="plb-content">${inner}</div></div>
    `;
    document.body.appendChild(root);
    document.documentElement.classList.add('palla-modal-open');
    requestAnimationFrame(() => root.classList.add('is-open'));

    let scale = 1, tx = 0, ty = 0, dragging = false, sx = 0, sy = 0, stx = 0, sty = 0, pinchDist = 0, pinchScale = 1;
    const content = root.querySelector('#plb-content');
    const stage = root.querySelector('#plb-stage');
    const lbl = root.querySelector('#plb-zoom-lbl');
    const apply = () => {
      scale = Math.max(0.5, Math.min(5, scale));
      content.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      if (lbl) lbl.textContent = `${Math.round(scale * 100)}%`;
    };
    const close = () => {
      root.classList.remove('is-open');
      document.documentElement.classList.remove('palla-modal-open');
      setTimeout(() => root.remove(), 160);
    };

    root.querySelectorAll('[data-plb]').forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.plb;
        if (act === 'in') { scale *= 1.25; apply(); }
        else if (act === 'out') { scale /= 1.25; apply(); }
        else if (act === 'reset') { scale = 1; tx = 0; ty = 0; apply(); }
        else if (act === 'theme') { root.classList.toggle('is-canvas-light'); }
        else if (act === 'close') close();
        else if (act === 'dl' && safeSvg) {
          const blob = new Blob([safeSvg], { type: 'image/svg+xml' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = u; a.download = 'palla-visual.svg'; a.click();
          setTimeout(() => URL.revokeObjectURL(u), 1000);
        }
      };
    });
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale *= (e.deltaY < 0 ? 1.12 : 0.89);
      apply();
    }, { passive: false });
    stage.addEventListener('pointerdown', (e) => {
      if (e.target === stage && scale <= 1.02) { close(); return; }
      dragging = true; sx = e.clientX; sy = e.clientY; stx = tx; sty = ty;
      stage.classList.add('is-dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      tx = stx + (e.clientX - sx); ty = sty + (e.clientY - sy);
      apply();
    });
    const endDrag = () => { dragging = false; stage.classList.remove('is-dragging'); };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pinchScale = scale;
      }
    }, { passive: true });
    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchDist > 0) {
        e.preventDefault();
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        scale = pinchScale * (d / pinchDist);
        apply();
      }
    }, { passive: false });
  }

  /* ---- Non-Destructive Peek Sheet / Drawer (Keeps Parent Scroll Untouched!) ---- */
  function closePeek() {
    const sc = document.getElementById('palla-peek-scrim');
    const dr = document.getElementById('palla-peek-drawer');
    if (sc) sc.classList.remove('is-open');
    if (dr) dr.classList.remove('is-open');
    document.documentElement.classList.remove('palla-peek-open');
    setTimeout(() => { sc?.remove(); dr?.remove(); }, 280);
  }

  function ensurePeekShell() {
    document.getElementById('palla-peek-scrim')?.remove();
    document.getElementById('palla-peek-drawer')?.remove();
    const scrim = document.createElement('div');
    scrim.id = 'palla-peek-scrim';
    scrim.addEventListener('click', closePeek);
    const drawer = document.createElement('aside');
    drawer.id = 'palla-peek-drawer';
    drawer.className = 'palla-peek-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    document.documentElement.classList.add('palla-peek-open');
    requestAnimationFrame(() => { scrim.classList.add('is-open'); drawer.classList.add('is-open'); });
    return drawer;
  }

  function openGraphPeek(graphId, opts) {
    const g = getGraphs().find((x) => x && x.id === graphId);
    if (!g) return false;
    const links = getLinksForGraph(g.id);
    const drawer = ensurePeekShell();
    const dataUrl = (window.PallaGraphsAPI && window.PallaGraphsAPI.getDataUrl) ? window.PallaGraphsAPI.getDataUrl(g) : '';
    const mediaHtml = g.rawSvg
      ? sanitizeSvg(g.rawSvg)
      : (dataUrl ? `<img src="${esc(dataUrl)}" alt="${esc(g.title)}" />` : '');
    const subjLbl = SUBJ_BN[g.subject] || g.subject || '';
    const paperLbl = PAPER_BN[String(g.paper || '1')] || '';
    drawer.innerHTML = `
      <div class="palla-peek-handle"></div>
      <div class="palla-peek-hdr">
        <div style="min-width:0;">
          <div class="palla-peek-meta" style="margin-bottom:4px;">
            <span class="palla-link-chip is-graph">গ্রাফ • ${esc(subjLbl)} ${esc(paperLbl)}</span>
            ${g.topic ? `<span class="palla-fc-badge">${esc(g.topic)}</span>` : ''}
            ${g.sourceQuestionId ? `<button type="button" class="palla-link-chip is-question" data-cv-open="question" data-cv-id="${esc(g.sourceQuestionId)}">প্রশ্ন থেকে যুক্ত</button>` : ''}
          </div>
          <h3 style="font-size:15px;font-weight:800;margin:0;line-height:1.35;">${esc(g.title || 'গ্রাফ')}</h3>
        </div>
        <button type="button" class="palla-peek-close" data-peek-close aria-label="বন্ধ করো">✕</button>
      </div>
      <div class="palla-peek-body">
        ${mediaHtml ? `<div class="palla-peek-media" data-peek-zoom title="বড় করে দেখো">${mediaHtml}</div>` : ''}
        ${g.latex ? `<div class="palla-peek-eq">${richMath(`$$${String(g.latex).replace(/^\$\$|\$\$$/g, '')}$$`)}</div>` : ''}
        ${g.note ? `<div style="font-size:12.5px;line-height:1.55;color:var(--pt-text-muted);">${richMath(g.note)}</div>` : ''}
        ${links.formulaIds.length ? `<div><div style="font-size:11px;font-weight:800;color:var(--pt-text-muted);margin-bottom:6px;">সংশ্লিষ্ট সূত্র (${bn(links.formulaIds.length)})</div><div class="palla-peek-links">${links.formulaIds.slice(0, 6).map((fid) => { const f = getFormulas().find((x) => x.id === fid); return f ? `<button type="button" class="palla-link-chip is-formula" data-cv-open="formula" data-cv-id="${esc(fid)}">∑ ${esc((f.title || 'সূত্র').slice(0, 30))}</button>` : ''; }).join('')}</div></div>` : ''}
        ${links.questionIds.length ? `<div><div style="font-size:11px;font-weight:800;color:var(--pt-text-muted);margin-bottom:6px;">সংশ্লিষ্ট প্রশ্ন (${bn(links.questionIds.length)})</div><div class="palla-peek-links">${links.questionIds.slice(0, 6).map((qid) => { const q = getQuestions().find((x) => x.id === qid); return q ? `<button type="button" class="palla-link-chip is-question" data-cv-open="question" data-cv-id="${esc(qid)}">#${bn(q.number || '')} ${esc(plainChipLabel(q.stem || q.question || '', 26))}</button>` : ''; }).join('')}</div></div>` : ''}
      </div>
      <div class="palla-peek-foot">
        <button type="button" class="palla-peek-primary" id="peek-full-graph-btn">গ্রাফ ভাণ্ডারে খোলো ↗</button>
      </div>
    `;
    wirePeekCommon(drawer, { svg: g.rawSvg || '', imageUrl: g.rawSvg ? '' : dataUrl, title: g.title });
    drawer.querySelector('#peek-full-graph-btn')?.addEventListener('click', () => {
      const fromLabel = (opts && opts.fromLabel) || (window.PallaRouter?.getCurrentView?.() === 'formulas' ? 'সূত্র' : 'প্রশ্ন ব্যাংক');
      closePeek();
      showReturnPill(`← ${fromLabel}-এ ফেরো`, window.PallaRouter?.getCurrentView?.() || 'formulas', window.scrollY || 0, opts?.fromQId || '');
      window.PallaGraphsAPI?.focusGraph?.(g.id);
    });
    return true;
  }

  function openFormulaPeek(formulaId, opts) {
    const f = getFormulas().find((x) => x && x.id === formulaId);
    if (!f) return false;
    const links = getLinksForFormula(f.id);
    const drawer = ensurePeekShell();
    const eqHtml = f.rLatex ? f.rLatex : richMath(`$$${String(f.latex || '').replace(/^\$\$|\$\$$/g, '')}$$`);
    const vars = Array.isArray(f.vars) ? f.vars.filter((v) => v && (v[0] || v[1])).slice(0, 8) : [];
    const subjLbl = SUBJ_BN[f.subject] || f.subject || '';
    const paperLbl = PAPER_BN[String(f.paper || '1')] || '';
    drawer.innerHTML = `
      <div class="palla-peek-handle"></div>
      <div class="palla-peek-hdr">
        <div style="min-width:0;">
          <div class="palla-peek-meta" style="margin-bottom:4px;">
            <span class="palla-link-chip is-formula">∑ ${esc(subjLbl)} • ${esc(paperLbl)}</span>
            ${f.topic ? `<span class="palla-fc-badge">${esc(String(f.topic).replace(/\(T-[^)]*\)/gi, '').trim())}</span>` : ''}
          </div>
          <h3 style="font-size:15px;font-weight:800;margin:0;line-height:1.35;">${esc(f.title || 'সূত্র')}</h3>
        </div>
        <button type="button" class="palla-peek-close" data-peek-close aria-label="বন্ধ করো">✕</button>
      </div>
      <div class="palla-peek-body">
        <div class="palla-peek-eq">${eqHtml}</div>
        ${f.rawSvg ? `<div class="palla-peek-media" data-peek-zoom title="বড় করে দেখো">${sanitizeSvg(f.rawSvg)}</div>` : ''}
        ${vars.length ? `<div style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;">${vars.map((v) => `<div>• <strong>${esc(v[0] || '')}</strong>${v[1] ? ` = ${esc(v[1])}` : ''}${v[2] && v[2] !== '—' ? ` <span style="opacity:.7;">(${esc(v[2])})</span>` : ''}</div>`).join('')}</div>` : ''}
        ${f.tip ? `<div style="font-size:12px;line-height:1.5;padding:9px 11px;border-radius:10px;border:1px solid rgba(245,158,11,0.32);background:rgba(245,158,11,0.08);">${richMath(f.tip)}</div>` : ''}
        ${links.graphIds.length ? `<div><div style="font-size:11px;font-weight:800;color:var(--pt-text-muted);margin-bottom:6px;">সংশ্লিষ্ট গ্রাফ (${bn(links.graphIds.length)})</div><div class="palla-peek-links">${links.graphIds.map((gid) => { const g = getGraphs().find((x) => x.id === gid); return g ? `<button type="button" class="palla-link-chip is-graph" data-cv-open="graph" data-cv-id="${esc(gid)}">∿ ${esc(g.title)}</button>` : ''; }).join('')}</div></div>` : ''}
        ${links.questionIds.length ? `<div><div style="font-size:11px;font-weight:800;color:var(--pt-text-muted);margin-bottom:6px;">সংশ্লিষ্ট প্রশ্ন (${bn(links.questionIds.length)})</div><div class="palla-peek-links">${links.questionIds.slice(0, 6).map((qid) => { const q = getQuestions().find((x) => x.id === qid); return q ? `<button type="button" class="palla-link-chip is-question" data-cv-open="question" data-cv-id="${esc(qid)}">#${bn(q.number || '')} ${esc(plainChipLabel(q.stem || q.question || '', 26))}</button>` : ''; }).join('')}</div></div>` : ''}
      </div>
      <div class="palla-peek-foot">
        <button type="button" class="palla-peek-primary" id="peek-full-formula-btn">পূর্ণ ভিউ • সূত্র ভাণ্ডারে খোলো ↗</button>
      </div>
    `;
    wirePeekCommon(drawer, { svg: f.rawSvg || '', imageUrl: '', title: f.title });
    drawer.querySelector('#peek-full-formula-btn')?.addEventListener('click', () => {
      const chKey = `${f.subject || 'physics'}__${f.paper || '1'}__${String(f.topic || '').replace(/\(T-[^)]*\)/gi, '').trim()}`;
      const scrollY = window.scrollY || 0;
      closePeek();
      window.PallaFormulaBridge?.deepLinkToFormula?.(f.id, chKey, {
        label: opts?.fromLabel || 'প্রশ্ন ব্যাংক',
        qId: opts?.fromQId || '',
        fromView: window.PallaRouter?.getCurrentView?.() || 'qbank',
        scrollTop: scrollY
      });
    });
    return true;
  }

  function openFlowchartPeek(flowId, opts) {
    const fcRaw = getFlows().find((x) => x && x.id === flowId);
    if (!fcRaw) return false;
    const fc = window.PallaFlowEngine?.normalizeFlowchart ? window.PallaFlowEngine.normalizeFlowchart(fcRaw) : fcRaw;
    const links = getLinksForFlowchart(fc.id);
    const drawer = ensurePeekShell();
    const treeHtml = window.PallaFlowEngine?.renderFlowTreeHtml
      ? window.PallaFlowEngine.renderFlowTreeHtml(fc, { compact: true })
      : (fc.groups || []).map((g) => `<div style="border:1px solid var(--pt-border);border-radius:12px;padding:9px 11px;background:var(--pt-surface-elev);"><div style="font-size:11.5px;font-weight:800;color:var(--pt-accent-text);margin-bottom:5px;">${esc(g.label || '')}</div></div>`).join('');
    drawer.innerHTML = `
      <div class="palla-peek-handle"></div>
      <div class="palla-peek-hdr">
        <div style="min-width:0;">
          <div class="palla-peek-meta" style="margin-bottom:4px;">
            <span class="palla-link-chip is-flow">ফ্লোচার্ট</span>
            ${fc.root ? `<span class="palla-fc-badge">মূল: ${esc(fc.root)}</span>` : ''}
          </div>
          <h3 style="font-size:15px;font-weight:800;margin:0;">${esc(fc.title || 'ফ্লোচার্ট')}</h3>
        </div>
        <button type="button" class="palla-peek-close" data-peek-close aria-label="বন্ধ করো">✕</button>
      </div>
      <div class="palla-peek-body">
        ${fc.rawSvg ? `<div class="palla-peek-media" data-peek-zoom>${sanitizeSvg(fc.rawSvg)}</div>` : ''}
        ${treeHtml}
        ${links.questionIds.length ? `<div><div style="font-size:11px;font-weight:800;color:var(--pt-text-muted);margin-bottom:6px;">সংশ্লিষ্ট প্রশ্ন (${bn(links.questionIds.length)})</div><div class="palla-peek-links">${links.questionIds.slice(0, 6).map((qid) => { const q = getQuestions().find((x) => x.id === qid); return q ? `<button type="button" class="palla-link-chip is-question" data-cv-open="question" data-cv-id="${esc(qid)}">#${bn(q.number || '')} ${esc(plainChipLabel(q.stem || q.question || '', 26))}</button>` : ''; }).join('')}</div></div>` : ''}
      </div>
      <div class="palla-peek-foot">
        <button type="button" class="palla-peek-primary" id="peek-full-flow-btn">ফ্লোচার্ট সেকশনে খোলো ↗</button>
      </div>
    `;
    wirePeekCommon(drawer, { svg: fc.rawSvg || '', imageUrl: '', title: fc.title });
    drawer.querySelector('#peek-full-flow-btn')?.addEventListener('click', () => {
      closePeek();
      showReturnPill('← আগের পেজে ফেরো', window.PallaRouter?.getCurrentView?.() || 'qbank', window.scrollY || 0, opts?.fromQId || '');
      window.PallaFlowAPI?.focusFlow?.(fc.id);
    });
    return true;
  }

  function openQuestionPeek(questionId) {
    const q = getQuestions().find((x) => x && x.id === questionId);
    if (!q) return false;
    const E = window.PallaQBEngine;
    const norm = E && E.normalizeQuestion ? E.normalizeQuestion(q) : q;
    const drawer = ensurePeekShell();
    const corrOpt = (norm.options || [])[norm.correctIndex];
    const links = getLinksForQuestion(norm);
    drawer.innerHTML = `
      <div class="palla-peek-handle"></div>
      <div class="palla-peek-hdr">
        <div style="min-width:0;">
          <div class="palla-peek-meta" style="margin-bottom:4px;">
            <span class="palla-link-chip is-question">প্রশ্ন #${bn(norm.number || '')}</span>
            ${norm.reference ? `<span class="palla-fc-badge">${esc(norm.reference)}</span>` : ''}
          </div>
          <h3 style="font-size:14.5px;font-weight:700;margin:0;line-height:1.45;">${richMath(norm.stem || '')}</h3>
        </div>
        <button type="button" class="palla-peek-close" data-peek-close aria-label="বন্ধ করো">✕</button>
      </div>
      <div class="palla-peek-body">
        ${(norm.questionMedia?.svg) ? `<div class="palla-peek-media" data-peek-zoom>${sanitizeSvg(norm.questionMedia.svg)}</div>` : ''}
        ${corrOpt ? `<div style="padding:10px 12px;border-radius:12px;border:1px solid rgba(16,185,129,0.4);background:rgba(16,185,129,0.1);font-size:13px;"><strong>সঠিক উত্তর (${esc(corrOpt.label || '')}):</strong> ${richMath(corrOpt.text || '')}</div>` : ''}
        ${norm.explanation?.mainFormula ? `<div style="font-size:12.5px;line-height:1.55;">${richMath(norm.explanation.mainFormula)}</div>` : (norm.explanation?.fullText ? `<div style="font-size:12.5px;line-height:1.55;">${richMath(norm.explanation.fullText)}</div>` : '')}
        ${(norm.explanationMedia?.svg) ? `<div class="palla-peek-media" data-peek-zoom>${sanitizeSvg(norm.explanationMedia.svg)}</div>` : ''}
        <div class="palla-peek-links">
          ${links.formulaIds.slice(0, 3).map((fid) => `<button type="button" class="palla-link-chip is-formula" data-cv-open="formula" data-cv-id="${esc(fid)}">∑ সূত্র</button>`).join('')}
          ${links.graphIds.slice(0, 3).map((gid) => `<button type="button" class="palla-link-chip is-graph" data-cv-open="graph" data-cv-id="${esc(gid)}">∿ গ্রাফ</button>`).join('')}
          ${links.flowchartIds.slice(0, 3).map((fcid) => `<button type="button" class="palla-link-chip is-flow" data-cv-open="flow" data-cv-id="${esc(fcid)}">ফ্লোচার্ট</button>`).join('')}
        </div>
      </div>
      <div class="palla-peek-foot">
        <button type="button" class="palla-peek-primary" id="peek-full-q-btn">প্রশ্ন ব্যাংকে দেখাও ↗</button>
      </div>
    `;
    wirePeekCommon(drawer, { svg: norm.explanationMedia?.svg || norm.questionMedia?.svg || '', imageUrl: '', title: `প্রশ্ন #${norm.number || ''}` });
    drawer.querySelector('#peek-full-q-btn')?.addEventListener('click', () => {
      closePeek();
      window.showView?.('qbank');
      setTimeout(() => window.PallaQBankUI?.highlightCard?.(norm.id), 120);
    });
    return true;
  }

  function wirePeekCommon(drawer, mediaOpt) {
    drawer.querySelectorAll('[data-peek-close]').forEach((b) => { b.onclick = closePeek; });
    drawer.querySelector('[data-peek-zoom]')?.addEventListener('click', () => openLightbox(mediaOpt));
    drawer.querySelectorAll('[data-cv-open]').forEach((b) => {
      b.addEventListener('click', () => {
        const kind = b.dataset.cvOpen, id = b.dataset.cvId;
        if (kind === 'graph') openGraphPeek(id);
        else if (kind === 'formula') openFormulaPeek(id);
        else if (kind === 'flow') openFlowchartPeek(id);
        else if (kind === 'question') openQuestionPeek(id);
      });
    });
  }

  function ensureFabStack() {
    let stack = document.getElementById('palla-fab-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'palla-fab-stack';
      stack.setAttribute('aria-label', 'দ্রুত নেভিগেশন কন্ট্রোল');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showReturnPill(label, fromView, scrollTop, qId) {
    let pill = document.getElementById('palla-return-to-exam-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'palla-return-to-exam-pill';
      pill.type = 'button';
      ensureFabStack().prepend(pill);
    } else if (pill.parentElement?.id !== 'palla-fab-stack') {
      ensureFabStack().prepend(pill);
    }
    pill.textContent = label || '← ফিরে যাও';
    pill.classList.remove('hidden');
    pill.onclick = () => {
      pill.classList.add('hidden');
      if (window.showView && fromView) window.showView(fromView, { fromReturn: true });
      requestAnimationFrame(() => setTimeout(() => {
        window.scrollTo({ top: Number(scrollTop || 0), behavior: 'auto' });
        if (qId) window.PallaQBankUI?.highlightCard?.(qId);
      }, 90));
    };
  }

  /* ---- Smart Auto-Ingestion & Deduplication from Questions ---- */
  function detectAssetsInQuestions(questions) {
    const arr = Array.isArray(questions) ? questions : [];
    const formulas = [], graphs = [], flowcharts = [];
    const seenF = new Set(), seenG = new Set(), seenFc = new Set();

    const existF = new Set(getFormulas().map((f) => normMathSig(f.latex)).filter(Boolean));
    const existG = new Set(getGraphs().map((g) => g.rawSvg ? hashStr(g.rawSvg) : (g.title || '').toLowerCase()));
    const existFc = new Set(getFlows().map((c) => (c.title || '').toLowerCase()));

    arr.forEach((raw) => {
      const q = raw || {};
      const t0 = (q.topics && q.topics[0]) || {};
      const subj = normSubj(t0.subject || q.subject) || 'physics';
      const paper = normPaper(t0.paper || q.paper) || '1';
      const topic = String(t0.chapter || q.chapter || 'সাধারণ').trim();
      const qid = q.id || '';

      // 1. Standalone formulas
      const fList = Array.isArray(q.formulas) ? q.formulas : [];
      fList.forEach((fx) => {
        const clean = String(fx || '').replace(/^\$\$|\$\$$|^\$|\$$/g, '').trim();
        const sig = normMathSig(clean);
        if (clean.length < 4 || sig.length < 3 || seenF.has(sig)) return;
        seenF.add(sig);
        formulas.push({
          subject: subj, paper, topic,
          title: `${t0.subtopic || topic} — সূত্র`,
          latex: clean,
          tip: `প্রশ্ন থেকে যুক্ত${q.reference ? ` (${q.reference})` : ''}`,
          sourceQuestionId: qid,
          isDuplicate: existF.has(sig)
        });
      });

      // 2. Graphs (SVG / image in questionMedia or explanationMedia)
      const candidates = [
        { media: q.questionMedia, where: 'প্রশ্নচিত্র' },
        { media: q.explanationMedia, where: 'ব্যাখ্যার চিত্র' }
      ];
      candidates.forEach(({ media, where }) => {
        if (!media) return;
        const svg = media.svg ? sanitizeSvg(media.svg) : '';
        if (!svg) return;
        const h = hashStr(svg);
        if (seenG.has(h)) return;
        seenG.add(h);
        const isFlowSvg = /flowchart|→.*→|ধাপ\s*১|প্রক্রিয়া/i.test(svg + ' ' + (media.alt || ''));
        if (isFlowSvg) {
          const fcTitle = media.alt || `${t0.subtopic || topic} ফ্লোচার্ট`;
          flowcharts.push({
            title: fcTitle, root: t0.subtopic || topic, sub: 'প্রশ্ন থেকে যুক্ত',
            groups: [], rawSvg: svg, sourceQuestionId: qid,
            isDuplicate: existFc.has(fcTitle.toLowerCase())
          });
        } else {
          graphs.push({
            subject: subj, paper, topic,
            title: media.alt || `${t0.subtopic || topic} (${where})`,
            latex: fList[0] ? String(fList[0]).replace(/^\$\$|\$\$$|^\$|\$$/g, '') : '',
            rawSvg: svg,
            note: `প্রশ্ন থেকে যুক্ত${q.reference ? ` • ${q.reference}` : ''}`,
            sourceQuestionId: qid,
            isDuplicate: existG.has(h)
          });
        }
      });
    });

    return {
      formulas, graphs, flowcharts,
      newFormulas: formulas.filter((x) => !x.isDuplicate).length,
      newGraphs: graphs.filter((x) => !x.isDuplicate).length,
      newFlowcharts: flowcharts.filter((x) => !x.isDuplicate).length
    };
  }

  function ingestFromQuestions(questions, opts) {
    const syncF = opts?.syncFormulas !== false;
    const syncG = opts?.syncGraphs !== false;
    const syncFc = opts?.syncFlowcharts !== false;
    const det = detectAssetsInQuestions(questions);
    let addedF = 0, addedG = 0, addedFc = 0;

    if (syncF && window.PallaFormulaAPI?.addFormulas) {
      const fresh = det.formulas.filter((x) => !x.isDuplicate).map((x) => ({
        id: 'frm_auto_' + hashStr(normMathSig(x.latex)),
        subject: x.subject, paper: x.paper, topic: x.topic,
        title: x.title, latex: x.latex, tip: x.tip, vars: [], isAuto: true,
        sourceQuestionId: x.sourceQuestionId
      }));
      if (fresh.length) {
        addedF = window.PallaFormulaAPI.addFormulas(fresh);
        fresh.forEach((f) => pushUnique(overlay.q2f, f.sourceQuestionId, f.id));
      }
    }
    if (syncG && window.PallaGraphsAPI?.addGraphs) {
      const fresh = det.graphs.filter((x) => !x.isDuplicate).map((x) => ({
        id: 'grp_auto_' + hashStr(x.rawSvg),
        subject: x.subject, paper: x.paper, topic: x.topic,
        title: x.title, latex: x.latex, rawSvg: x.rawSvg, note: x.note,
        sourceQuestionId: x.sourceQuestionId
      }));
      if (fresh.length) {
        addedG = window.PallaGraphsAPI.addGraphs(fresh);
        fresh.forEach((g) => pushUnique(overlay.q2g, g.sourceQuestionId, g.id));
      }
    }
    if (syncFc && window.PallaFlowAPI?.addFlows) {
      const fresh = det.flowcharts.filter((x) => !x.isDuplicate).map((x) => ({
        id: 'fc_auto_' + hashStr(x.rawSvg || x.title),
        title: x.title, root: x.root, sub: x.sub, groups: x.groups, rawSvg: x.rawSvg,
        sourceQuestionId: x.sourceQuestionId
      }));
      if (fresh.length) {
        addedFc = window.PallaFlowAPI.addFlows(fresh);
        fresh.forEach((fc) => pushUnique(overlay.q2fc, fc.sourceQuestionId, fc.id));
      }
    }
    saveLinksOverlay();
    idxCache.sig = '';
    return { addedF, addedG, addedFc };
  }

  /* ---- Unified Topic Bundle Import / AI Prompt Studio (Local Import for ALL Users; Repo Sync Admin-Only) ---- */
  function openAdminBundleStudio() {
    const adminNow = isAdmin();
    document.getElementById('palla-bundle-studio-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-bundle-studio-bd';
    bd.className = 'palla-modal-bd';
    document.documentElement.classList.add('palla-modal-open');
    const close = () => { bd.remove(); document.documentElement.classList.remove('palla-modal-open'); };

    let parsedBundle = { questions: [], formulas: [], graphs: [], flowcharts: [], errors: [] };
    const card = document.createElement('div');
    card.className = 'palla-modal-card is-wide';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'টপিক বান্ডেল ইম্পোর্ট ও AI প্রম্পট');
    bd.appendChild(card);

    card.innerHTML = `
      <div class="palla-modal-hdr">
        <strong style="font-size:15px;">টপিক বান্ডেল ইম্পোর্ট ও AI প্রম্পট (palla-topic-bundle-v1)</strong>
        <button type="button" class="palla-peek-close" id="pab-close" aria-label="বন্ধ করো">✕</button>
      </div>
      <div class="palla-modal-body">
        <div class="pab-grid">
          <select id="pab-subj" class="pab-sel"><option value="physics">পদার্থবিজ্ঞান</option><option value="chemistry">রসায়ন</option><option value="math">উচ্চতর গণিত</option></select>
          <select id="pab-paper" class="pab-sel"><option value="1">১ম পত্র</option><option value="2">২য় পত্র</option></select>
          <input id="pab-topic" class="pab-inp" type="text" placeholder="টপিক / অধ্যায়ের নাম (যেমন: ফ্যারাডের সূত্র)" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <label class="pcs-seg-btn" style="cursor:pointer;">JSON / SVG ফাইল বাছাই করুন<input id="pab-file" type="file" accept=".json,.svg,application/json,image/svg+xml" multiple class="hidden" /></label>
          <button type="button" class="pcs-seg-btn" id="pab-parse-btn">প্রিভিউ ও যাচাই করো</button>
          <button type="button" class="pcs-seg-btn" id="pab-sample-btn">নমুনা JSON দেখো / ডাউনলোড</button>
          <button type="button" class="pcs-seg-btn is-active" id="pab-prompt-btn">AI প্রম্পট কপি করো</button>
          ${adminNow ? '<button type="button" class="pcs-seg-btn" id="pab-export-btn">ডিফল্ট বান্ডেল এক্সপোর্ট (Repo Sync)</button>' : ''}
        </div>
        <textarea id="pab-ta" class="pab-ta" placeholder='{"schemaVersion":"palla-topic-bundle-v1","topicMeta":{...},"formulas":[...],"graphs":[...],"flowcharts":[...],"questions":[...]}'></textarea>
        <div class="pab-stat-row">
          <div class="pab-stat"><strong id="pab-c-q">০</strong><span>প্রশ্ন</span></div>
          <div class="pab-stat"><strong id="pab-c-f">০</strong><span>সূত্র</span></div>
          <div class="pab-stat"><strong id="pab-c-g">০</strong><span>গ্রাফ</span></div>
          <div class="pab-stat"><strong id="pab-c-fc">০</strong><span>ফ্লোচার্ট</span></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;">
          <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="pab-sync-f" checked /> সূত্র ভাণ্ডারে স্বয়ংক্রিয় যোগ</label>
          <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="pab-sync-g" checked /> গ্রাফ ভাণ্ডারে স্বয়ংক্রিয় যোগ</label>
          <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="pab-sync-fc" checked /> ফ্লোচার্ট ভাণ্ডারে স্বয়ংক্রিয় যোগ</label>
          ${adminNow ? '<label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="pab-set-def" checked /> লোকাল ডিফল্ট স্ন্যাপশট আপডেট</label>' : ''}
        </div>
        <div id="pab-msg" style="font-size:12px;color:var(--pt-text-muted);line-height:1.45;"></div>
        <details style="font-size:11.5px;border:1px solid var(--pt-border);border-radius:10px;padding:8px 10px;">
          <summary style="cursor:pointer;font-weight:700;">ঐচ্ছিক: Repo Sync নির্দেশিকা (কোনো টোকেন রিপোতে সেভ হয় না)</summary>
          <p style="margin:6px 0 0;color:var(--pt-text-muted);line-height:1.5;">এক্সপোর্ট করা <code>admin-default-bundle.json</code> ডাউনলোড করে টার্মিনালে <code>python3 scripts/apply-admin-bundle.py admin-default-bundle.json</code> চালালেই সব ডিফল্ট ডেটাসেট আপডেট ও বিল্ড হয়ে যাবে।</p>
        </details>
      </div>
      <div class="palla-modal-foot">
        <button type="button" class="pcs-seg-btn" id="pab-cancel">বাতিল</button>
        <button type="button" class="pcs-seg-btn is-active" id="pab-commit">সব ভল্টে সেভ ও লিংক করো</button>
      </div>
    `;

    const updateStats = () => {
      card.querySelector('#pab-c-q').textContent = bn(parsedBundle.questions.length);
      card.querySelector('#pab-c-f').textContent = bn(parsedBundle.formulas.length);
      card.querySelector('#pab-c-g').textContent = bn(parsedBundle.graphs.length);
      card.querySelector('#pab-c-fc').textContent = bn(parsedBundle.flowcharts.length);
      const msg = card.querySelector('#pab-msg');
      if (parsedBundle.errors.length) {
        msg.innerHTML = `<span style="color:var(--pt-danger);font-weight:700;">⚠ ${esc(parsedBundle.errors.join(' | '))}</span>`;
      } else {
        msg.innerHTML = `<span style="color:var(--pt-ok);font-weight:700;">✓ যাচাই সম্পন্ন — সেভ করার জন্য প্রস্তুত</span>`;
      }
    };

    const parseNow = () => {
      parsedBundle = { questions: [], formulas: [], graphs: [], flowcharts: [], errors: [] };
      const raw = card.querySelector('#pab-ta').value.trim();
      if (!raw) { parsedBundle.errors.push('JSON বা SVG কনটেন্ট দিন'); updateStats(); return; }
      const subj = card.querySelector('#pab-subj').value;
      const paper = card.querySelector('#pab-paper').value;
      const topic = card.querySelector('#pab-topic').value.trim() || 'সাধারণ';
      try {
        if (/^<svg/i.test(raw)) {
          const clean = sanitizeSvg(raw);
          if (!clean) parsedBundle.errors.push('SVG নিরাপদ নয় বা অসম্পূর্ণ');
          else parsedBundle.graphs.push({ id: 'grp_b_' + hashStr(clean), subject: subj, paper, topic, title: `${topic} গ্রাফ`, rawSvg: clean });
        } else {
          const obj = (window.PallaQBEngine && window.PallaQBEngine.safeJsonParse) ? window.PallaQBEngine.safeJsonParse(raw) : JSON.parse(raw);
          const meta = obj.topicMeta || {};
          const mSubj = normSubj(meta.subject || subj) || subj;
          const mPaper = normPaper(meta.paper || paper) || paper;
          const mChapter = String(meta.chapter || obj.topic || topic).trim();
          const mTopic = String(meta.topic || mChapter).trim();
          if (meta.subject && card.querySelector('#pab-subj')) card.querySelector('#pab-subj').value = mSubj;
          if (meta.paper && card.querySelector('#pab-paper')) card.querySelector('#pab-paper').value = mPaper;
          if (meta.topic && card.querySelector('#pab-topic')) card.querySelector('#pab-topic').value = mTopic;

          const gArr = Array.isArray(obj.graphs) ? obj.graphs : [];
          const graphById = new Map();
          parsedBundle.graphs = gArr.map((g) => {
            const cleanSvg = sanitizeSvg(g.rawSvg || g.svg || '');
            const norm = {
              subject: normSubj(g.subject || mSubj) || mSubj,
              paper: normPaper(g.paper || mPaper) || mPaper,
              topic: g.topic || mTopic,
              ...g,
              rawSvg: cleanSvg,
              latex: g.latex || (g.xLabel || g.yLabel ? `${g.yLabel || 'y'} \\text{ vs } ${g.xLabel || 'x'}` : '')
            };
            if (norm.id) graphById.set(norm.id, norm);
            return norm;
          });

          const fArr = Array.isArray(obj.formulas) ? obj.formulas : [];
          parsedBundle.formulas = fArr.map((f) => {
            const vars = Array.isArray(f.vars) ? f.vars
              : (Array.isArray(f.variables) ? f.variables.map((v) => [v.symbol || '', v.meaning || '', v.unit || '']) : []);
            return {
              subject: normSubj(f.subject || mSubj) || mSubj,
              paper: normPaper(f.paper || mPaper) || mPaper,
              topic: f.topic || mChapter,
              title: f.title || mTopic,
              latex: String(f.latex || '').replace(/^\$\$|\$\$$/g, '').trim(),
              vars,
              tip: f.tip || f.shortcut || '',
              ...f
            };
          });

          const fcArr = Array.isArray(obj.flowcharts) ? obj.flowcharts : [];
          parsedBundle.flowcharts = fcArr.map((fc) => {
            if (Array.isArray(fc.groups)) return fc;
            const groups = (Array.isArray(fc.branches) ? fc.branches : []).map((br) => ({
              label: br.label || 'ধাপ',
              subs: [((Array.isArray(br.steps) ? br.steps : []).map((s) => ({ r: s.reagent || s.r || '', p: s.product || s.p || '', n: s.name || s.n || '' })))]
            }));
            return { id: fc.id, title: fc.title || mTopic, root: fc.root || mTopic, groups, formulaIds: fc.formulaIds || [], questionIds: fc.questionIds || [] };
          });

          const qArr = Array.isArray(obj) ? obj : (Array.isArray(obj.questions) ? obj.questions : []);
          const BN_LBL = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
          const KEY_LBL = ['A', 'B', 'C', 'D', 'E'];
          parsedBundle.questions = qArr.map((q, qi) => {
            const rawOpts = Array.isArray(q.options) ? q.options : [];
            const opts = rawOpts.map((o, oi) => {
              if (typeof o === 'string') return { key: KEY_LBL[oi] || 'A', label: BN_LBL[oi] || 'ক', text: o, rationale: '' };
              const gRef = o?.graphId ? graphById.get(o.graphId) : null;
              return {
                key: o?.key || KEY_LBL[oi] || 'A',
                label: o?.label || BN_LBL[oi] || 'ক',
                text: String(o?.text ?? o?.label ?? ''),
                rationale: String(o?.rationale ?? o?.explanation ?? ''),
                ...(gRef?.rawSvg ? { media: { svg: gRef.rawSvg, imageUrl: null, alt: gRef.title || `অপশন ${BN_LBL[oi]}` } } : {})
              };
            });
            const finalAns = String(q.finalAnswer != null ? q.finalAnswer : (q.writtenAnswer || '')).trim();
            const isWritten = q.type === 'written' || (opts.length === 0 && Boolean(finalAns || q.writtenSteps || q.solutionSteps));
            const rawExpStr = (typeof q.explanation === 'string') ? q.explanation : (q.explanation?.fullText || '');
            const solSteps = Array.isArray(q.solutionSteps)
              ? q.solutionSteps.map((s) => String(s || '').trim()).filter(Boolean)
              : (typeof q.writtenSteps === 'string' && q.writtenSteps.trim()
                  ? q.writtenSteps.split('\n').map((s) => s.trim()).filter(Boolean)
                  : (isWritten && rawExpStr ? rawExpStr.split('\n').map((s) => s.trim()).filter(Boolean) : []));
            const rawCi = (q.correctIndex !== null && q.correctIndex !== undefined && q.correctIndex !== '') ? Number(q.correctIndex) : NaN;
            const correctIndex = isWritten ? null : (Number.isInteger(rawCi) && rawCi >= 0 ? rawCi : 0);
            const qSubj = SUBJ_BN[normSubj(q.subject || mSubj)] || q.subject || SUBJ_BN[mSubj];
            const qPaper = PAPER_BN[normPaper(q.paper || mPaper)] || q.paper || PAPER_BN[mPaper];
            const linkedSvg = (Array.isArray(q.graphIds) && q.graphIds.map((gid) => graphById.get(gid)?.rawSvg).find(Boolean)) || '';
            const expObj = (typeof q.explanation === 'object' && q.explanation)
              ? q.explanation
              : { mainFormula: '', warning: '', fullText: String(q.explanation || '') };
            const examSrcStr = String(q.examSource || q.reference || '').trim();
            return {
              id: q.id || ('q_bundle_' + hashStr(JSON.stringify(q.stem || qi))),
              number: q.number || qi + 1,
              type: isWritten ? 'written' : 'mcq',
              optionCount: isWritten ? 0 : opts.length,
              stem: String(q.stem || q.question || ''),
              options: isWritten ? [] : opts,
              correctIndex,
              finalAnswer: isWritten ? finalAns : '',
              writtenAnswer: isWritten ? finalAns : '',
              writtenSteps: isWritten ? (typeof q.writtenSteps === 'string' && q.writtenSteps.trim() ? q.writtenSteps : solSteps.join('\n')) : '',
              solutionSteps: isWritten ? solSteps : [],
              explanation: expObj,
              twists: Array.isArray(q.twists) ? q.twists : (q.twist ? [String(q.twist)] : []),
              alternatives: Array.isArray(q.alternatives) ? q.alternatives : [],
              examSource: examSrcStr,
              reference: examSrcStr,
              exams: Array.isArray(q.exams) ? q.exams : (examSrcStr ? [{ institution: examSrcStr.split(/\s+/)[0] || '', year: (examSrcStr.match(/\d{2}-\d{2}/) || [''])[0], label: examSrcStr }] : []),
              topics: Array.isArray(q.topics) ? q.topics : [{ subject: qSubj, paper: qPaper, chapter: q.chapter || mChapter, subtopic: q.topic || mTopic }],
              timeSec: Number(q.timeSec) || (isWritten ? 45 : 20),
              formulaIds: Array.isArray(q.formulaIds) ? q.formulaIds : [],
              graphIds: Array.isArray(q.graphIds) ? q.graphIds : [],
              flowchartIds: Array.isArray(q.flowchartIds) ? q.flowchartIds : [],
              ...(linkedSvg ? { explanationMedia: { svg: linkedSvg, imageUrl: null, alt: 'ব্যাখ্যা চিত্র' } } : {})
            };
          });
        }
      } catch (e) {
        parsedBundle.errors.push('JSON পার্স ত্রুটি: ' + (e.message || 'অবৈধ ফরম্যাট'));
      }
      updateStats();
    };

    card.querySelector('#pab-file')?.addEventListener('change', async (ev) => {
      const files = Array.from(ev.target.files || []);
      for (const f of files) {
        const txt = await f.text();
        if (f.name.endsWith('.svg')) {
          const clean = sanitizeSvg(txt);
          if (clean) parsedBundle.graphs.push({
            id: 'grp_svg_' + hashStr(clean),
            subject: card.querySelector('#pab-subj').value,
            paper: card.querySelector('#pab-paper').value,
            topic: card.querySelector('#pab-topic').value.trim() || 'সাধারণ',
            title: f.name.replace(/\.svg$/i, ''),
            rawSvg: clean
          });
        } else {
          card.querySelector('#pab-ta').value = txt;
          parseNow();
        }
      }
      updateStats();
      ev.target.value = '';
    });

    card.querySelector('#pab-parse-btn').onclick = parseNow;
    card.querySelector('#pab-sample-btn').onclick = () => {
      const sample = getSampleBundleJson();
      const sTxt = JSON.stringify(sample, null, 2);
      card.querySelector('#pab-ta').value = sTxt;
      parseNow();
      const blob = new Blob([sTxt], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = 'palla-sample-bundle.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      window.showToast?.('নমুনা JSON বসানো ও ডাউনলোড হয়েছে ✓', 'success');
    };
    card.querySelector('#pab-prompt-btn').onclick = () => {
      const prompt = getAiBundlePrompt();
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(prompt).then(() => window.showToast?.('AI প্রম্পট কপি হয়েছে ✓', 'success')).catch(() => {});
      else window.showToast?.('AI প্রম্পট প্রস্তুত হয়েছে', 'info');
    };
    card.querySelector('#pab-close').onclick = close;
    card.querySelector('#pab-cancel').onclick = close;
    const expBtn = card.querySelector('#pab-export-btn');
    if (expBtn) expBtn.onclick = () => {
      const bundle = {
        app: 'palla-admin-bundle',
        exportedAt: Date.now(),
        topic: card.querySelector('#pab-topic').value.trim() || 'all',
        questions: getQuestions(),
        formulas: getFormulas().filter((f) => !f.isDefault),
        graphs: getGraphs().filter((g) => !g.isDefault),
        flowcharts: getFlows().filter((c) => !c.isDefault)
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = 'admin-default-bundle.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      window.showToast?.('admin-default-bundle.json ডাউনলোড হয়েছে ✓', 'success');
    };
    card.querySelector('#pab-commit').onclick = () => {
      if (!parsedBundle.questions.length && !parsedBundle.formulas.length && !parsedBundle.graphs.length && !parsedBundle.flowcharts.length) parseNow();
      if (parsedBundle.errors.length) return;
      const subj = card.querySelector('#pab-subj').value;
      const paper = card.querySelector('#pab-paper').value;
      const topic = card.querySelector('#pab-topic').value.trim() || 'সাধারণ';
      let aQ = 0, aF = 0, aG = 0, aFc = 0;
      if (parsedBundle.questions.length && window.PallaQBankAPI?.addItems) {
        const res = window.PallaQBankAPI.addItems(parsedBundle.questions, { reference: topic }, { topics: [{ subject: SUBJ_BN[subj] || subj, paper: PAPER_BN[paper] || paper, chapter: topic, subtopic: '' }], logLabel: `বান্ডেল: ${topic}` });
        aQ = res?.added || 0;
      }
      if (card.querySelector('#pab-sync-f').checked && parsedBundle.formulas.length && window.PallaFormulaAPI?.addFormulas) {
        aF = window.PallaFormulaAPI.addFormulas(parsedBundle.formulas);
      }
      if (card.querySelector('#pab-sync-g').checked && parsedBundle.graphs.length && window.PallaGraphsAPI?.addGraphs) {
        aG = window.PallaGraphsAPI.addGraphs(parsedBundle.graphs);
      }
      if (card.querySelector('#pab-sync-fc').checked && parsedBundle.flowcharts.length && window.PallaFlowAPI?.addFlows) {
        aFc = window.PallaFlowAPI.addFlows(parsedBundle.flowcharts);
      }
      if (parsedBundle.questions.length) {
        const auto = ingestFromQuestions(parsedBundle.questions, {
          syncFormulas: card.querySelector('#pab-sync-f').checked,
          syncGraphs: card.querySelector('#pab-sync-g').checked,
          syncFlowcharts: card.querySelector('#pab-sync-fc').checked
        });
        aF += auto.addedF; aG += auto.addedG; aFc += auto.addedFc;
      }
      if (card.querySelector('#pab-set-def')?.checked && window.PallaQBankAPI?.setAdminDefault) {
        window.PallaQBankAPI.setAdminDefault(`অ্যাডমিন বান্ডেল • ${topic}`);
        try { localStorage.setItem(BUNDLE_SNAPSHOT_KEY, JSON.stringify({ topic, updatedAt: Date.now(), aQ, aF, aG, aFc })); } catch (e) {}
      }
      idxCache.sig = '';
      close();
      window.showToast?.(`✓ বান্ডেল সিঙ্ক: ${bn(aQ)} প্রশ্ন, ${bn(aF)} সূত্র, ${bn(aG)} গ্রাফ, ${bn(aFc)} ফ্লোচার্ট`, 'success');
    };

    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    document.body.appendChild(bd);
  }

  /* ---- Smart Inline Cross-Link Injection (Formulas -> Graphs, Graphs -> Formulas/Qs, Flows -> Qs) ---- */
  function decorateFormulaView() {
    const root = document.getElementById('view-formulas');
    if (!root || root.classList.contains('hidden')) return;
    const nodes = root.querySelectorAll('[data-formula-id]');
    nodes.forEach((el) => {
      if (el.dataset.cvDecorated === '1') return;
      el.dataset.cvDecorated = '1';
      const fid = el.dataset.formulaId;
      if (!fid) return;
      const links = getLinksForFormula(fid);
      if (!links.graphIds.length) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'formula-graph-link-btn';
      btn.dataset.cvOpen = 'graph';
      btn.dataset.cvId = links.graphIds[0];
      btn.title = 'সংশ্লিষ্ট গ্রাফ দেখুন';
      btn.setAttribute('aria-label', 'সংশ্লিষ্ট গ্রাফ দেখুন');
      btn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15c2-5 4-5 6 0s4 1 6-7"/></svg><span>গ্রাফ</span>`;
      const actionHost = el.querySelector('.formula-star-btn')?.parentElement || el.querySelector('td:last-child .flex');
      if (actionHost) actionHost.insertBefore(btn, actionHost.firstChild);
    });
  }

  function decorateGraphsView() {
    const grid = document.getElementById('graph-list-grid');
    if (!grid) return;
    grid.querySelectorAll('.graph-card').forEach((card) => {
      if (card.dataset.cvDecorated === '1') return;
      card.dataset.cvDecorated = '1';
      const gid = card.querySelector('[data-graph-move]')?.dataset.graphMove || card.dataset.graphId;
      if (!gid) return;
      card.dataset.graphId = gid;
      const links = getLinksForGraph(gid);
      if (!links.formulaIds.length && !links.questionIds.length) return;
      const row = document.createElement('div');
      row.className = 'flex items-center gap-1.5 flex-wrap pt-1';
      if (links.formulaIds.length) {
        row.innerHTML += `<button type="button" class="palla-link-chip is-formula" data-cv-open="formula" data-cv-id="${esc(links.formulaIds[0])}">∑ সূত্র (${bn(links.formulaIds.length)})</button>`;
      }
      if (links.questionIds.length) {
        row.innerHTML += `<button type="button" class="palla-link-chip is-question" data-cv-open="question" data-cv-id="${esc(links.questionIds[0])}">প্রশ্ন (${bn(links.questionIds.length)})</button>`;
      }
      card.appendChild(row);
    });
  }

  function decorateFlowView() {
    const list = document.getElementById('fl-list');
    if (!list) return;
    list.querySelectorAll('.ft-board').forEach((board, idx) => {
      if (board.dataset.cvDecorated === '1') return;
      board.dataset.cvDecorated = '1';
      const fcid = board.dataset.flowId || getFlows()[idx]?.id;
      if (!fcid) return;
      const links = getLinksForFlowchart(fcid);
      if (!links.questionIds.length) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'palla-link-chip is-question';
      chip.dataset.cvOpen = 'question';
      chip.dataset.cvId = links.questionIds[0];
      chip.textContent = `প্রশ্ন (${bn(links.questionIds.length)})`;
      board.querySelector('.flex.items-center.justify-between')?.appendChild(chip);
    });
  }

  /* ---- Smart Top-Jumper + Desktop Keyboard Shortcuts (inside unified #palla-fab-stack — ZERO overlap!) ---- */
  function mountTopJumper() {
    if (document.getElementById('palla-top-jumper')) return;
    const btn = document.createElement('button');
    btn.id = 'palla-top-jumper';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'উপরে যাও');
    btn.title = 'উপরে যাও';
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>';
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: document.documentElement.classList.contains('shanto-mode') ? 'auto' : 'smooth' }));
    const stack = ensureFabStack();
    const kbd = document.getElementById('palla-kbd-fab');
    if (kbd && kbd.parentElement === stack) stack.insertBefore(btn, kbd);
    else stack.appendChild(btn);

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        btn.classList.toggle('is-shown', (window.scrollY || document.documentElement.scrollTop || 0) > 380);
        ticking = false;
      });
    }, { passive: true });
  }

  function openKbdHelp() {
    document.getElementById('palla-kbd-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-kbd-bd';
    bd.className = 'palla-modal-bd';
    bd.innerHTML = `<div class="palla-modal-card" style="max-width:360px;">
      <div class="palla-modal-hdr"><strong style="font-size:14px;">কীবোর্ড শর্টকাট</strong><button type="button" class="palla-peek-close" id="pkbd-close">✕</button></div>
      <div class="palla-modal-body"><div class="pkbd-grid">
        <span class="pkbd-key">1–4</span><span>ফোকাসড প্রশ্নের অপশন বাছাই</span>
        <span class="pkbd-key">R</span><span>ফোকাসড প্রশ্নের উত্তর রিসেট</span>
        <span class="pkbd-key">B</span><span>বুকমার্ক / স্টার টগল</span>
        <span class="pkbd-key">F</span><span>সূত্র প্রিভিউ (Peek)</span>
        <span class="pkbd-key">G</span><span>গ্রাফ প্রিভিউ (Peek)</span>
        <span class="pkbd-key">J / K</span><span>পরের / আগের প্রশ্ন</span>
        <span class="pkbd-key">/</span><span>সার্চ বক্সে ফোকাস</span>
        <span class="pkbd-key">Esc</span><span>প্রিভিউ / মডাল বন্ধ</span>
      </div></div>
    </div>`;
    bd.querySelector('#pkbd-close').onclick = () => bd.remove();
    bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
    document.body.appendChild(bd);
  }

  function mountKeyboardShortcuts() {
    if (!document.getElementById('palla-kbd-fab')) {
      const fab = document.createElement('button');
      fab.id = 'palla-kbd-fab';
      fab.type = 'button';
      fab.title = 'কীবোর্ড শর্টকাট (?)';
      fab.setAttribute('aria-label', 'কীবোর্ড শর্টকাট');
      fab.textContent = '?';
      fab.onclick = openKbdHelp;
      ensureFabStack().appendChild(fab);
    }

    let focusIdx = 0;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.getElementById('palla-lightbox-root')) { document.querySelector('[data-plb="close"]')?.click(); return; }
        if (document.getElementById('palla-peek-drawer')) { closePeek(); return; }
        document.getElementById('palla-cursor-studio-bd')?.remove();
        document.getElementById('palla-bundle-studio-bd')?.remove();
        document.getElementById('palla-cmdk-bd')?.remove();
        document.getElementById('palla-kbd-bd')?.remove();
        document.documentElement.classList.remove('palla-modal-open');
        return;
      }
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey) {
        if (e.key === 'k' || e.key === 'K') { e.preventDefault(); openCommandPalette(); }
        return;
      }
      if (e.altKey) return;
      if (e.key === '?') { openKbdHelp(); return; }

      const qbView = document.getElementById('view-qbank');
      if (!qbView || qbView.classList.contains('hidden')) return;
      const cards = Array.from(qbView.querySelectorAll('.pqb-card'));
      if (!cards.length) return;
      if (focusIdx >= cards.length) focusIdx = 0;
      const curCard = cards[focusIdx];
      const qid = curCard?.dataset.pqbCard;

      if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown') {
        e.preventDefault(); focusIdx = Math.min(cards.length - 1, focusIdx + 1);
        cards[focusIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowUp') {
        e.preventDefault(); focusIdx = Math.max(0, focusIdx - 1);
        cards[focusIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        curCard?.querySelectorAll('[data-pqb-opt-q]')[Number(e.key) - 1]?.click();
      } else if ((e.key === 'r' || e.key === 'R') && qid) {
        curCard?.querySelector('[data-pqb-reset]')?.click();
      } else if ((e.key === 'b' || e.key === 'B') && qid) {
        curCard?.querySelector('[data-pqb-bookmark]')?.click();
      } else if ((e.key === 'f' || e.key === 'F') && qid) {
        const l = getLinksForQuestion(qid);
        if (l.formulaIds[0]) openFormulaPeek(l.formulaIds[0], { fromQId: qid, fromLabel: 'প্রশ্ন ব্যাংক' });
      } else if ((e.key === 'g' || e.key === 'G') && qid) {
        const l = getLinksForQuestion(qid);
        if (l.graphIds[0]) openGraphPeek(l.graphIds[0], { fromQId: qid, fromLabel: 'প্রশ্ন ব্যাংক' });
      }
    });
  }

  /* ---- Global delegated click handler for cross-vault chips ---- */
  function wireDelegation() {
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-cv-open]') : null;
      if (!btn || btn.closest('#palla-peek-drawer') || btn.closest('#palla-qp-card')) return;
      // Let PallaQuickPeek handle QBank flow/graph chips with the real .ft-tree visual peek!
      if (window.PallaQuickPeek && btn.hasAttribute('data-qp-kind')) return;
      e.preventDefault();
      e.stopPropagation();
      const kind = btn.dataset.cvOpen;
      const id = btn.dataset.cvId;
      const fromQ = btn.dataset.cvFromQ || '';
      if (kind === 'graph') openGraphPeek(id, { fromQId: fromQ });
      else if (kind === 'formula') openFormulaPeek(id, { fromQId: fromQ });
      else if (kind === 'flow') openFlowchartPeek(id, { fromQId: fromQ });
      else if (kind === 'question') openQuestionPeek(id);
    }, true);

    // Lightweight MutationObserver to decorate formulas, graphs & flowcharts after re-render
    let decTimer = 0;
    const scheduleDecorate = () => {
      if (decTimer) return;
      decTimer = requestAnimationFrame(() => {
        decTimer = 0;
        decorateFormulaView();
        decorateGraphsView();
        decorateFlowView();
      });
    };
    const obs = new MutationObserver(scheduleDecorate);
    ['view-formulas', 'graph-list-grid', 'fl-list'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el, { childList: true, subtree: true });
    });
    window.addEventListener('palla:formulas-ready', () => { idxCache.sig = ''; scheduleDecorate(); });
  }

  /* ---- Exact Canonical Sample Bundle (palla-topic-bundle-v1) & Verbatim AI Prompt ---- */
  function getSampleBundleJson() {
    return {
      schemaVersion: 'palla-topic-bundle-v1',
      topicMeta: {
        id: 'topic_chem_2_electrochem_faraday',
        subject: 'chemistry',
        paper: '2',
        chapter: 'তড়িৎ রসায়ন',
        topic: 'ফ্যারাডের সূত্র',
        tags: ['বুয়েট', 'ইঞ্জিনিয়ারিং', 'তড়িৎ রসায়ন']
      },
      formulas: [
        {
          id: 'f_faraday_1',
          title: 'ফ্যারাডের ১ম সূত্র ও তড়িৎ রাসায়নিক তুল্যাঙ্ক',
          latex: '$$W = Z I t = \\frac{M I t}{n F}$$',
          variables: [
            { symbol: 'W', meaning: 'সঞ্চিত বা দ্রবীভূত পদার্থের ভর (g)' },
            { symbol: 'M', meaning: 'মোলার ভর (g/mol)' },
            { symbol: 'n', meaning: 'ইলেকট্রন বিনিময় সংখ্যা (তুল্য সংখ্যা)' },
            { symbol: 'F', meaning: 'ফ্যারাডে ধ্রুবক (96500 C/mol)' }
          ],
          shortcut: '$$W = \\frac{M \\times Q}{n \\times 96500}$$ যেখানে $$Q = It$$',
          graphIds: ['g_faraday_w_vs_q'],
          questionIds: ['q_buet_22_23_76']
        }
      ],
      graphs: [
        {
          id: 'g_faraday_w_vs_q',
          title: 'সঞ্চিত ভর (W) বনাম চার্জ (Q) লেখচিত্র',
          kind: 'svg',
          xLabel: 'চার্জ, Q (C)',
          yLabel: 'সঞ্চিত ভর, W (g)',
          note: 'মূলবিন্দুগামী সরলরেখা; ঢাল = Z = M / (nF)',
          svg: '<svg viewBox="0 0 280 180" xmlns="http://www.w3.org/2000/svg"><line x1="36" y1="148" x2="260" y2="148" stroke="currentColor" stroke-width="1.6"/><line x1="36" y1="148" x2="36" y2="20" stroke="currentColor" stroke-width="1.6"/><line x1="36" y1="148" x2="230" y2="34" stroke="#e11d48" stroke-width="2.2"/><text x="236" y="164" fill="currentColor" font-size="11">Q</text><text x="16" y="28" fill="currentColor" font-size="11">W</text><text x="135" y="72" fill="#e11d48" font-size="11">ঢাল = Z</text></svg>',
          formulaIds: ['f_faraday_1'],
          questionIds: ['q_buet_22_23_76']
        }
      ],
      flowcharts: [
        {
          id: 'fc_faraday_steps',
          title: 'ফ্যারাডে ম্যাথ সমাধানের ধাপ',
          root: 'প্রদত্ত I ও t',
          branches: [
            {
              label: 'ধাপ ১: চার্জ',
              steps: [{ reagent: 'Q = I × t', product: 'কুলম্ব (C)', name: 'মোট চার্জ' }]
            },
            {
              label: 'ধাপ ২: ভর নির্ণয়',
              steps: [{ reagent: 'W = (M × Q)/(n × 96500)', product: 'ভর (g)', name: 'সঞ্চিত পদার্থ' }]
            }
          ],
          formulaIds: ['f_faraday_1'],
          questionIds: ['q_buet_22_23_76']
        }
      ],
      questions: [
        {
          id: 'q_buet_22_23_76',
          examSource: 'বুয়েট 22-23',
          timeSec: 20,
          subject: 'chemistry',
          paper: '2',
          chapter: 'তড়িৎ রসায়ন',
          topic: 'ফ্যারাডের সূত্র',
          stem: '$$Cr_2(SO_4)_3$$ দ্রবণে $$5\\text{ A}$$ তড়িৎ $$20\\text{ min}$$ ধরে প্রবাহিত করলে ক্যাথোডে কী পরিমাণ $$Cr$$ সঞ্চিত হবে?',
          options: [
            { text: '$$3.077\\text{ g}$$', graphId: null },
            { text: '$$1.077\\text{ g}$$', graphId: null },
            { text: '$$0.77\\text{ g}$$', graphId: null },
            { text: '$$2.077\\text{ g}$$', graphId: null }
          ],
          correctIndex: 1,
          explanation: 'ধাপ ১: $$Q = It = 5 \\times (20 \\times 60) = 6000\\text{ C}$$\nধাপ ২: $$Cr^{3+} + 3e^- \\rightarrow Cr$$, তাই $$n = 3$$ এবং $$M = 52\\text{ g/mol}$$\nধাপ ৩: $$W = \\frac{52 \\times 6000}{3 \\times 96500} \\approx 1.077\\text{ g}$$',
          twist: 'একই প্রশ্নে সময় মিনিটের বদলে সেকেন্ডে ও তুল্য সংখ্যা $$n=3$$ নিতে ভুল করা যাবে না।',
          formulaIds: ['f_faraday_1'],
          graphIds: ['g_faraday_w_vs_q'],
          flowchartIds: ['fc_faraday_steps']
        }
      ]
    };
  }

  function getAiBundlePrompt() {
    return `তুমি বাংলাদেশের HSC ও ইঞ্জিনিয়ারিং/ভার্সিটি ভর্তি পরীক্ষার (BUET/RUET/CKRUET/DU) জন্য একটি এক্সপার্ট কনটেন্ট ইঞ্জিনিয়ার।
আমি নিচে একটি টপিক বা নোট/ছবি দেব। সেটির ওপর ভিত্তি করে Palla অ্যাপে সরাসরি ইম্পোর্ট করার উপযোগী STRICT বৈধ JSON তৈরি করো (কোনো অতিরিক্ত লেখা বা মার্কডাউন ব্যাখ্যা ছাড়া শুধু JSON)।

নিয়মাবলি:
1. সব গণিত/সমীকরণ কেবল \`$$...$$\` দিয়ে লেখো (\`\\[\`, \`\\]\`, \`\\(\`, \`\\)\` কখনোই ব্যবহার করবে না)।
2. কোনো প্রশ্নের মূল অংশ বা অপশনে গ্রাফ/চিত্র থাকলে তার জন্য পরিষ্কার, লাইট ও ডার্ক থিমে পড়ার উপযোগী \`<svg>\` কোড দাও (\`stroke="currentColor"\`, অক্ষ, লেবেল ও মানসহ) এবং \`graphs\` অ্যারেতেও সেই গ্রাফটি আলাদাভাবে যুক্ত করে \`graphIds\` দিয়ে প্রশ্নের সাথে লিঙ্ক করো।
3. প্রশ্নটির সাথে সম্পর্কিত গুরুত্বপূর্ণ বা এক্সট্রা-অর্ডিনারি সূত্রগুলো \`formulas\` অ্যারেতে আলাদা করে দাও এবং \`formulaIds\` দিয়ে প্রশ্নের সাথে ও \`graphIds\` দিয়ে গ্রাফের সাথে লিঙ্ক করো।
4. কোনো বিক্রিয়া বা ধাপভিত্তিক সমাধান ফ্লোচার্ট হিসেবে বোঝানো গেলে \`flowcharts\` অ্যারেতে যোগ করো এবং \`flowchartIds\` দিয়ে লিঙ্ক করো।
5. প্রতিটি প্রশ্নের \`correctIndex\` হবে \`0\` থেকে \`3\` এর মধ্যে (অপশন অবস্থান র‍্যান্ডম রাখো)। ব্যাখ্যা হবে স্পষ্ট, ধাপভিত্তিক, বহু-লাইনের ও ভর্তি পরীক্ষার উপযোগী।
6. ঠিক নিচের স্কিমা অনুসরণ করো:

${JSON.stringify(getSampleBundleJson(), null, 2)}

আমার টপিক/নোট:
[এখানে তোমার টপিক, প্রশ্ন বা ছবি দাও]`;
  }

  /* ---- Offline + AI Deep Graph Extractor (Populates Graph Vault from 0!) ---- */
  function autoExtractAllGraphs(opts) {
    const silent = Boolean(opts?.silent);
    const api = window.PallaGraphsAPI;
    if (!api?.addGraphs) return 0;
    const exist = new Set((api.getAll() || []).map((g) => g.rawSvg ? hashStr(g.rawSvg) : (g.id || '')));
    const found = [];

    // 1. Scan Question stems, explanations & MCQ OPTIONS
    getQuestions().forEach((raw) => {
      const q = raw || {};
      const t0 = (q.topics && q.topics[0]) || {};
      const subj = normSubj(t0.subject || q.subject) || 'physics';
      const paper = normPaper(t0.paper || q.paper) || '1';
      const topic = String(t0.chapter || 'সাধারণ').trim();
      const mediaItems = [
        { m: q.questionMedia, label: 'প্রশ্নচিত্র' },
        { m: q.explanationMedia, label: 'ব্যাখ্যা চিত্র' },
        ...((q.options || []).map((o, oi) => ({ m: o?.media, label: `অপশন ${o?.label || oi + 1}` })))
      ];
      mediaItems.forEach(({ m, label }) => {
        if (!m || !m.svg) return;
        const clean = sanitizeSvg(m.svg);
        if (!clean || clean.length < 40) return;
        const h = hashStr(clean);
        if (exist.has(h)) return;
        exist.add(h);
        found.push({
          id: 'grp_q_' + h,
          subject: subj, paper, topic,
          title: (m.alt && m.alt.length > 3) ? m.alt : `#${bn(q.number || '')} ${t0.subtopic || topic} (${label})`,
          latex: Array.isArray(q.formulas) && q.formulas[0] ? String(q.formulas[0]).replace(/^\$\$|\$\$$|^\$|\$$/g, '') : '',
          rawSvg: clean,
          note: `প্রশ্ন থেকে যুক্ত${q.reference ? ` • ${q.reference}` : ''}`,
          sourceQuestionId: q.id
        });
      });
    });

    // 2. Scan Formula Vault rawSvg (first 40 high-quality unique diagrams to keep localStorage fast!)
    let fAdded = 0;
    getFormulas().forEach((f) => {
      if (fAdded >= 40 || !f?.rawSvg) return;
      const clean = sanitizeSvg(f.rawSvg);
      if (!clean || clean.length < 50) return;
      const h = hashStr(clean);
      if (exist.has(h)) return;
      exist.add(h);
      fAdded++;
      found.push({
        id: 'grp_f_' + h,
        subject: normSubj(f.subject) || 'physics',
        paper: normPaper(f.paper) || '1',
        topic: String(f.topic || 'সাধারণ').replace(/\(T-[^)]*\)/gi, '').trim(),
        title: String(f.title || 'সূত্র চিত্র').trim(),
        latex: String(f.latex || '').replace(/^\$\$|\$\$$|^\$|\$$/g, ''),
        rawSvg: clean,
        note: 'সূত্র ভান্ডার থেকে যুক্ত',
        sourceFormulaId: f.id
      });
    });

    if (found.length) {
      const added = api.addGraphs(found);
      const sb = document.getElementById('sidebar-graphs-count');
      if (sb) sb.textContent = bn((api.getAll() || []).length);
      idxCache.sig = '';
      if (!silent) window.showToast?.(`✓ ${bn(added)}টি গ্রাফ/চিত্র গ্রাফ ভান্ডারে যুক্ত হয়েছে!`, 'success');
      return added;
    }
    if (!silent) window.showToast?.('সব গ্রাফ আগেই গ্রাফ ভান্ডারে যুক্ত আছে ✓', 'info');
    return 0;
  }

  async function extractGraphWithAI(q) {
    const key = (typeof window.getSavedGeminiApiKey === 'function' ? window.getSavedGeminiApiKey() : localStorage.getItem('qc3x_gemini_api_key')) || '';
    if (!key) {
      window.showToast?.('AI গ্রাফ এক্সট্রাকশনের জন্য Gemini API Key সেট করো (Key বাটন)।', 'info');
      autoExtractAllGraphs({ silent: false });
      return null;
    }
    window.showToast?.('AI গ্রাফ বিশ্লেষণ করছে…', 'info');
    try {
      const prompt = `Create ONE clean, labeled, dark/light-adaptive inline SVG graph (viewBox="0 0 340 200", use currentColor for axes/text, clear curve colors like #38bdf8 or #f43f5e, axes ticks & labels) representing the math/physics/chemistry concept in this question:\nStem: ${q.stem || q.question || ''}\nOptions: ${(q.options || []).map((o) => o.text || o).join(' | ')}\nReturn ONLY raw <svg>...</svg>.`;
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } })
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const m = raw.match(/<svg[\s\S]*?<\/svg>/i);
      const clean = m ? sanitizeSvg(m[0]) : '';
      if (!clean) throw new Error('No valid SVG returned');
      const gObj = {
        id: 'grp_ai_' + hashStr(clean),
        subject: normSubj(q.topics?.[0]?.subject) || 'physics',
        paper: normPaper(q.topics?.[0]?.paper) || '1',
        topic: q.topics?.[0]?.chapter || 'সাধারণ',
        title: `AI গ্রাফ — #${bn(q.number || '')}`,
        rawSvg: clean,
        note: 'AI দ্বারা প্রশ্ন থেকে তৈরি',
        sourceQuestionId: q.id
      };
      window.PallaGraphsAPI?.addGraphs?.([gObj]);
      const sb = document.getElementById('sidebar-graphs-count');
      if (sb) sb.textContent = bn((window.PallaGraphsAPI?.getAll?.() || []).length);
      openGraphPeek(gObj.id);
      window.showToast?.('AI গ্রাফ সেভ ও ওপেন হয়েছে ✓', 'success');
      return gObj;
    } catch (e) {
      window.showToast?.('AI গ্রাফ তৈরি হয়নি — অফলাইন এক্সট্রাকশন চালানো হয়েছে।', 'info');
      autoExtractAllGraphs({ silent: false });
      return null;
    }
  }

  /* ---- Quick Command Palette (Cmd/Ctrl + K) ---- */
  function openCommandPalette() {
    document.getElementById('palla-cmdk-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-cmdk-bd';
    bd.className = 'palla-modal-bd';
    bd.innerHTML = `<div class="palla-modal-card" role="dialog" aria-label="কুইক কমান্ড প্যালেট">
      <input id="pck-search" class="pck-inp" type="search" placeholder="যান: প্রশ্ন, সূত্র, গ্রাফ, ফ্লোচার্ট, লাইভ রুম, কার্সর স্টুডিও..." autofocus />
      <div class="pck-list" id="pck-list"></div>
    </div>`;
    document.body.appendChild(bd);
    const close = () => bd.remove();
    bd.onclick = (e) => { if (e.target === bd) close(); };

    const actions = [
      { label: 'ড্যাশবোর্ড', kind: 'পেজ', run: () => window.showView?.('dashboard') },
      { label: 'প্রশ্ন ব্যাংক (AI)', kind: 'পেজ', run: () => window.showView?.('qbank') },
      { label: 'সূত্র ভান্ডার', kind: 'পেজ', run: () => window.showView?.('formulas') },
      { label: 'গ্রাফ ভান্ডার', kind: 'পেজ', run: () => window.showView?.('graphs') },
      { label: 'ফ্লো চার্ট', kind: 'পেজ', run: () => window.showView?.('flow') },
      { label: 'সেভ করা কুইজ', kind: 'পেজ', run: () => window.showView?.('saved-quizzes') },
      { label: 'চলমান লাইভ রুম', kind: 'পেজ', run: () => window.showView?.('rooms') },
      { label: 'নতুন লাইভ রুম তৈরি (বট সহ)', kind: 'অ্যাকশন', run: () => window.PallaLiveRoom?.openCreator?.({ questions: getQuestions().slice(0, 20), title: 'কুইক লাইভ রুম' }) },
      { label: '3D গ্লাস কার্সর স্টুডিও', kind: 'সেটিংস', run: () => window.PallaCursor?.openSettings?.() },
      { label: 'গ্রাফ ভান্ডারে সব চিত্র এক্সট্রাক্ট করো', kind: 'অ্যাকশন', run: () => autoExtractAllGraphs({ silent: false }) },
      { label: 'বই শিট কলাম কাস্টমাইজ', kind: 'সূত্র', run: () => window.PallaBookSheet?.openColumnCustomizer?.() }
    ];

    const listEl = bd.querySelector('#pck-list');
    const inp = bd.querySelector('#pck-search');
    const render = () => {
      const q = (inp.value || '').trim().toLowerCase();
      const hits = actions.filter((a) => !q || a.label.toLowerCase().includes(q) || a.kind.toLowerCase().includes(q));
      if (q.length >= 2) {
        getFormulas().filter((f) => (f.title || '').toLowerCase().includes(q)).slice(0, 4).forEach((f) => {
          hits.push({ label: f.title, kind: 'সূত্র', run: () => openFormulaPeek(f.id) });
        });
        getGraphs().filter((g) => (g.title || '').toLowerCase().includes(q)).slice(0, 4).forEach((g) => {
          hits.push({ label: g.title, kind: 'গ্রাফ', run: () => openGraphPeek(g.id) });
        });
      }
      listEl.innerHTML = hits.slice(0, 12).map((h, i) => `<button type="button" class="pck-item" data-pck-i="${i}"><span>${esc(h.label)}</span><span class="pck-kind">${esc(h.kind)}</span></button>`).join('') || '<div style="padding:14px;text-align:center;font-size:12px;color:var(--pt-text-muted);">কিছু পাওয়া যায়নি</div>';
      listEl.querySelectorAll('[data-pck-i]').forEach((b) => {
        b.onclick = () => { close(); hits[Number(b.dataset.pckI)]?.run?.(); };
      });
    };
    inp.oninput = render;
    render();
    setTimeout(() => inp.focus(), 20);
  }

  function boot() {
    mountTopJumper();
    mountKeyboardShortcuts();
    wireDelegation();
    setTimeout(() => { decorateFormulaView(); decorateGraphsView(); decorateFlowView(); }, 600);
    // Non-blocking idle graph extraction so গ্রাফ ভান্ডার starts alive instead of 0!
    const idleRun = () => {
      try {
        const gLen = (window.PallaGraphsAPI?.getAll?.() || []).length;
        if (gLen <= 16) autoExtractAllGraphs({ silent: true });
      } catch (e) {}
    };
    if (window.requestIdleCallback) window.requestIdleCallback(idleRun, { timeout: 2200 });
    else setTimeout(idleRun, 1800);
  }

  window.PallaCrossVault = {
    getLinksForQuestion,
    getLinksForFormula,
    getLinksForGraph,
    getLinksForFlowchart,
    detectAssetsInQuestions,
    ingestFromQuestions,
    openAdminBundleStudio,
    getSampleBundleJson,
    getAiBundlePrompt,
    invalidateIndex: () => { idxCache.sig = ''; },
    decorateNow: () => { decorateFormulaView(); decorateGraphsView(); decorateFlowView(); }
  };
  window.PallaGraphExtractor = { autoExtractAll: autoExtractAllGraphs, extractWithAI: extractGraphWithAI };
  window.PallaCommandPalette = { open: openCommandPalette };
  window.PallaPeek = {
    openGraph: openGraphPeek,
    openFormula: openFormulaPeek,
    openFlowchart: openFlowchartPeek,
    openQuestion: openQuestionPeek,
    close: closePeek
  };
  window.PallaLightbox = { open: openLightbox };
  window.PallaUndoToast = { show: showUndoToast };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
