/* Palla Redesigned Minimal Question-First Question Bank UI (v49)
 * Features:
 *  - Minimal single-line header + single unified sticky filter/action bar (zero duplicate bars)
 *  - Clean paginated Question-First cards (20/page) with inline KaTeX ($...$), SVG lightbox,
 *    2x2 interactive options, rationale reveal, and collapsible study footer
 *  - 4-tab Slide-Over Add/Edit Drawer (Paste+Format Guide+AI Prompt | AI Generate | JSON | Manual/Edit)
 *  - Mandatory Pre-Save Staging Preview Modal (stats, dupes, needsReview filter, live preview)
 *  - Gemini API Key modal (localStorage only), chunked batch AI clean w/ 429 retry
 *  - One-click legacy polluted-tag cleanup + duplicate scanner
 *  - Preserves #palla-offline-status-pill inside sidebar footer
 */
(function () {
  'use strict';

  const E = window.PallaQBEngine;
  const bn = (n) => (E ? E.toBnDigits(n) : String(n));
  const esc = (s) => (E ? E.escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const richMath = (s) => (E && typeof E.renderRichMathText === 'function' ? E.renderRichMathText(s) : esc(s));

  const SUBJ_LBL = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত' };
  const PAPER_LBL = { '1': '১ম পত্র', '2': '২য় পত্র' };
  const SUBJ_BY_BN = { 'পদার্থবিজ্ঞান': 'পদার্থবিজ্ঞান', 'রসায়ন': 'রসায়ন', 'উচ্চতর গণিত': 'উচ্চতর গণিত', physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত' };
  const UNI_PRESETS = ['BUET', 'KUET', 'RUET', 'CUET', 'CKRUET', 'BUTEX', 'IUT', 'MIST', 'DU', 'JU', 'RU', 'CU', 'SUST', 'GST', 'MAT', 'DAT', 'HSC', 'BCS'];
  const TYPE_PRESETS = ['কনসেপ্টচুয়াল', 'ক্যালকুলেশন', 'ডেটাভিত্তিক', 'ইঞ্জিনিয়ারিং (বিকল্প)', 'গ্রাফ', 'ট্রিকি'];
  const PAGE_SIZE = 20;
  const OPT_LBL = ['ক', 'খ', 'গ', 'ঘ'];

  const ui = {
    search: '',
    subject: 'all',
    paper: 'all',
    chapter: 'all',
    subtopic: 'all',
    exam: 'all',
    year: 'all',
    qType: 'all',
    hasSvg: false,
    hasAlt: false,
    hasTwist: false,
    status: 'all',
    showAnswers: true,
    showExplanations: false,
    cols: 2,
    page: 1,
    filtered: [],
    allItems: [],
    revealedOpts: new Map(), // qid -> tappedIdx
    openFooters: new Set(),  // qid
    drawerTab: 'paste',
    editId: null,
    draftTopics: [],
    draftExams: [],
    draftTypes: new Set(['কনসেপ্টচুয়াল']),
    stagingItems: [],
    stagingSource: '',
    stagingFilter: 'all',
    stagingOverwrite: false,
    formatGuideOpen: true,
    sampleOpen: false
  };

  function toast(msg, kind) {
    if (typeof window.showToast === 'function') window.showToast(msg, kind || 'info');
  }

  function copyText(str, okMsg) {
    const done = () => toast(okMsg, 'success');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done).catch(() => { fallbackCopy(str); done(); });
    } else { fallbackCopy(str); done(); }
  }
  function fallbackCopy(str) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.cssText = 'position:fixed;top:-9999px;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  function getFormulaTaxonomy() {
    const manifest = window.__PALLA_MANIFEST__;
    if (manifest && Array.isArray(manifest.taxonomy) && manifest.taxonomy.length) return manifest.taxonomy;
    const all = (window.PallaStore && window.PallaStore.getAllFormulas && window.PallaStore.getAllFormulas()) || [];
    const seen = new Map();
    all.forEach((f) => {
      const s = f.subject || 'physics';
      const p = String(f.paper || '1');
      const ch = f.topic || 'সাধারণ';
      const k = `${s}|${p}|${ch}`;
      if (!seen.has(k)) seen.set(k, { subject: s, paper: p, chapter: ch });
    });
    return Array.from(seen.values());
  }

  function getApi() {
    return window.PallaQBankAPI || null;
  }

  function getSelectedIds() {
    const api = getApi();
    return api && api.getSelectedIds ? api.getSelectedIds() : new Set();
  }

  function normSubj(s) {
    if (window.PallaTopicClassifier && typeof window.PallaTopicClassifier.normalizeSubject === 'function') {
      return window.PallaTopicClassifier.normalizeSubject(s);
    }
    return SUBJ_BY_BN[String(s || '').trim()] || String(s || '').trim();
  }

  function normPaper(p) {
    if (window.PallaTopicClassifier && typeof window.PallaTopicClassifier.normalizePaper === 'function') {
      return window.PallaTopicClassifier.normalizePaper(p);
    }
    const s = String(p || '').trim();
    if (s === '1' || s === '১' || s === '১ম') return '১ম পত্র';
    if (s === '2' || s === '২' || s === '২য়' || s === '২য়') return '২য় পত্র';
    return s;
  }

  /* ---- Compact Bangla Font Preferences (persisted in localStorage) ---- */
  const FONT_PREF_KEY = 'palla_qb_font_prefs';
  const FONT_FAMILIES = {
    hind: "'Hind Siliguri','Noto Sans Bengali',sans-serif",
    tiro: "'Tiro Bangla','Noto Serif Bengali','Hind Siliguri',serif",
    noto: "'Noto Sans Bengali','Hind Siliguri',sans-serif"
  };
  const DEFAULT_FONT_PREFS = { family: 'hind', stemPx: 15, optPx: 13.5, ratPx: 12.2, lh: 1.58 };
  function loadFontPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(FONT_PREF_KEY) || '{}');
      return Object.assign({}, DEFAULT_FONT_PREFS, p || {});
    } catch (e) { return Object.assign({}, DEFAULT_FONT_PREFS); }
  }
  let fontPrefs = loadFontPrefs();
  function applyFontPrefs() {
    const rootEl = document.getElementById('view-qbank') || document.documentElement;
    const bnStack = FONT_FAMILIES[fontPrefs.family] || FONT_FAMILIES.hind;
    rootEl.style.setProperty('--pqb-bn-font', bnStack);
    rootEl.style.setProperty('--pqb-stem-px', `${Math.min(22, Math.max(12.5, Number(fontPrefs.stemPx) || 15))}px`);
    rootEl.style.setProperty('--pqb-opt-px', `${Math.min(18, Math.max(11.5, Number(fontPrefs.optPx) || 13.5))}px`);
    rootEl.style.setProperty('--pqb-rat-px', `${Math.min(16, Math.max(10.5, Number(fontPrefs.ratPx) || 12.2))}px`);
    rootEl.style.setProperty('--pqb-lh', String(Number(fontPrefs.lh) || 1.58));
    try { localStorage.setItem(FONT_PREF_KEY, JSON.stringify(fontPrefs)); } catch (e) {}
  }

  /* ---- Styling (Dark-first #0B1120 / #111827 / #0F172A + crisp Light Parity) ---- */
  function injectStyles() {
    if (document.getElementById('palla-v49-qbank-css')) return;
    const st = document.createElement('style');
    st.id = 'palla-v49-qbank-css';
    st.textContent = `
      /* Offline Status Pill inside sidebar footer */
      #palla-offline-status-pill { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 10px; margin:4px 10px 6px; border-radius:10px; border:1px solid #223047; background:#0e1422; color:#94a3b8; font-size:10.5px; font-weight:700; line-height:1.3; }
      #palla-offline-status-pill[data-ready="1"] { border-color:rgba(52,211,153,0.35); color:#6ee7b7; background:rgba(16,185,129,0.08); }
      html.light-mode #palla-offline-status-pill { background:#f1f5f9; border-color:#cbd5e1; color:#475569; }
      html.light-mode #palla-offline-status-pill[data-ready="1"] { background:#ecfdf5; border-color:#6ee7b7; color:#047857; }

      /* Minimal Question Bank Header */
      .pqb-hdr-pill { height:32px; padding:0 10px; border-radius:999px; border:1px solid #253349; background:#111827; color:#e2e8f0; font-size:11px; font-weight:700; display:inline-flex; align-items:center; gap:6px; cursor:pointer; white-space:nowrap; transition:border-color 140ms ease, background 140ms ease; }
      .pqb-hdr-pill[data-active="1"] { border-color:rgba(52,211,153,0.45); color:#6ee7b7; background:rgba(16,185,129,0.1); }
      .pqb-hdr-btn { height:32px; width:32px; border-radius:10px; border:1px solid #253349; background:#111827; color:#e2e8f0; font-size:15px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; transition:background 140ms ease; }
      .pqb-hdr-btn:hover, .pqb-hdr-pill:hover { background:#1c2638; }
      .pqb-hdr-primary { height:32px; padding:0 12px; border-radius:10px; border:1px solid rgba(45,212,191,0.4); background:linear-gradient(135deg,#0d9488,#059669); color:#fff; font-size:12px; font-weight:800; display:inline-flex; align-items:center; gap:5px; cursor:pointer; white-space:nowrap; }
      .pqb-hdr-primary:hover { filter:brightness(1.08); }
      html.light-mode .pqb-hdr-pill, html.light-mode .pqb-hdr-btn { background:#ffffff; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .pqb-hdr-pill[data-active="1"] { background:#ecfdf5; border-color:#34d399; color:#047857; }
      html.light-mode #palla-qb-shell-header h2 { color:#0f172a; }

      /* More Menu */
      .pqb-more-menu { position:absolute; right:0; top:38px; min-width:210px; z-index:900; border-radius:12px; border:1px solid #26344a; background:#0f172a; padding:5px; box-shadow:0 16px 40px rgba(0,0,0,0.45); transform-origin:top right; animation:pqbPopIn 150ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-more-menu { background:#ffffff; border-color:#cbd5e1; box-shadow:0 12px 28px rgba(15,23,42,0.14); }
      .pqb-menu-item { width:100%; text-align:left; padding:8px 10px; border-radius:8px; font-size:12px; font-weight:600; color:#e2e8f0; background:transparent; border:0; cursor:pointer; display:flex; align-items:center; gap:8px; }
      .pqb-menu-item:hover { background:#1e293b; }
      .pqb-menu-danger { color:#fb7185; }
      .pqb-menu-danger:hover { background:rgba(244,63,94,0.14); }
      .pqb-menu-sep { height:1px; background:#1e293b; margin:4px 0; }
      html.light-mode .pqb-menu-item { color:#0f172a; }
      html.light-mode .pqb-menu-item:hover { background:#f1f5f9; }
      html.light-mode .pqb-menu-sep { background:#e2e8f0; }

      /* Unified Sticky Filter & Action Bar */
      .pqb-sticky-bar { position:sticky; top:0; z-index:30; border-radius:14px; border:1px solid #223047; background:#0e1525; padding:10px; display:flex; flex-direction:column; gap:8px; }
      html.light-mode .pqb-sticky-bar { background:#ffffff; border-color:#cbd5e1; }
      .pqb-filter-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
      .pqb-select-strip { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
      .pqb-search-wrap { position:relative; flex:1 1 200px; min-width:160px; }
      .pqb-search-wrap svg { position:absolute; left:10px; top:50%; transform:translateY(-50%); width:14px; height:14px; color:#64748b; pointer-events:none; }
      .pqb-inp, .pqb-sel, .pqb-ta { border-radius:9px; border:1px solid #253349; background:#111827; color:#f1f5f9; font-size:12px; line-height:1.45; outline:none; transition:border-color 140ms ease; }
      .pqb-inp, .pqb-sel { height:33px; padding:0 9px; }
      .pqb-search-inp { width:100%; height:33px; padding:0 10px 0 30px; }
      .pqb-ta { width:100%; padding:10px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11.5px; resize:vertical; }
      .pqb-inp:focus, .pqb-sel:focus, .pqb-ta:focus { border-color:#14b8a6; }
      html.light-mode .pqb-inp, html.light-mode .pqb-sel, html.light-mode .pqb-ta { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-sel { max-width:155px; }

      .pqb-act-row { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; padding-top:7px; border-top:1px solid #1b2638; }
      html.light-mode .pqb-act-row { border-top-color:#e2e8f0; }
      .pqb-grp { display:flex; flex-wrap:wrap; align-items:center; gap:5px; }
      @media (max-width:959px) { #pqb-toggle-cols-btn { display:none !important; } }
      @media (max-width:640px) {
        .pqb-sticky-bar { position:static; padding:8px; gap:6px; }
        .pqb-filter-row { flex-direction:column; align-items:stretch; gap:6px; }
        .pqb-search-wrap { flex:0 0 33px; min-width:0; width:100%; height:33px; }
        .pqb-select-strip { flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; padding-bottom:2px; scrollbar-width:none; }
        .pqb-select-strip::-webkit-scrollbar { display:none; }
        .pqb-select-strip .pqb-sel, .pqb-select-strip .pqb-btn { flex-shrink:0; height:30px; font-size:11px; }
        .pqb-act-row { flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; padding-top:6px; }
        .pqb-act-row::-webkit-scrollbar { display:none; }
        .pqb-grp { flex-wrap:nowrap; flex-shrink:0; }
        .pqb-act-row .pqb-btn { height:28px; padding:0 8px; font-size:10.5px; }
        .pqb-cards-grid { padding-bottom:88px; }
      }

      .pqb-btn { height:30px; padding:0 10px; border-radius:8px; border:1px solid #253349; background:#151e30; color:#cbd5e1; font-size:11px; font-weight:700; line-height:1.3; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap; transition:background 130ms ease, border-color 130ms ease, color 130ms ease; }
      .pqb-btn:hover { background:#1e2b42; color:#f8fafc; }
      .pqb-btn.is-on { border-color:rgba(45,212,191,0.55); background:rgba(20,184,166,0.16); color:#5eead4; }
      .pqb-btn-sky { background:rgba(14,165,233,0.16); border-color:rgba(56,189,248,0.45); color:#bae6fd; }
      .pqb-btn-emerald { background:rgba(16,185,129,0.18); border-color:rgba(52,211,153,0.5); color:#6ee7b7; }
      .pqb-btn-violet { background:rgba(139,92,246,0.2); border-color:rgba(167,139,250,0.48); color:#ddd6fe; }
      .pqb-btn-amber { background:rgba(245,158,11,0.15); border-color:rgba(251,191,36,0.42); color:#fde68a; }
      .pqb-btn-danger { background:rgba(244,63,94,0.14); border-color:rgba(251,113,133,0.42); color:#fda4af; }
      .pqb-btn-exam { background:linear-gradient(135deg,#059669,#0d9488); border-color:rgba(52,211,153,0.4); color:#fff; font-weight:800; }
      .pqb-btn-room { background:rgba(139,92,246,0.22); border-color:rgba(167,139,250,0.5); color:#ede9fe; font-weight:800; }
      html.light-mode .pqb-btn { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-btn:hover { background:#e2e8f0; color:#0f172a; }
      html.light-mode .pqb-btn.is-on { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-btn-sky { background:#e0f2fe; border-color:#38bdf8; color:#0369a1; }
      html.light-mode .pqb-btn-emerald { background:#d1fae5; border-color:#34d399; color:#065f46; }
      html.light-mode .pqb-btn-violet { background:#ede9fe; border-color:#a78bfa; color:#5b21b6; }
      html.light-mode .pqb-btn-amber { background:#fef3c7; border-color:#f59e0b; color:#92400e; }
      html.light-mode .pqb-btn-danger { background:#ffe4e6; border-color:#fb7185; color:#be123c; }
      html.light-mode .pqb-btn-room { background:#ede9fe; border-color:#8b5cf6; color:#5b21b6; }

      /* Active User-Chosen Filter Chips */
      .pqb-chip { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; line-height:1.45; border:1px solid rgba(45,212,191,0.4); background:rgba(20,184,166,0.12); color:#5eead4; }
      .pqb-chip-ex { border-color:rgba(251,191,36,0.4); background:rgba(245,158,11,0.12); color:#fde68a; }
      .pqb-chip button { background:none; border:0; color:inherit; cursor:pointer; font-weight:800; padding:0 1px; line-height:1; }
      html.light-mode .pqb-chip { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-chip-ex { background:#fef3c7; border-color:#f59e0b; color:#92400e; }

      /* Popover Panels */
      .pqb-popover { position:fixed; z-index:9100; border-radius:14px; border:1px solid #26344a; background:#0f172a; padding:12px; box-shadow:0 20px 50px rgba(0,0,0,0.55); width:min(320px,calc(100vw - 24px)); animation:pqbPopIn 150ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-popover { background:#ffffff; border-color:#cbd5e1; box-shadow:0 16px 36px rgba(15,23,42,0.16); color:#0f172a; }

      /* Question-First Card Grid */
      .pqb-cards-grid { display:grid; grid-template-columns:1fr; gap:12px; }
      @media (min-width:960px) {
        .pqb-cards-grid.pqb-cols-2 { grid-template-columns:repeat(2, minmax(0, 1fr)); }
      }
      .pqb-card { border-radius:14px; border:1px solid #1f2b3f; background:#0f172a; padding:13px 14px; display:flex; flex-direction:column; gap:10px; transition:border-color 140ms ease; min-width:0; }
      .pqb-card:hover { border-color:#304361; }
      .pqb-card.is-selected { border-color:#10b981; box-shadow:inset 0 0 0 1px rgba(16,185,129,0.45); }
      .pqb-card.is-review { border-color:rgba(245,158,11,0.5); }
      html.light-mode .pqb-card { background:#ffffff; border-color:#cbd5e1; }
      html.light-mode .pqb-card:hover { border-color:#94a3b8; }

      .pqb-card-hdr { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; }
      .pqb-meta-line { display:flex; flex-wrap:wrap; align-items:center; gap:5px; min-width:0; flex:1; }
      .pqb-num { font-size:11px; font-weight:800; color:#94a3b8; font-variant-numeric:tabular-nums; }
      .pqb-pill { display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:999px; font-size:10px; font-weight:700; line-height:1.45; border:1px solid #26344a; background:#151f30; color:#cbd5e1; max-width:210px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .pqb-pill-exam { border-color:rgba(45,212,191,0.4); background:rgba(20,184,166,0.12); color:#5eead4; }
      .pqb-pill-time { border-color:rgba(56,189,248,0.35); background:rgba(14,165,233,0.1); color:#7dd3fc; font-variant-numeric:tabular-nums; }
      .pqb-pill-topic { border-color:rgba(129,140,248,0.32); background:rgba(99,102,241,0.1); color:#c7d2fe; }
      .pqb-pill-type { border-color:rgba(148,163,184,0.28); background:#131b2b; color:#cbd5e1; }
      .pqb-pill-svg { border-color:rgba(232,121,249,0.4); background:rgba(192,38,211,0.12); color:#f0abfc; }
      .pqb-pill-warn { border-color:rgba(251,191,36,0.45); background:rgba(245,158,11,0.14); color:#fde68a; }
      html.light-mode .pqb-pill { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-pill-exam { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-pill-time { background:#e0f2fe; border-color:#38bdf8; color:#0369a1; }
      html.light-mode .pqb-pill-topic { background:#e0e7ff; border-color:#818cf8; color:#3730a3; }
      html.light-mode .pqb-pill-svg { background:#fae8ff; border-color:#d946ef; color:#86198f; }
      html.light-mode .pqb-pill-warn { background:#fef3c7; border-color:#f59e0b; color:#92400e; }

      .pqb-card-acts { display:flex; align-items:center; gap:3px; flex-shrink:0; }
      .pqb-ico-btn { width:26px; height:26px; border-radius:7px; border:1px solid #223047; background:#141d2e; color:#94a3b8; font-size:12px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
      .pqb-ico-btn:hover { color:#f8fafc; background:#1f2c44; }
      .pqb-ico-del:hover { color:#fb7185; border-color:rgba(244,63,94,0.4); background:rgba(244,63,94,0.12); }
      html.light-mode .pqb-ico-btn { background:#f1f5f9; border-color:#cbd5e1; color:#475569; }
      html.light-mode .pqb-ico-btn:hover { background:#e2e8f0; color:#0f172a; }

      /* Subject Quick-Pills Bar (1-click Physics / Chemistry / Math switching!) */
      .pqb-subj-pills { display:flex; align-items:center; gap:6px; overflow-x:auto; scrollbar-width:none; padding-bottom:2px; }
      .pqb-subj-pills::-webkit-scrollbar { display:none; }
      .pqb-subj-pill { height:30px; padding:0 11px; border-radius:999px; border:1px solid #253349; background:#111927; color:#cbd5e1; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; gap:5px; cursor:pointer; white-space:nowrap; flex-shrink:0; transition:background 130ms ease, border-color 130ms ease, color 130ms ease; }
      .pqb-subj-pill:hover { background:#1b2840; color:#f8fafc; }
      .pqb-subj-pill.is-active { background:rgba(20,184,166,0.18); border-color:rgba(45,212,191,0.65); color:#5eead4; }
      .pqb-subj-pill .pqb-cnt { font-size:10px; opacity:0.8; font-variant-numeric:tabular-nums; }
      html.light-mode .pqb-subj-pill { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-subj-pill.is-active { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }

      /* Stem & Rich KaTeX Typography (balanced KaTeX_Main + customizable Bangla font!) */
      .pqb-stem { font-family:PallaLatin,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',serif); font-size:var(--pqb-stem-px,15px); font-weight:500; color:#f8fafc; line-height:var(--pqb-lh,1.62); word-break:break-word; overflow-x:auto; }
      html.light-mode .pqb-stem { color:#0f172a; }
      .pqb-stem .katex, .pqb-opt-txt .katex, .pqb-opt-rat .katex, .pqb-study-box .katex { font-size:1.07em; font-weight:400; vertical-align:-0.04em; }
      .pqb-math-block { margin:6px 0; overflow-x:auto; padding:4px 0; }
      .pqb-math-block .katex-display { margin:0.25em 0 !important; }

      /* Inline SVG Frame */
      .pqb-svg-frame { border-radius:11px; border:1px solid #1e2d44; background:#090f1c; padding:8px; max-width:400px; cursor:zoom-in; overflow:hidden; transition:border-color 140ms ease; }
      .pqb-svg-frame:hover { border-color:#0891b2; }
      .pqb-svg-frame svg { width:100%; height:auto; max-height:190px; display:block; }
      .pqb-svg-frame img { width:100%; height:auto; max-height:190px; object-fit:contain; display:block; border-radius:6px; }

      /* 2x2 Options Grid — explicit regular/medium weights to block global button bold inheritance! */
      .pqb-opts-grid { display:grid; grid-template-columns:1fr; gap:7px; }
      @media (min-width:540px) {
        .pqb-opts-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); }
      }
      .pqb-opt { font-family:PallaLatin,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',serif) !important; font-weight:400 !important; text-align:left; border-radius:10px; border:1px solid #223047; background:#111927; padding:9px 11px; color:#e2e8f0; font-size:var(--pqb-opt-px,13.5px); line-height:var(--pqb-lh,1.55); cursor:pointer; display:flex; flex-direction:column; gap:4px; transition:border-color 130ms ease, background 130ms ease; min-width:0; }
      .pqb-opt:hover { border-color:#38bdf8; }
      .pqb-opt.is-correct { border-color:rgba(16,185,129,0.7); background:rgba(16,185,129,0.12); color:#ecfdf5; }
      .pqb-opt.is-wrong-pick { border-color:rgba(244,63,94,0.7); background:rgba(244,63,94,0.12); color:#ffe4e6; }
      html.light-mode .pqb-opt { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .pqb-opt.is-correct { background:#ecfdf5; border-color:#10b981; color:#064e3b; }
      html.light-mode .pqb-opt.is-wrong-pick { background:#fff1f2; border-color:#f43f5e; color:#881337; }
      .pqb-opt-head { display:flex; align-items:flex-start; gap:7px; min-width:0; }
      .pqb-opt-key { width:22px; height:22px; border-radius:6px; background:#1e293b; color:#cbd5e1; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
      .pqb-opt.is-correct .pqb-opt-key { background:#10b981; color:#052e16; }
      .pqb-opt.is-wrong-pick .pqb-opt-key { background:#f43f5e; color:#fff; }
      html.light-mode .pqb-opt-key { background:#e2e8f0; color:#334155; }
      .pqb-opt-txt { flex:1; min-width:0; font-size:var(--pqb-opt-px,14px); font-weight:500; line-height:var(--pqb-lh,1.52); overflow-x:auto; }
      .pqb-opt-rat { font-size:var(--pqb-rat-px,12.2px); font-weight:400 !important; color:#cbd5e1; line-height:var(--pqb-lh,1.55); padding-left:29px; }
      .pqb-opt.is-correct .pqb-opt-rat { color:#86efac; }
      html.light-mode .pqb-opt-rat { color:#475569; }
      html.light-mode .pqb-opt.is-correct .pqb-opt-rat { color:#047857; }

      /* Collapsible Study Footer */
      .pqb-card-foot { border-top:1px solid #1b2638; padding-top:7px; display:flex; flex-direction:column; gap:6px; }
      html.light-mode .pqb-card-foot { border-top-color:#e2e8f0; }
      .pqb-foot-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; }
      .pqb-study-box { font-family:PallaLatin,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',serif); border-radius:10px; border:1px solid #1e293b; background:#0b1120; padding:10px 12px; font-size:var(--pqb-rat-px,12.8px); font-weight:400; color:#cbd5e1; line-height:var(--pqb-lh,1.62); display:flex; flex-direction:column; gap:7px; }
      html.light-mode .pqb-study-box { background:#f8fafc; border-color:#cbd5e1; color:#1e293b; }
      .pqb-study-lbl { font-size:11px; font-weight:700; color:#7dd3fc; margin-bottom:2px; }
      html.light-mode .pqb-study-lbl { color:#0369a1; }
      .pqb-warn-box { padding:7px 9px; border-radius:8px; border-left:3px solid #f59e0b; background:rgba(245,158,11,0.1); color:#fde68a; font-size:12px; font-weight:400; line-height:1.55; }
      html.light-mode .pqb-warn-box { background:#fef3c7; color:#92400e; }

      /* Pagination */
      .pqb-pagination { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:6px; padding:6px 0 18px; font-size:12px; color:#94a3b8; }

      /* Slide-Over Drawer & Modals */
      .pqb-backdrop { position:fixed; inset:0; z-index:9200; background:rgba(2,6,23,0.72); display:flex; justify-content:flex-end; animation:pqbFadeIn 160ms ease; }
      .pqb-backdrop.is-center { justify-content:center; align-items:center; padding:14px; }
      .pqb-drawer { width:min(680px,100vw); height:100%; background:#0b1120; border-left:1px solid #223047; display:flex; flex-direction:column; overflow:hidden; animation:pqbSlideIn 220ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-drawer { background:#f8fafc; border-left-color:#cbd5e1; color:#0f172a; }
      .pqb-modal { width:min(820px,100%); max-height:92vh; border-radius:16px; border:1px solid #26344a; background:#0b1120; display:flex; flex-direction:column; overflow:hidden; animation:pqbPopIn 180ms cubic-bezier(0.22,1,0.36,1); }
      .pqb-modal-sm { width:min(460px,100%); }
      html.light-mode .pqb-modal { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-dhdr { padding:12px 16px; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:10px; background:#0f172a; }
      html.light-mode .pqb-dhdr { background:#ffffff; border-bottom-color:#cbd5e1; }
      .pqb-dbody { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
      .pqb-dfoot { padding:10px 16px; border-top:1px solid #1e293b; background:#0f172a; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
      html.light-mode .pqb-dfoot { background:#ffffff; border-top-color:#cbd5e1; }

      .pqb-tabs { display:flex; gap:4px; padding:8px 16px; border-bottom:1px solid #1e293b; background:#0d1424; overflow-x:auto; }
      html.light-mode .pqb-tabs { background:#f1f5f9; border-bottom-color:#cbd5e1; }
      .pqb-tab { height:32px; padding:0 12px; border-radius:8px; border:1px solid transparent; background:transparent; color:#94a3b8; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap; }
      .pqb-tab.is-active { background:#111c33; border-color:#0d9488; color:#5eead4; }
      html.light-mode .pqb-tab.is-active { background:#ffffff; border-color:#14b8a6; color:#0f766e; }

      .pqb-box { border:1px solid #1f2d45; background:#0f172a; border-radius:12px; padding:11px; }
      html.light-mode .pqb-box { background:#ffffff; border-color:#cbd5e1; }
      .pqb-sample-pre { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:10.5px; line-height:1.55; white-space:pre-wrap; word-break:break-word; padding:10px; border-radius:10px; background:#070b14; border:1px solid #1e293b; color:#cbd5e1; max-height:240px; overflow:auto; }
      html.light-mode .pqb-sample-pre { background:#f1f5f9; border-color:#cbd5e1; color:#1e293b; }
      .pqb-rule-list { margin:0; padding-left:14px; display:flex; flex-direction:column; gap:4px; font-size:11.5px; line-height:1.55; color:#cbd5e1; }
      html.light-mode .pqb-rule-list { color:#334155; }
      .pqb-rule-list code { background:rgba(14,165,233,0.14); color:#7dd3fc; padding:1px 4px; border-radius:4px; font-size:10.5px; }
      html.light-mode .pqb-rule-list code { background:#e0f2fe; color:#0369a1; }

      .pqb-progress { height:6px; border-radius:999px; background:#1e293b; overflow:hidden; }
      .pqb-progress > div { height:100%; background:linear-gradient(90deg,#14b8a6,#8b5cf6); transition:width 200ms ease; }

      /* Animations (suppressed cleanly in shanto-mode & prefers-reduced-motion) */
      @keyframes pqbFadeIn { from { opacity:0; } to { opacity:1; } }
      @keyframes pqbPopIn { from { opacity:0; transform:translate3d(0,-6px,0) scale(0.985); } to { opacity:1; transform:translate3d(0,0,0) scale(1); } }
      @keyframes pqbSlideIn { from { opacity:0; transform:translate3d(28px,0,0); } to { opacity:1; transform:translate3d(0,0,0); } }
      html.shanto-mode .pqb-backdrop, html.shanto-mode .pqb-drawer, html.shanto-mode .pqb-modal, html.shanto-mode .pqb-more-menu, html.shanto-mode .pqb-popover { animation:none !important; }
      @media (prefers-reduced-motion:reduce) { .pqb-backdrop, .pqb-drawer, .pqb-modal, .pqb-more-menu, .pqb-popover { animation:none !important; } }
    `;
    document.head.appendChild(st);
  }

  /* ---- Offline Status Pill (Preserved inside sidebar footer) ---- */
  function mountOfflineStatusPill() {
    if (document.getElementById('palla-offline-status-pill')) return;
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    const footer = sb.lastElementChild || sb;
    const pill = document.createElement('div');
    pill.id = 'palla-offline-status-pill';
    pill.setAttribute('data-ready', window.PallaStore?.isReady() ? '1' : '0');
    const st = window.PallaStore ? window.PallaStore.getStatus() : { done: 0, total: 0, ready: false };
    const txt = document.createElement('span');
    txt.id = 'palla-offline-status-txt';
    txt.textContent = st.ready && st.total > 0 ? `অফলাইন প্রস্তুত: ${st.done}/${st.total}` : (st.total > 0 ? `প্রস্তুত হচ্ছে: ${st.done}/${st.total}` : 'অফলাইন রেডি');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = 'ক্যাশ রিফ্রেশ';
    btn.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer;font-size:12px;padding:0 2px;line-height:1;';
    btn.textContent = '↻';
    btn.addEventListener('click', () => { if (window.PallaStore?.refreshCache) window.PallaStore.refreshCache(); });
    pill.appendChild(txt);
    pill.appendChild(btn);
    footer.insertBefore(pill, footer.firstChild);
  }

  /* ---- True Cascading Facet Extraction & Filtering (Subject -> Paper -> Chapter -> Subtopic!) ---- */
  function getNormTopics(q) {
    return (q.topics || []).map((t) => ({
      subject: normSubj(t.subject),
      paper: normPaper(t.paper),
      chapter: String(t.chapter || '').trim(),
      subtopic: String(t.subtopic || t.topic || '').trim(),
      canonicalPath: t.canonicalPath || ''
    })).filter((t) => t.subject || t.chapter || t.subtopic);
  }

  function computeFacets(items) {
    const subjCounts = new Map();
    const paperCounts = new Map();
    const chapterCounts = new Map();
    const subtopicCounts = new Map();
    const exams = new Map();
    const years = new Set();
    const types = new Set();
    let untaggedCount = 0;

    items.forEach((raw) => {
      const q = E ? E.normalizeQuestion(raw) : raw;
      const topics = getNormTopics(q);
      if (!topics.length) untaggedCount++;

      // Subject totals (always across full bank so quick-pills show true counts!)
      const seenS = new Set();
      topics.forEach((t) => {
        if (t.subject && !seenS.has(t.subject)) {
          seenS.add(t.subject);
          subjCounts.set(t.subject, (subjCounts.get(t.subject) || 0) + 1);
        }
      });

      // Papers scoped to active subject
      const seenP = new Set();
      topics.forEach((t) => {
        if (ui.subject !== 'all' && ui.subject !== '__untagged__' && t.subject !== ui.subject) return;
        if (t.paper && !seenP.has(t.paper)) {
          seenP.add(t.paper);
          paperCounts.set(t.paper, (paperCounts.get(t.paper) || 0) + 1);
        }
      });

      // Chapters scoped to active subject + paper
      const seenC = new Set();
      topics.forEach((t) => {
        if (ui.subject !== 'all' && ui.subject !== '__untagged__' && t.subject !== ui.subject) return;
        if (ui.paper !== 'all' && t.paper !== ui.paper) return;
        if (t.chapter && !seenC.has(t.chapter)) {
          seenC.add(t.chapter);
          chapterCounts.set(t.chapter, (chapterCounts.get(t.chapter) || 0) + 1);
        }
      });

      // Subtopics scoped to active subject + paper + chapter
      const seenSub = new Set();
      topics.forEach((t) => {
        if (ui.subject !== 'all' && ui.subject !== '__untagged__' && t.subject !== ui.subject) return;
        if (ui.paper !== 'all' && t.paper !== ui.paper) return;
        if (ui.chapter !== 'all' && t.chapter !== ui.chapter) return;
        if (t.subtopic && !seenSub.has(t.subtopic)) {
          seenSub.add(t.subtopic);
          subtopicCounts.set(t.subtopic, (subtopicCounts.get(t.subtopic) || 0) + 1);
        }
      });

      (q.exams || []).forEach((ex) => {
        if (ex.institution) exams.set(ex.institution, (exams.get(ex.institution) || 0) + 1);
        if (ex.year) years.add(ex.year);
      });
      (q.questionTypes || []).forEach((tp) => { if (tp) types.add(tp); });
    });

    const sortEntries = (m) => Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return {
      subjCounts,
      subjects: sortEntries(subjCounts).map(([k]) => k),
      paperEntries: Array.from(paperCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      chapterEntries: sortEntries(chapterCounts),
      subtopicEntries: sortEntries(subtopicCounts),
      subtopics: sortEntries(subtopicCounts).map(([k]) => k),
      exams,
      years: Array.from(years).sort().reverse(),
      types: Array.from(types).sort(),
      untaggedCount
    };
  }

  function applyFilters(allItems) {
    const term = ui.search.trim().toLowerCase();
    return allItems.filter((raw) => {
      const q = E ? E.normalizeQuestion(raw) : raw;
      const topics = getNormTopics(q);
      if (ui.subject === '__untagged__') {
        if (topics.length > 0) return false;
      } else if (ui.subject !== 'all') {
        if (!topics.some((t) => t.subject === ui.subject)) return false;
      }
      if (ui.paper !== 'all' && !topics.some((t) => (ui.subject === 'all' || ui.subject === '__untagged__' || t.subject === ui.subject) && t.paper === ui.paper)) return false;
      if (ui.chapter !== 'all' && !topics.some((t) => (ui.subject === 'all' || ui.subject === '__untagged__' || t.subject === ui.subject) && (ui.paper === 'all' || t.paper === ui.paper) && t.chapter === ui.chapter)) return false;
      if (ui.subtopic !== 'all' && !topics.some((t) => (ui.subject === 'all' || ui.subject === '__untagged__' || t.subject === ui.subject) && (ui.paper === 'all' || t.paper === ui.paper) && (ui.chapter === 'all' || t.chapter === ui.chapter) && t.subtopic === ui.subtopic)) return false;
      if (ui.exam !== 'all' && !(q.exams || []).some((ex) => ex.institution === ui.exam)) return false;
      if (ui.year !== 'all' && !(q.exams || []).some((ex) => ex.year === ui.year)) return false;
      if (ui.qType !== 'all' && !(q.questionTypes || []).includes(ui.qType)) return false;
      if (ui.hasSvg && !((q.questionMedia && (q.questionMedia.svg || q.questionMedia.imageUrl)) || (q.explanationMedia && (q.explanationMedia.svg || q.explanationMedia.imageUrl)))) return false;
      if (ui.hasAlt && !(q.alternatives && q.alternatives.length)) return false;
      if (ui.hasTwist && !(q.twists && q.twists.length)) return false;
      if (ui.status !== 'all' && q.status !== ui.status) return false;
      if (term) {
        const hay = [
          q.stem || q.question || '',
          q.reference || '',
          topics.map((t) => t.canonicalPath || `${t.subject} ${t.paper} ${t.chapter} ${t.subtopic}`).join(' '),
          (q.exams || []).map((ex) => `${ex.institution} ${ex.year} ${ex.label}`).join(' '),
          (q.concepts || []).join(' '),
          (q.formulas || []).join(' '),
          (q.options || []).map((o) => (typeof o === 'string' ? o : o.text)).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function hasActiveFilters() {
    return Boolean(
      ui.search.trim() || ui.subject !== 'all' || ui.paper !== 'all' ||
      ui.chapter !== 'all' || ui.subtopic !== 'all' || ui.exam !== 'all' ||
      ui.year !== 'all' || ui.qType !== 'all' || ui.hasSvg || ui.hasAlt ||
      ui.hasTwist || ui.status !== 'all'
    );
  }

  function resetFilters() {
    ui.search = ''; ui.subject = 'all'; ui.paper = 'all'; ui.chapter = 'all';
    ui.subtopic = 'all'; ui.exam = 'all'; ui.year = 'all'; ui.qType = 'all';
    ui.hasSvg = false; ui.hasAlt = false; ui.hasTwist = false; ui.status = 'all';
    ui.page = 1;
    refreshView();
  }

  /* ---- Render Unified Sticky Filter & Action Bar ---- */
  function renderStickyBar(facets, filtered) {
    const bar = document.getElementById('palla-qb-sticky-bar');
    if (!bar) return;
    const selIds = getSelectedIds();
    const selCount = selIds.size;

    const chips = [];
    if (ui.subject !== 'all') chips.push({ k: 'subject', l: ui.subject });
    if (ui.paper !== 'all') chips.push({ k: 'paper', l: ui.paper });
    if (ui.chapter !== 'all') chips.push({ k: 'chapter', l: ui.chapter });
    if (ui.subtopic !== 'all') chips.push({ k: 'subtopic', l: ui.subtopic });
    if (ui.exam !== 'all') chips.push({ k: 'exam', l: ui.exam, ex: true });
    if (ui.year !== 'all') chips.push({ k: 'year', l: ui.year, ex: true });
    if (ui.qType !== 'all') chips.push({ k: 'qType', l: ui.qType });
    if (ui.hasSvg) chips.push({ k: 'hasSvg', l: 'SVG আছে' });
    if (ui.hasAlt) chips.push({ k: 'hasAlt', l: 'বিকল্প আছে' });
    if (ui.hasTwist) chips.push({ k: 'hasTwist', l: 'টুইস্ট আছে' });
    if (ui.status !== 'all') chips.push({ k: 'status', l: ui.status === 'needsReview' ? 'রিভিউ দরকার' : (ui.status === 'draft' ? 'ড্রাফট' : 'প্রকাশিত') });

    const examOpts = Array.from(facets.exams.entries()).sort((a, b) => b[1] - a[1]);
    const extraCount = (ui.subtopic !== 'all' ? 1 : 0) + (ui.qType !== 'all' ? 1 : 0) + (ui.hasSvg ? 1 : 0) + (ui.hasAlt ? 1 : 0) + (ui.hasTwist ? 1 : 0) + (ui.status !== 'all' ? 1 : 0);
    const pageSlice = filtered.slice((ui.page - 1) * PAGE_SIZE, ui.page * PAGE_SIZE);
    const allPageSelected = pageSlice.length > 0 && pageSlice.every((q) => selIds.has(q.id));

    const subjPillOrder = Array.from(facets.subjCounts.entries()).sort((a, b) => b[1] - a[1]);
    bar.innerHTML = `
      <!-- 1-Click Subject Quick-Pills (Physics / Chemistry / Math / Untagged) -->
      <div class="pqb-subj-pills" role="tablist" aria-label="বিষয় দ্রুত বাছাই">
        <button type="button" class="pqb-subj-pill ${ui.subject === 'all' ? 'is-active' : ''}" data-pqb-subj-pill="all">সব <span class="pqb-cnt">(${bn(ui.allItems.length)})</span></button>
        ${subjPillOrder.map(([s, c]) => `<button type="button" class="pqb-subj-pill ${ui.subject === s ? 'is-active' : ''}" data-pqb-subj-pill="${esc(s)}">${esc(s)} <span class="pqb-cnt">(${bn(c)})</span></button>`).join('')}
        ${facets.untaggedCount > 0 ? `<button type="button" class="pqb-subj-pill ${ui.subject === '__untagged__' ? 'is-active' : ''}" data-pqb-subj-pill="__untagged__">টপিক নেই <span class="pqb-cnt">(${bn(facets.untaggedCount)})</span></button>` : ''}
      </div>

      <div class="pqb-filter-row">
        <div class="pqb-search-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="pqb-ui-search" type="search" class="pqb-inp pqb-search-inp" placeholder="প্রশ্ন, টপিক, সূত্র বা রেফারেন্স খুঁজো..." value="${esc(ui.search)}" />
        </div>
        <div class="pqb-select-strip">
          <select id="pqb-f-subject" class="pqb-sel" aria-label="বিষয়">
            <option value="all">সব বিষয় (${bn(ui.allItems.length)})</option>
            ${subjPillOrder.map(([s, c]) => `<option value="${esc(s)}" ${ui.subject === s ? 'selected' : ''}>${esc(s)} (${bn(c)})</option>`).join('')}
          </select>
          <select id="pqb-f-paper" class="pqb-sel" aria-label="পত্র">
            <option value="all">সব পত্র</option>
            ${facets.paperEntries.map(([p, c]) => `<option value="${esc(p)}" ${ui.paper === p ? 'selected' : ''}>${esc(p)} (${bn(c)})</option>`).join('')}
          </select>
          <select id="pqb-f-chapter" class="pqb-sel" aria-label="অধ্যায়" style="max-width:190px;">
            <option value="all">সব অধ্যায় (${bn(facets.chapterEntries.length)})</option>
            ${facets.chapterEntries.map(([c, n]) => `<option value="${esc(c)}" ${ui.chapter === c ? 'selected' : ''}>${esc(c)} (${bn(n)})</option>`).join('')}
          </select>
          ${facets.subtopicEntries.length ? `
          <select id="pqb-f-subtopic" class="pqb-sel" aria-label="সাব-টপিক" style="max-width:170px;">
            <option value="all">সব টপিক (${bn(facets.subtopicEntries.length)})</option>
            ${facets.subtopicEntries.map(([st, n]) => `<option value="${esc(st)}" ${ui.subtopic === st ? 'selected' : ''}>${esc(st)} (${bn(n)})</option>`).join('')}
          </select>` : ''}
          <select id="pqb-f-exam" class="pqb-sel" aria-label="পরীক্ষা">
            <option value="all">সব পরীক্ষা</option>
            ${examOpts.map(([k, v]) => `<option value="${esc(k)}" ${ui.exam === k ? 'selected' : ''}>${esc(k)} (${bn(v)})</option>`).join('')}
          </select>
          <select id="pqb-f-year" class="pqb-sel" aria-label="সাল">
            <option value="all">সব সাল</option>
            ${facets.years.map((y) => `<option value="${esc(y)}" ${ui.year === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}
          </select>
          <button id="pqb-more-filter-btn" type="button" class="pqb-btn ${extraCount ? 'is-on' : ''}">ফিল্টার +${extraCount ? ` (${bn(extraCount)})` : ''}</button>
          ${hasActiveFilters() ? `<button id="pqb-reset-filter-btn" type="button" class="pqb-btn" title="সব ফিল্টার রিসেট">↺ রিসেট</button>` : ''}
        </div>
      </div>

      <div class="pqb-act-row">
        <div class="pqb-grp">
          <label class="pqb-btn" style="cursor:pointer;">
            <input id="pqb-select-page-chk" type="checkbox" ${allPageSelected ? 'checked' : ''} style="accent-color:#10b981;margin:0;" />
            <span>এই পেজ (${bn(filtered.length)}টি)</span>
          </label>
          ${selCount > 0 ? `
            <span class="pqb-chip">${bn(selCount)}টি নির্বাচিত <button type="button" id="pqb-clear-sel-chip" title="খালি করো">×</button></span>
            <button type="button" id="pqb-bulk-draft-btn" class="pqb-btn pqb-btn-violet">+ ড্রাফটে</button>
            <button type="button" id="pqb-bulk-del-btn" class="pqb-btn pqb-btn-danger">ডিলিট</button>
          ` : chips.map((c) => `<span class="pqb-chip ${c.ex ? 'pqb-chip-ex' : ''}">${esc(c.l)} <button type="button" data-pqb-rmchip="${esc(c.k)}" aria-label="সরাও">×</button></span>`).join('')}
        </div>
        <div class="pqb-grp">
          <button id="pqb-toggle-ans-btn" type="button" class="pqb-btn ${ui.showAnswers ? 'is-on' : ''}">${ui.showAnswers ? '👁 উত্তর চালু' : '🙈 উত্তর লুকানো'}</button>
          <button id="pqb-toggle-exp-btn" type="button" class="pqb-btn ${ui.showExplanations ? 'is-on' : ''}">ব্যাখ্যা</button>
          <button id="pqb-toggle-cols-btn" type="button" class="pqb-btn" title="১ বা ২ কলাম লেআউট">${ui.cols === 2 ? '⊞ ২ কলাম' : '☰ ১ কলাম'}</button>
          <button id="pqb-exam-settings-btn" type="button" class="pqb-btn" title="পরীক্ষার সময় ও নেগেটিভ মার্ক সেটিংস">⚙</button>
          <button id="pqb-launch-self-btn" type="button" class="pqb-btn pqb-btn-exam">▶ সেলফ পরীক্ষা</button>
          <button id="pqb-launch-room-btn" type="button" class="pqb-btn pqb-btn-room">লাইভ রুম</button>
        </div>
      </div>
    `;

    // Bind bar listeners
    const searchEl = document.getElementById('pqb-ui-search');
    if (searchEl) {
      let tid = 0;
      searchEl.addEventListener('input', (e) => {
        ui.search = e.target.value || '';
        ui.page = 1;
        clearTimeout(tid);
        tid = setTimeout(() => {
          const caret = searchEl.selectionStart;
          refreshView({ keepFocusSearch: true, caret });
        }, 120);
      });
    }
    // Cascading resets: changing Subject resets Paper/Chapter/Subtopic; Paper resets Chapter/Subtopic; Chapter resets Subtopic!
    bar.querySelectorAll('[data-pqb-subj-pill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.subject = btn.dataset.pqbSubjPill || 'all';
        ui.paper = 'all';
        ui.chapter = 'all';
        ui.subtopic = 'all';
        ui.page = 1;
        refreshView();
      });
    });
    const bindSel = (id, key) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        ui[key] = e.target.value || 'all';
        if (key === 'subject') { ui.paper = 'all'; ui.chapter = 'all'; ui.subtopic = 'all'; }
        else if (key === 'paper') { ui.chapter = 'all'; ui.subtopic = 'all'; }
        else if (key === 'chapter') { ui.subtopic = 'all'; }
        ui.page = 1;
        refreshView();
      });
    };
    bindSel('pqb-f-subject', 'subject');
    bindSel('pqb-f-paper', 'paper');
    bindSel('pqb-f-chapter', 'chapter');
    bindSel('pqb-f-subtopic', 'subtopic');
    bindSel('pqb-f-exam', 'exam');
    bindSel('pqb-f-year', 'year');

    document.getElementById('pqb-reset-filter-btn')?.addEventListener('click', resetFilters);
    document.getElementById('pqb-more-filter-btn')?.addEventListener('click', (e) => openExtraFilterPopover(e.currentTarget, facets));
    document.getElementById('pqb-exam-settings-btn')?.addEventListener('click', (e) => openExamSettingsPopover(e.currentTarget));
    document.getElementById('pqb-toggle-ans-btn')?.addEventListener('click', () => { ui.showAnswers = !ui.showAnswers; refreshView(); });
    document.getElementById('pqb-toggle-exp-btn')?.addEventListener('click', () => {
      ui.showExplanations = !ui.showExplanations;
      if (ui.showExplanations) ui.filtered.slice((ui.page - 1) * PAGE_SIZE, ui.page * PAGE_SIZE).forEach((q) => ui.openFooters.add(q.id));
      else ui.openFooters.clear();
      refreshView();
    });
    document.getElementById('pqb-toggle-cols-btn')?.addEventListener('click', () => { ui.cols = ui.cols === 2 ? 1 : 2; refreshView(); });

    document.getElementById('pqb-select-page-chk')?.addEventListener('change', (e) => {
      const ids = getSelectedIds();
      pageSlice.forEach((q) => { if (e.target.checked) ids.add(q.id); else ids.delete(q.id); });
      refreshView();
    });
    document.getElementById('pqb-clear-sel-chip')?.addEventListener('click', () => {
      getSelectedIds().clear();
      refreshView();
    });
    document.getElementById('pqb-bulk-draft-btn')?.addEventListener('click', () => {
      const api = getApi();
      let cnt = 0;
      getSelectedIds().forEach((id) => { if (api?.toDraftById?.(id)) cnt++; });
      toast(`${bn(cnt)}টি প্রশ্ন ড্রাফটে যোগ হয়েছে!`, 'success');
    });
    document.getElementById('pqb-bulk-del-btn')?.addEventListener('click', () => {
      const ids = Array.from(getSelectedIds());
      if (!ids.length) return;
      const run = () => {
        const dropped = getApi()?.deleteMany?.(ids) || 0;
        toast(`${bn(dropped)}টি প্রশ্ন মুছে ফেলা হয়েছে।`, 'info');
      };
      if (typeof window.showConfirmDialog === 'function') window.showConfirmDialog('নির্বাচিত প্রশ্ন মুছুন', `${bn(ids.length)}টি প্রশ্ন স্থায়ীভাবে মুছে ফেলবেন?`, run);
      else run();
    });
    document.getElementById('pqb-launch-self-btn')?.addEventListener('click', () => getApi()?.launchFilteredExam?.(false));
    document.getElementById('pqb-launch-room-btn')?.addEventListener('click', () => getApi()?.launchFilteredExam?.(true));

    bar.querySelectorAll('[data-pqb-rmchip]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.pqbRmchip;
        if (k === 'hasSvg' || k === 'hasAlt' || k === 'hasTwist') ui[k] = false;
        else ui[k] = 'all';
        ui.page = 1;
        refreshView();
      });
    });
  }

  /* ---- Floating Popovers (Extra Filters & Exam Settings) ---- */
  function closePopovers() {
    document.querySelectorAll('.pqb-popover').forEach((el) => el.remove());
  }

  function placePopover(pop, anchor) {
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    let left = Math.min(window.innerWidth - pr.width - 12, Math.max(12, r.right - pr.width));
    let top = r.bottom + 6;
    if (top + pr.height > window.innerHeight - 12) top = Math.max(12, r.top - pr.height - 6);
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function openExtraFilterPopover(anchor, facets) {
    const existing = document.getElementById('pqb-extra-pop');
    closePopovers();
    if (existing) return;
    const pop = document.createElement('div');
    pop.id = 'pqb-extra-pop';
    pop.className = 'pqb-popover space-y-2.5';
    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:12.5px;">অতিরিক্ত ফিল্টার</strong>
        <button type="button" class="pqb-ico-btn" data-close="1">×</button>
      </div>
      <div>
        <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">সাব-টপিক</div>
        <select id="pqb-ep-subtopic" class="pqb-sel" style="width:100%;max-width:none;">
          <option value="all">সব সাব-টপিক</option>
          ${facets.subtopics.map((s) => `<option value="${esc(s)}" ${ui.subtopic === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
      </div>
      <div>
        <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">প্রশ্নের ধরন</div>
        <select id="pqb-ep-qtype" class="pqb-sel" style="width:100%;max-width:none;">
          <option value="all">সব ধরন</option>
          ${facets.types.map((t) => `<option value="${esc(t)}" ${ui.qType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
      </div>
      <div>
        <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">স্ট্যাটাস</div>
        <select id="pqb-ep-status" class="pqb-sel" style="width:100%;max-width:none;">
          <option value="all" ${ui.status === 'all' ? 'selected' : ''}>সব স্ট্যাটাস</option>
          <option value="published" ${ui.status === 'published' ? 'selected' : ''}>প্রকাশিত</option>
          <option value="needsReview" ${ui.status === 'needsReview' ? 'selected' : ''}>রিভিউ দরকার</option>
          <option value="draft" ${ui.status === 'draft' ? 'selected' : ''}>ড্রাফট</option>
        </select>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:12px;">
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-svg" ${ui.hasSvg ? 'checked' : ''} style="accent-color:#14b8a6;" /> SVG / চিত্র আছে</label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-alt" ${ui.hasAlt ? 'checked' : ''} style="accent-color:#14b8a6;" /> বিকল্প শর্টকাট আছে</label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-twist" ${ui.hasTwist ? 'checked' : ''} style="accent-color:#14b8a6;" /> ঘোরানো / টুইস্ট আছে</label>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:6px;padding-top:4px;">
        <button type="button" class="pqb-btn" id="pqb-ep-reset">রিসেট</button>
        <button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-ep-apply">প্রয়োগ করো</button>
      </div>
    `;
    pop.querySelector('[data-close]').addEventListener('click', closePopovers);
    pop.querySelector('#pqb-ep-reset').addEventListener('click', () => {
      ui.subtopic = 'all'; ui.qType = 'all'; ui.status = 'all'; ui.hasSvg = false; ui.hasAlt = false; ui.hasTwist = false;
      closePopovers(); ui.page = 1; refreshView();
    });
    pop.querySelector('#pqb-ep-apply').addEventListener('click', () => {
      ui.subtopic = pop.querySelector('#pqb-ep-subtopic').value;
      ui.qType = pop.querySelector('#pqb-ep-qtype').value;
      ui.status = pop.querySelector('#pqb-ep-status').value;
      ui.hasSvg = pop.querySelector('#pqb-ep-svg').checked;
      ui.hasAlt = pop.querySelector('#pqb-ep-alt').checked;
      ui.hasTwist = pop.querySelector('#pqb-ep-twist').checked;
      closePopovers(); ui.page = 1; refreshView();
    });
    placePopover(pop, anchor);
  }

  function openExamSettingsPopover(anchor) {
    const existing = document.getElementById('pqb-exam-pop');
    closePopovers();
    if (existing) return;
    const tEl = document.getElementById('qbank-exam-title');
    const mEl = document.getElementById('qbank-total-minutes');
    const nEl = document.getElementById('qbank-neg-mark');
    const sqEl = document.getElementById('qbank-shuffle-q');
    const soEl = document.getElementById('qbank-shuffle-opt');
    const pop = document.createElement('div');
    pop.id = 'pqb-exam-pop';
    pop.className = 'pqb-popover space-y-2.5';
    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:12.5px;">সেলফ পরীক্ষা ও লাইভ রুম সেটিংস</strong>
        <button type="button" class="pqb-ico-btn" data-close="1">×</button>
      </div>
      <div>
        <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">পরীক্ষার নাম</div>
        <input id="pqb-ex-title" class="pqb-inp" style="width:100%;" placeholder="যেমন: BUET প্রিলি মডেল টেস্ট" value="${esc(tEl?.value || '')}" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div>
          <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">মোট সময় (মিনিট)</div>
          <input id="pqb-ex-mins" type="number" min="1" max="300" class="pqb-inp" style="width:100%;" value="${esc(mEl?.value || '15')}" />
        </div>
        <div>
          <div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">নেগেটিভ মার্ক</div>
          <select id="pqb-ex-neg" class="pqb-sel" style="width:100%;max-width:none;">
            <option value="-0.25" ${(nEl?.value || '-0.25') === '-0.25' ? 'selected' : ''}>-০.২৫ (ডিফল্ট)</option>
            <option value="0" ${nEl?.value === '0' ? 'selected' : ''}>০ (নেই)</option>
            <option value="-0.5" ${nEl?.value === '-0.5' ? 'selected' : ''}>-০.৫০ (কঠোর)</option>
          </select>
        </div>
      </div>
      <div style="display:flex;gap:12px;font-size:11.5px;">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="pqb-ex-sq" ${sqEl?.checked !== false ? 'checked' : ''} style="accent-color:#10b981;" /> প্রশ্ন এলোমেলো</label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="pqb-ex-so" ${soEl?.checked !== false ? 'checked' : ''} style="accent-color:#10b981;" /> অপশন এলোমেলো</label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:4px;">
        <button type="button" class="pqb-btn pqb-btn-exam" style="justify-content:center;" id="pqb-ex-go-self">▶ শুরু করো</button>
        <button type="button" class="pqb-btn pqb-btn-room" style="justify-content:center;" id="pqb-ex-go-room">লাইভ রুম</button>
      </div>
    `;
    const sync = () => {
      if (tEl) tEl.value = pop.querySelector('#pqb-ex-title').value;
      if (mEl) mEl.value = pop.querySelector('#pqb-ex-mins').value;
      if (nEl) nEl.value = pop.querySelector('#pqb-ex-neg').value;
      if (sqEl) sqEl.checked = pop.querySelector('#pqb-ex-sq').checked;
      if (soEl) soEl.checked = pop.querySelector('#pqb-ex-so').checked;
    };
    pop.querySelector('[data-close]').addEventListener('click', () => { sync(); closePopovers(); });
    pop.querySelector('#pqb-ex-go-self').addEventListener('click', () => { sync(); closePopovers(); getApi()?.launchFilteredExam?.(false); });
    pop.querySelector('#pqb-ex-go-room').addEventListener('click', () => { sync(); closePopovers(); getApi()?.launchFilteredExam?.(true); });
    placePopover(pop, anchor);
  }

  /* ---- Render Clean Question-First Cards (Paginated 20/page) ---- */
  function buildCardHtml(raw, idxGlobal, selIds) {
    const q = E ? E.normalizeQuestion(raw) : raw;
    const isSel = selIds.has(raw.id);
    const numStr = q.number ? bn(String(q.number).padStart(2, '0')) : bn(String(idxGlobal + 1).padStart(2, '0'));
    const examLbl = q.exams && q.exams[0] ? (q.exams[0].label || `${q.exams[0].institution} ${q.exams[0].year}`.trim()) : (q.reference || '');
    const t0 = q.topics && q.topics[0];
    const topicShort = t0 ? [t0.subject, t0.chapter, t0.subtopic].filter(Boolean).slice(0, 3).join(' › ') : '';
    const qMedia = q.questionMedia || { svg: null, imageUrl: null };
    const eMedia = q.explanationMedia || { svg: null, imageUrl: null };
    const hasQMedia = Boolean(qMedia.svg || qMedia.imageUrl);
    const hasEMedia = Boolean(eMedia.svg || eMedia.imageUrl);
    const tapped = ui.revealedOpts.has(raw.id) ? ui.revealedOpts.get(raw.id) : null;
    const showAns = ui.showAnswers || tapped !== null;
    const footOpen = ui.openFooters.has(raw.id) || ui.showExplanations;
    const hasStudy = Boolean(hasEMedia || (q.explanation && (q.explanation.mainFormula || q.explanation.warning || q.explanation.fullText)) || (q.alternatives && q.alternatives.length) || (q.twists && q.twists.length) || (q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) || q.note);

    return `
      <article class="pqb-card ${isSel ? 'is-selected' : ''} ${q.status === 'needsReview' ? 'is-review' : ''}" data-pqb-card="${esc(raw.id)}">
        <div class="pqb-card-hdr">
          <div class="pqb-meta-line">
            <input type="checkbox" class="qbank-select-chk" data-qbank-sel="${esc(raw.id)}" ${isSel ? 'checked' : ''} style="accent-color:#10b981;margin:0;cursor:pointer;" aria-label="প্রশ্ন নির্বাচন" />
            <span class="pqb-num">#${numStr}</span>
            ${examLbl ? `<span class="pqb-pill pqb-pill-exam" title="${esc(examLbl)}">${esc(examLbl)}</span>` : ''}
            ${q.timeSec ? `<span class="pqb-pill pqb-pill-time">${bn(q.timeSec)}s</span>` : ''}
            ${topicShort ? `<span class="pqb-pill pqb-pill-topic" title="${esc(t0.canonicalPath || topicShort)}">${esc(topicShort)}</span>` : ''}
            ${(q.questionTypes || []).slice(0, 2).map((tp) => `<span class="pqb-pill pqb-pill-type">${esc(tp)}</span>`).join('')}
            ${hasQMedia ? `<span class="pqb-pill pqb-pill-svg">প্রশ্নচিত্র</span>` : ''}
            ${hasEMedia ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা</span>` : ''}
            ${q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">⚠ রিভিউ</span>` : (q.status === 'draft' ? `<span class="pqb-pill">ড্রাফট</span>` : '')}
          </div>
          <div class="pqb-card-acts">
            <button type="button" class="pqb-ico-btn" data-pqb-edit="${esc(raw.id)}" title="এডিট">✎</button>
            <button type="button" class="pqb-ico-btn" data-pqb-draft="${esc(raw.id)}" title="হোম ড্রাফটে পাঠাও">＋</button>
            <button type="button" class="pqb-ico-btn pqb-ico-del" data-pqb-del="${esc(raw.id)}" title="মুছো">×</button>
          </div>
        </div>

        <div class="pqb-stem">${richMath(q.stem)}</div>

        ${hasQMedia && E ? E.renderQuestionMediaHtml(qMedia, { alt: 'প্রশ্ন চিত্র', zoomAttr: `data-pqb-zoom-media="q:${esc(raw.id)}"` }) : ''}

        ${q.type === 'written' ? `
          <div class="pqb-study-box">
            <div class="pqb-study-lbl">রিটেন উত্তর</div>
            <div>${showAns ? richMath(q.writtenAnswer || '—') : '<em style="color:#64748b;">উত্তর দেখতে উপরের "উত্তর চালু" বাটনে ক্লিক করো।</em>'}</div>
          </div>
        ` : `
          <div class="pqb-opts-grid">
            ${(q.options || []).map((opt, oi) => {
              const isCorr = oi === q.correctIndex;
              const isWrongPick = tapped === oi && !isCorr;
              const cls = showAns ? (isCorr ? 'is-correct' : (isWrongPick ? 'is-wrong-pick' : '')) : '';
              return `
                <button type="button" class="pqb-opt ${cls}" data-pqb-opt-q="${esc(raw.id)}" data-pqb-opt-i="${oi}">
                  <div class="pqb-opt-head">
                    <span class="pqb-opt-key">${esc(opt.label || OPT_LBL[oi] || String(oi + 1))}</span>
                    <span class="pqb-opt-txt">${richMath(opt.text)}</span>
                  </div>
                  ${showAns && opt.rationale ? `<div class="pqb-opt-rat">${richMath(opt.rationale)}</div>` : ''}
                </button>`;
            }).join('')}
          </div>
        `}

        ${hasStudy ? `
          <div class="pqb-card-foot">
            <div class="pqb-foot-bar">
              <button type="button" class="pqb-btn" style="height:26px;font-size:10.5px;" data-pqb-foot-toggle="${esc(raw.id)}">
                ${footOpen ? '▾ ব্যাখ্যা লুকাও' : '▸ ব্যাখ্যা, শর্টকাট ও টুইস্ট'}
              </button>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${q.alternatives && q.alternatives.length ? `<span class="pqb-pill">${bn(q.alternatives.length)} বিকল্প</span>` : ''}
                ${q.twists && q.twists.length ? `<span class="pqb-pill">${bn(q.twists.length)} টুইস্ট</span>` : ''}
                ${q.formulas && q.formulas.length ? `<button type="button" class="pqb-pill pqb-pill-topic" style="cursor:pointer;" data-pqb-goto-formula="${esc(q.formulas[0])}">∑ সূত্র ভান্ডার</button>` : ''}
              </div>
            </div>
            ${footOpen ? `
              <div class="pqb-study-box">
                ${q.explanation && q.explanation.mainFormula ? `<div><div class="pqb-study-lbl">মূল সূত্র ও ব্যাখ্যা</div>${richMath(q.explanation.mainFormula)}</div>` : (q.explanation && q.explanation.fullText ? `<div><div class="pqb-study-lbl">ব্যাখ্যা</div>${richMath(q.explanation.fullText)}</div>` : '')}
                ${q.explanation && q.explanation.warning ? `<div class="pqb-warn-box"><strong>⚠ সতর্কতা:</strong> ${richMath(q.explanation.warning)}</div>` : ''}
                ${hasEMedia && E ? `<div><div class="pqb-study-lbl">ভিজ্যুয়াল ব্যাখ্যা (SVG)</div>${E.renderQuestionMediaHtml(eMedia, { alt: 'ব্যাখ্যার চিত্র', zoomAttr: `data-pqb-zoom-media="e:${esc(raw.id)}"` })}</div>` : ''}
                ${q.alternatives && q.alternatives.length ? `<div><div class="pqb-study-lbl">বিকল্প শর্টকাট</div>${q.alternatives.map((a) => `<div>• ${richMath(a)}</div>`).join('')}</div>` : ''}
                ${q.twists && q.twists.length ? `<div><div class="pqb-study-lbl">ঘোরানো / ভ্যারিয়েশন</div>${q.twists.map((t) => `<div>• ${richMath(t)}</div>`).join('')}</div>` : ''}
                ${(q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) ? `
                  <div style="display:flex;flex-wrap:wrap;gap:4px;padding-top:2px;">
                    ${(q.concepts || []).map((c) => `<span class="pqb-pill">${esc(c)}</span>`).join('')}
                    ${(q.formulas || []).map((f) => `<span class="pqb-pill pqb-pill-topic">∑ ${esc(f)}</span>`).join('')}
                  </div>` : ''}
                ${q.note ? `<div style="font-size:10.5px;color:#fbbf24;">নোট: ${esc(q.note)}</div>` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </article>`;
  }

  function renderCardsAndPager(filtered) {
    const listEl = document.getElementById('qbank-questions-list');
    const pagerEl = document.getElementById('palla-qb-pagination');
    if (!listEl) return;
    listEl.className = `pqb-cards-grid ${ui.cols === 2 ? 'pqb-cols-2' : ''}`;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (ui.page > totalPages) ui.page = totalPages;
    if (!filtered.length) {
      listEl.innerHTML = `
        <div style="grid-column:1/-1;border-radius:14px;border:1px dashed #253349;padding:34px 18px;text-align:center;color:#94a3b8;font-size:13px;">
          <div style="font-weight:800;margin-bottom:6px;">এই ফিল্টারে কোনো প্রশ্ন পাওয়া যায়নি</div>
          <div style="font-size:11.5px;margin-bottom:12px;">উপরের <strong>+ প্রশ্ন যোগ করো</strong> বাটনে ক্লিক করে পেস্ট, AI জেনারেট বা JSON ইমপোর্ট করুন।</div>
          ${hasActiveFilters() ? `<button type="button" class="pqb-btn pqb-btn-sky" id="pqb-empty-reset">ফিল্টার রিসেট করো</button>` : `<button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-empty-add">+ প্রশ্ন যোগ করো</button>`}
        </div>`;
      if (pagerEl) pagerEl.innerHTML = '';
      document.getElementById('pqb-empty-reset')?.addEventListener('click', resetFilters);
      document.getElementById('pqb-empty-add')?.addEventListener('click', () => openDrawer('paste'));
      return;
    }

    const start = (ui.page - 1) * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);
    const selIds = getSelectedIds();
    listEl.innerHTML = slice.map((q, i) => buildCardHtml(q, start + i, selIds)).join('');

    // Wire card events
    listEl.querySelectorAll('[data-pqb-opt-q]').forEach((b) => {
      b.addEventListener('click', () => {
        const qid = b.dataset.pqbOptQ;
        const oi = Number(b.dataset.pqbOptI);
        ui.revealedOpts.set(qid, oi);
        refreshView();
      });
    });
    listEl.querySelectorAll('[data-pqb-foot-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const qid = b.dataset.pqbFootToggle;
        if (ui.openFooters.has(qid)) ui.openFooters.delete(qid);
        else ui.openFooters.add(qid);
        refreshView();
      });
    });
    listEl.querySelectorAll('[data-pqb-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const rec = ui.allItems.find((x) => x.id === b.dataset.pqbEdit);
        if (rec) openDrawer('manual', rec);
      });
    });
    listEl.querySelectorAll('[data-pqb-draft]').forEach((b) => {
      b.addEventListener('click', () => {
        if (getApi()?.toDraftById?.(b.dataset.pqbDraft)) toast('প্রশ্নটি হোম ড্রাফটে যোগ হয়েছে!', 'success');
      });
    });
    listEl.querySelectorAll('[data-pqb-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.pqbDel;
        getApi()?.deleteById?.(id);
        toast('প্রশ্ন মুছে ফেলা হয়েছে।', 'info');
      });
    });
    listEl.querySelectorAll('[data-pqb-zoom-media]').forEach((el) => {
      el.addEventListener('click', () => {
        const spec = String(el.dataset.pqbZoomMedia || '');
        const isExp = spec.startsWith('e:');
        const id = spec.slice(2);
        const rec = ui.allItems.find((x) => x.id === id);
        const m = rec ? (isExp ? rec.explanationMedia : rec.questionMedia) : null;
        if (m && m.svg) openLightboxSvg(m.svg);
        else if (m && m.imageUrl) openLightboxImg(m.imageUrl);
        else if (el.querySelector('svg')) openLightboxSvg(el.innerHTML);
      });
    });
    listEl.querySelectorAll('[data-pqb-goto-formula]').forEach((el) => {
      el.addEventListener('click', () => {
        if (getApi()?.openFormulaView) getApi().openFormulaView();
      });
    });

    // Pagination controls
    if (pagerEl) {
      if (totalPages <= 1) {
        pagerEl.innerHTML = `<span>মোট ${bn(filtered.length)}টি প্রশ্ন প্রদর্শিত</span>`;
      } else {
        pagerEl.innerHTML = `
          <button type="button" class="pqb-btn" id="pqb-pg-prev" ${ui.page <= 1 ? 'disabled style="opacity:0.45;"' : ''}>‹ পূর্ববর্তী</button>
          <span style="padding:0 8px;font-weight:700;">পেজ ${bn(ui.page)} / ${bn(totalPages)} (${bn(filtered.length)}টি)</span>
          <button type="button" class="pqb-btn" id="pqb-pg-next" ${ui.page >= totalPages ? 'disabled style="opacity:0.45;"' : ''}>পরবর্তী ›</button>
        `;
        document.getElementById('pqb-pg-prev')?.addEventListener('click', () => { if (ui.page > 1) { ui.page--; refreshView(); document.getElementById('view-qbank')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
        document.getElementById('pqb-pg-next')?.addEventListener('click', () => { if (ui.page < totalPages) { ui.page++; refreshView(); document.getElementById('view-qbank')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
      }
    }
  }

  function refreshView(opts) {
    const api = getApi();
    ui.allItems = api && api.getAll ? api.getAll() : [];
    const facets = computeFacets(ui.allItems);
    ui.filtered = applyFilters(ui.allItems);
    renderStickyBar(facets, ui.filtered);
    renderCardsAndPager(ui.filtered);
    if (opts && opts.keepFocusSearch) {
      const sEl = document.getElementById('pqb-ui-search');
      if (sEl) {
        sEl.focus();
        if (typeof opts.caret === 'number') try { sEl.setSelectionRange(opts.caret, opts.caret); } catch (e) {}
      }
    }
  }

  /* ---- Lightbox Modal for Diagrams ---- */
  function openLightboxSvg(svgMarkup) {
    const clean = E ? E.sanitizeSvg(svgMarkup) : svgMarkup;
    if (!clean) return;
    const bd = document.createElement('div');
    bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `
      <div class="pqb-modal" style="max-width:760px;">
        <div class="pqb-dhdr">
          <strong style="font-size:13px;">চিত্র / SVG প্রিভিউ</strong>
          <button type="button" class="pqb-ico-btn" data-close="1">×</button>
        </div>
        <div class="pqb-dbody" style="background:#080d18;align-items:center;justify-content:center;min-height:220px;">
          <div style="width:100%;max-width:680px;">${clean.replace(/max-height:\s*\d+px;?/gi, '')}</div>
        </div>
      </div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }
  function openLightboxImg(src) {
    const bd = document.createElement('div');
    bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `
      <div class="pqb-modal" style="max-width:760px;">
        <div class="pqb-dhdr"><strong style="font-size:13px;">চিত্র প্রিভিউ</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
        <div class="pqb-dbody" style="background:#080d18;align-items:center;"><img src="${esc(src)}" style="max-width:100%;max-height:70vh;border-radius:10px;" /></div>
      </div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  /* ---- Gemini API Key Modal ---- */
  function openKeyModal() {
    document.getElementById('pqb-key-modal-bd')?.remove();
    const cur = (typeof window.getSavedGeminiApiKey === 'function' ? window.getSavedGeminiApiKey() : (document.getElementById('qbank-gemini-key-input')?.value || '')) || '';
    const bd = document.createElement('div');
    bd.id = 'pqb-key-modal-bd';
    bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `
      <div class="pqb-modal pqb-modal-sm">
        <div class="pqb-dhdr">
          <strong style="font-size:13.5px;">Gemini API Key সেটিংস</strong>
          <button type="button" class="pqb-ico-btn" data-close="1">×</button>
        </div>
        <div class="pqb-dbody">
          <div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">আপনার API Key শুধুমাত্র আপনার ব্রাউজারের <code>localStorage</code>-এ সেভ থাকবে — কখনো কোনো সার্ভারে বা রিপোতে পাঠানো হয় না।</div>
          <input id="pqb-modal-key-inp" type="password" autocomplete="new-password" class="pqb-inp" style="width:100%;" placeholder="AIza..." value="${esc(cur)}" />
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <button type="button" class="pqb-btn pqb-btn-danger" id="pqb-modal-key-clear">কী মুছো</button>
            <button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-modal-key-save">সেভ করো</button>
          </div>
        </div>
      </div>`;
    const saveKey = (val) => {
      const legacyInp = document.getElementById('qbank-gemini-key-input');
      const legacyBtn = document.getElementById('qbank-save-gemini-key-btn');
      if (legacyInp) legacyInp.value = val;
      if (legacyBtn) legacyBtn.click();
      else if (typeof window.saveGeminiApiKey === 'function') window.saveGeminiApiKey(val);
      if (typeof window.syncQBankAiKeyUI === 'function') window.syncQBankAiKeyUI();
      bd.remove();
    };
    bd.querySelector('#pqb-modal-key-save').addEventListener('click', () => saveKey(bd.querySelector('#pqb-modal-key-inp').value.trim()));
    bd.querySelector('#pqb-modal-key-clear').addEventListener('click', () => saveKey(''));
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  /* ---- Batch Chunked Gemini AI Clean (6/chunk, 429 retry/backoff) ---- */
  async function runChunkedAiClean(rawQuestions, onProgress) {
    const apiKey = document.getElementById('qbank-gemini-key-input')?.value?.trim() || (typeof window.getSavedGeminiApiKey === 'function' ? window.getSavedGeminiApiKey() : '');
    if (!apiKey) {
      toast('প্রথমে Gemini API Key সেভ করুন!', 'error');
      openKeyModal();
      return null;
    }
    const CHUNK = 6;
    const chunks = [];
    for (let i = 0; i < rawQuestions.length; i += CHUNK) chunks.push(rawQuestions.slice(i, i + CHUNK));
    const results = [];
    for (let ci = 0; ci < chunks.length; ci++) {
      onProgress(ci, chunks.length);
      const bodyPrompt = [
        'নিচের প্রশ্নগুলো পরিষ্কার করে বৈধ JSON অ্যারে হিসেবে দাও।',
        'কঠোর নিয়ম: লাইনের ভেতরের গণিতে শুধু একক $...$ দাও (কখনো ইনলাইনে $$...$$ না); মূল প্রশ্ন ও সঠিক উত্তর হুবহু ঠিক রাখো; প্রতিটি অপশনের সংক্ষিপ্ত কারণ দাও।',
        'JSON Schema: [{"number":1,"question":"...","options":["...","...","...","..."],"optionExplanations":["...","...","...","..."],"correctIndex":0,"explanation":{"mainFormula":"...","warning":"..."},"concepts":["..."],"formulas":["..."],"alternatives":["..."],"twists":["..."],"reference":"...","timeSec":30}]',
        '',
        JSON.stringify(chunks[ci])
      ].join('\n');

      let attempt = 0;
      let okArr = null;
      while (attempt < 3 && !okArr) {
        attempt++;
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: bodyPrompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.15 }
          })
        });
        if (resp.status === 429 && attempt < 3) {
          await new Promise((r) => setTimeout(r, 1500 * attempt));
          continue;
        }
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        const parsed = JSON.parse(txt);
        okArr = Array.isArray(parsed) ? parsed : (parsed.questions || []);
      }
      if (okArr && okArr.length) results.push(...okArr);
      else results.push(...chunks[ci]);
    }
    onProgress(chunks.length, chunks.length);
    return results;
  }

  /* ---- 4-Tab Slide-Over Drawer (Paste+Guide | AI Generate | JSON | Manual/Edit) ---- */
  function parkLegacyGeneratePanel() {
    const gen = document.getElementById('qbank-panel-generate');
    const mount = document.getElementById('palla-qb-legacy-mount');
    if (gen && mount && gen.parentNode !== mount) mount.appendChild(gen);
  }

  function closeDrawer() {
    parkLegacyGeneratePanel();
    document.getElementById('pqb-drawer-bd')?.remove();
    ui.editId = null;
  }

  function openDrawer(tab, editRecord) {
    closePopovers();
    closeDrawer();
    ui.drawerTab = tab || 'paste';
    ui.editId = editRecord ? editRecord.id : null;
    if (editRecord) {
      const n = E ? E.normalizeQuestion(editRecord) : editRecord;
      ui.draftTopics = (n.topics || []).slice();
      ui.draftExams = (n.exams || []).slice();
      ui.draftTypes = new Set(n.questionTypes || []);
    }

    const bd = document.createElement('div');
    bd.id = 'pqb-drawer-bd';
    bd.className = 'pqb-backdrop';
    bd.innerHTML = `
      <div class="pqb-drawer" role="dialog" aria-modal="true" aria-label="প্রশ্ন যোগ বা এডিট">
        <div class="pqb-dhdr">
          <strong style="font-size:14.5px;">${editRecord ? 'প্রশ্ন এডিট করো' : 'প্রশ্ন যোগ করো'}</strong>
          <button type="button" class="pqb-ico-btn" data-close="1" aria-label="বন্ধ">×</button>
        </div>
        <div class="pqb-tabs">
          <button type="button" class="pqb-tab" data-tab="paste">📋 পেস্ট ও ফরম্যাট গাইড</button>
          <button type="button" class="pqb-tab" data-tab="generate">✨ AI প্রশ্ন তৈরি</button>
          <button type="button" class="pqb-tab" data-tab="json">{ } JSON ইমপোর্ট</button>
          <button type="button" class="pqb-tab" data-tab="manual">✎ ${editRecord ? 'এডিট ফর্ম' : 'ম্যানুয়াল'}</button>
        </div>
        <div class="pqb-dbody" id="pqb-drawer-body"></div>
      </div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) closeDrawer(); });
    bd.querySelectorAll('.pqb-tab').forEach((t) => {
      t.addEventListener('click', () => {
        parkLegacyGeneratePanel();
        ui.drawerTab = t.dataset.tab;
        renderDrawerContent(bd, editRecord);
      });
    });
    document.body.appendChild(bd);
    renderDrawerContent(bd, editRecord);
  }

  function renderDrawerContent(bd, editRecord) {
    bd.querySelectorAll('.pqb-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.tab === ui.drawerTab));
    const body = bd.querySelector('#pqb-drawer-body');
    body.innerHTML = '';

    if (ui.drawerTab === 'paste') {
      const rulesHtml = (E?.FORMAT_RULES_BN || []).map((r) => `<li>${esc(r).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</li>`).join('');
      const tax = getFormulaTaxonomy();
      const subjOpts = ['পদার্থবিজ্ঞান', 'রসায়ন', 'উচ্চতর গণিত'];
      body.innerHTML = `
        <!-- In-App Format Guide + Canonical Sample + AI Prompt -->
        <div class="pqb-box space-y-2.5" style="border-color:rgba(20,184,166,0.38);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <button type="button" id="pqb-d-toggle-guide" class="pqb-btn pqb-btn-sky">${ui.formatGuideOpen ? '▾' : '▸'} সঠিক ফরম্যাট গাইড ও AI প্রম্পট</button>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" id="pqb-d-insert-sample" class="pqb-btn pqb-btn-emerald">নমুনা বসাও</button>
              <button type="button" id="pqb-d-copy-sample" class="pqb-btn">নমুনা কপি</button>
              <button type="button" id="pqb-d-copy-prompt" class="pqb-btn pqb-btn-violet">✨ AI প্রম্পট কপি</button>
            </div>
          </div>
          <div id="pqb-d-guide-body" class="${ui.formatGuideOpen ? '' : 'hidden'} space-y-2">
            <ul class="pqb-rule-list">${rulesHtml}</ul>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button type="button" id="pqb-d-toggle-sample" class="pqb-btn" style="height:26px;font-size:10.5px;">${ui.sampleOpen ? '▾' : '▸'} নমুনা টেক্সট ও SVG প্রিভিউ</button>
              <span style="font-size:10.5px;color:#94a3b8;">ইনলাইন গণিতে <code>$...$</code> ব্যবহার করলে লেখা আর ভাঙবে না।</span>
            </div>
            <div id="pqb-d-sample-wrap" class="${ui.sampleOpen ? '' : 'hidden'} space-y-2">
              <pre class="pqb-sample-pre">${esc(E?.CANONICAL_SAMPLE_TEXT || '')}</pre>
              <div style="border-radius:10px;border:1px solid #1e293b;background:#090f1c;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;">
                <span style="font-size:10px;color:#94a3b8;font-weight:700;">স্যানিটাইজড SVG চিত্র প্রিভিউ</span>
                <div style="width:100%;max-width:340px;">${E ? E.sanitizeSvg(E.SAMPLE_SVG) : ''}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Optional Default Tags -->
        <div class="pqb-box space-y-2">
          <div style="font-size:11px;font-weight:800;color:#7dd3fc;">ডিফল্ট ট্যাগ (প্রশ্নে না থাকলে যোগ হবে)</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
            <select id="pqb-d-subj" class="pqb-sel" style="max-width:none;">
              <option value="">বিষয় (ঐচ্ছিক)</option>
              ${subjOpts.map((s) => `<option value="${s}">${s}</option>`).join('')}
            </select>
            <select id="pqb-d-paper" class="pqb-sel" style="max-width:none;">
              <option value="১ম পত্র">১ম পত্র</option>
              <option value="২য় পত্র">২য় পত্র</option>
            </select>
            <input id="pqb-d-chapter" class="pqb-inp" placeholder="অধ্যায় (ঐচ্ছিক)" list="pqb-ch-dl" />
            <datalist id="pqb-ch-dl">${Array.from(new Set(tax.map((t) => t.chapter))).map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <select id="pqb-d-inst" class="pqb-sel" style="max-width:120px;">
              <option value="">পরীক্ষা (ঐচ্ছিক)</option>
              ${UNI_PRESETS.map((u) => `<option value="${u}">${u}</option>`).join('')}
            </select>
            <input id="pqb-d-year" class="pqb-inp" style="width:86px;" placeholder="সাল ২৪-২৫" />
            <input id="pqb-d-time" type="number" min="5" max="600" class="pqb-inp" style="width:88px;" placeholder="সেকেন্ড" />
          </div>
        </div>

        <!-- Paste Textarea -->
        <div class="pqb-box space-y-2">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:12px;">প্রশ্ন পেস্ট করো (এক বা ১০০+ প্রশ্ন একসাথে!)</strong>
            <span id="pqb-d-paste-count" style="font-size:10.5px;color:#5eead4;font-weight:700;"></span>
          </div>
          <textarea id="pqb-d-paste-ta" rows="10" class="pqb-ta" placeholder="১. [পরীক্ষা: বুয়েট প্রিলি ২৪-২৫ | সময়: 30s | ধরন: কনসেপ্টচুয়াল]&#10;টপিক:&#10;  - পদার্থবিজ্ঞান > ১ম পত্র > গতিবিদ্যা > বেগ ও ত্বরণ&#10;সূত্র: a = dv/dt&#10;&#10;প্রশ্ন: ...&#10;ক) ...&#10;খ) ...&#10;গ) ...&#10;ঘ) ...&#10;উত্তর: গ&#10;ব্যাখ্যা: ..."></textarea>
          <div id="pqb-d-ai-prog-wrap" class="hidden space-y-1">
            <div style="font-size:11px;color:#c4b5fd;" id="pqb-d-ai-prog-txt">AI ব্যাচ প্রসেস হচ্ছে...</div>
            <div class="pqb-progress"><div id="pqb-d-ai-prog-bar" style="width:0%"></div></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" id="pqb-d-preview-btn" class="pqb-btn pqb-btn-exam" style="flex:1 1 160px;height:36px;justify-content:center;">👁 প্রিভিউ ও যাচাই করো</button>
            <button type="button" id="pqb-d-quick-save-btn" class="pqb-btn pqb-btn-emerald" style="height:36px;">দ্রুত সেভ</button>
            <button type="button" id="pqb-d-ai-clean-btn" class="pqb-btn pqb-btn-violet" style="height:36px;">✨ AI ক্লিন (ব্যাচ)</button>
          </div>
        </div>
      `;

      const ta = body.querySelector('#pqb-d-paste-ta');
      const getDefaults = () => {
        const s = body.querySelector('#pqb-d-subj').value;
        const p = body.querySelector('#pqb-d-paper').value;
        const ch = body.querySelector('#pqb-d-chapter').value.trim();
        const inst = body.querySelector('#pqb-d-inst').value;
        const yr = body.querySelector('#pqb-d-year').value.trim();
        const t = Number(body.querySelector('#pqb-d-time').value || 0);
        const def = {};
        if (s || ch) def.topics = [{ subject: s, paper: p, chapter: ch, subtopic: '', canonicalPath: [s, p, ch].filter(Boolean).join(' > ') }];
        if (inst) def.exams = [{ institution: inst, year: yr, label: `${inst} ${yr}`.trim() }];
        if (t >= 5) def.timeSec = t;
        return def;
      };

      body.querySelector('#pqb-d-toggle-guide').addEventListener('click', (e) => {
        ui.formatGuideOpen = !ui.formatGuideOpen;
        body.querySelector('#pqb-d-guide-body').classList.toggle('hidden', !ui.formatGuideOpen);
        e.currentTarget.textContent = `${ui.formatGuideOpen ? '▾' : '▸'} সঠিক ফরম্যাট গাইড ও AI প্রম্পট`;
      });
      body.querySelector('#pqb-d-toggle-sample').addEventListener('click', (e) => {
        ui.sampleOpen = !ui.sampleOpen;
        body.querySelector('#pqb-d-sample-wrap').classList.toggle('hidden', !ui.sampleOpen);
        e.currentTarget.textContent = `${ui.sampleOpen ? '▾' : '▸'} নমুনা টেক্সট ও SVG প্রিভিউ`;
      });
      body.querySelector('#pqb-d-insert-sample').addEventListener('click', () => {
        ta.value = E ? E.CANONICAL_SAMPLE_TEXT : '';
        ta.dispatchEvent(new Event('input'));
        toast('নমুনা প্রশ্ন বসানো হয়েছে — এখন "প্রিভিউ ও যাচাই করো" চাপো!', 'success');
      });
      body.querySelector('#pqb-d-copy-sample').addEventListener('click', () => copyText(E?.CANONICAL_SAMPLE_TEXT || '', 'নমুনা ফরম্যাট কপি হয়েছে!'));
      body.querySelector('#pqb-d-copy-prompt').addEventListener('click', () => copyText(E ? E.buildAiPrompt(tax) : '', 'AI প্রম্পট কপি হয়েছে — যেকোনো AI চ্যাটে পেস্ট করো!'));

      ta.addEventListener('input', () => {
        const cntEl = body.querySelector('#pqb-d-paste-count');
        if (!cntEl) return;
        const hits = (ta.value.match(/^[ \t]*[০-৯0-9]+\.\s*\[/gm) || []).length;
        cntEl.textContent = hits ? `~${bn(hits)}টি প্রশ্ন শনাক্ত` : '';
      });

      body.querySelector('#pqb-d-preview-btn').addEventListener('click', () => {
        const raw = ta.value.trim();
        if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); return; }
        const parsed = E ? E.parseQuestionsOffline(raw, getDefaults()) : [];
        if (!parsed.length) { toast('সঠিক ফরম্যাটে প্রশ্ন শনাক্ত হয়নি। ফরম্যাট গাইড দেখে আবার চেষ্টা করো।', 'error'); return; }
        openStagingModal(parsed, { sourceLabel: 'পেস্ট ও পার্স', onSaved: () => { ta.value = ''; closeDrawer(); } });
      });
      body.querySelector('#pqb-d-quick-save-btn').addEventListener('click', () => {
        const raw = ta.value.trim();
        if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); return; }
        const parsed = E ? E.parseQuestionsOffline(raw, getDefaults()) : [];
        if (!parsed.length) { toast('কোনো বৈধ প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
        const res = getApi()?.addItems?.(parsed, getDefaults(), { overwrite: false }) || { added: 0, skipped: 0 };
        toast(`${bn(res.added)}টি প্রশ্ন সেভ হয়েছে${res.skipped ? ` (${bn(res.skipped)}টি ডুপ্লিকেট বাদ)` : ''}!`, res.added > 0 ? 'success' : 'info');
        if (res.added > 0) closeDrawer();
      });
      body.querySelector('#pqb-d-ai-clean-btn').addEventListener('click', async () => {
        const raw = ta.value.trim();
        if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); return; }
        const parsed = E ? E.parseQuestionsOffline(raw, getDefaults()) : [];
        if (!parsed.length) { toast('AI ক্লিনের আগে কমপক্ষে ১টি প্রশ্ন পেস্ট করো।', 'error'); return; }
        const progWrap = body.querySelector('#pqb-d-ai-prog-wrap');
        const progTxt = body.querySelector('#pqb-d-ai-prog-txt');
        const progBar = body.querySelector('#pqb-d-ai-prog-bar');
        progWrap.classList.remove('hidden');
        try {
          const cleaned = await runChunkedAiClean(parsed, (done, total) => {
            progTxt.textContent = `AI ব্যাচ ক্লিন: ${bn(done)} / ${bn(total)}`;
            progBar.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
          });
          if (cleaned && cleaned.length) {
            openStagingModal(cleaned.map((x) => E.normalizeQuestion(x, getDefaults())), { sourceLabel: 'AI ব্যাচ ক্লিন', onSaved: () => { ta.value = ''; closeDrawer(); } });
          }
        } catch (err) {
          toast(`AI ত্রুটি: ${err?.message || 'সংযোগ সমস্যা'}`, 'error');
        } finally {
          progWrap.classList.add('hidden');
        }
      });
    }

    else if (ui.drawerTab === 'generate') {
      const box = document.createElement('div');
      box.className = 'pqb-box';
      const gen = document.getElementById('qbank-panel-generate');
      if (gen) {
        gen.classList.remove('hidden');
        box.appendChild(gen);
      } else {
        box.innerHTML = '<div style="font-size:12px;color:#94a3b8;">AI জেনারেটর পাওয়া যায়নি।</div>';
      }
      body.appendChild(box);
    }

    else if (ui.drawerTab === 'json') {
      body.innerHTML = `
        <div class="pqb-box space-y-2.5">
          <div style="font-size:12.5px;font-weight:800;">JSON ফাইল ইমপোর্ট বা পেস্ট করো</div>
          <div style="font-size:11px;color:#94a3b8;line-height:1.5;">যেকোনো string বা object অপশন/ব্যাখ্যা ফরম্যাট অটোমেটিক ক্যানোনিকাল স্কিমায় রূপান্তরিত হবে — কখনো <code>[object Object]</code> আসবে না।</div>
          <label for="qbank-import-json-input" class="pqb-btn pqb-btn-sky" style="height:36px;justify-content:center;cursor:pointer;">📥 JSON ফাইল নির্বাচন করো</label>
          <textarea id="pqb-d-json-ta" rows="8" class="pqb-ta" placeholder='[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"reference":"BUET 24-25"}]'></textarea>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="pqb-d-json-preview" class="pqb-btn pqb-btn-exam" style="flex:1;height:36px;justify-content:center;">👁 প্রিভিউ ও যাচাই করো</button>
            <button type="button" id="pqb-d-json-export" class="pqb-btn pqb-btn-sky" style="height:36px;">📤 বর্তমান ব্যাংক এক্সপোর্ট</button>
          </div>
        </div>`;
      body.querySelector('#pqb-d-json-preview').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(body.querySelector('#pqb-d-json-ta').value.trim());
          const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.questions) ? parsed.questions : []);
          if (!arr.length) { toast('বৈধ প্রশ্ন অ্যারে পাওয়া যায়নি।', 'error'); return; }
          openStagingModal(arr.map((x) => E.normalizeQuestion(x)), { sourceLabel: 'JSON পেস্ট', onSaved: closeDrawer });
        } catch (err) {
          toast('অবৈধ JSON সিনট্যাক্স!', 'error');
        }
      });
      body.querySelector('#pqb-d-json-export').addEventListener('click', () => {
        document.getElementById('qbank-export-json-btn')?.click();
      });
    }

    else if (ui.drawerTab === 'manual') {
      const q = editRecord ? E.normalizeQuestion(editRecord) : null;
      const t0 = q && q.topics && q.topics[0] ? q.topics[0] : { subject: '', paper: '১ম পত্র', chapter: '', subtopic: '' };
      const e0 = q && q.exams && q.exams[0] ? q.exams[0] : { institution: 'BUET', year: '২৪-২৫', label: '' };
      body.innerHTML = `
        <div class="pqb-box space-y-2.5">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">
            <input id="pqb-m-inst" class="pqb-inp" placeholder="পরীক্ষা (BUET)" value="${esc(e0.institution)}" />
            <input id="pqb-m-year" class="pqb-inp" placeholder="সাল (২৪-২৫)" value="${esc(e0.year)}" />
            <input id="pqb-m-time" type="number" min="5" max="600" class="pqb-inp" placeholder="সময় (s)" value="${esc(q ? q.timeSec : 30)}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <input id="pqb-m-subj" class="pqb-inp" placeholder="বিষয়" value="${esc(t0.subject)}" />
            <input id="pqb-m-paper" class="pqb-inp" placeholder="পত্র (১ম পত্র)" value="${esc(t0.paper)}" />
            <input id="pqb-m-ch" class="pqb-inp" placeholder="অধ্যায়" value="${esc(t0.chapter)}" />
            <input id="pqb-m-sub" class="pqb-inp" placeholder="সাব-টপিক" value="${esc(t0.subtopic)}" />
          </div>
          <div>
            <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">প্রশ্ন (ইনলাইনে <code>$...$</code> ব্যবহার করো)</div>
            <textarea id="pqb-m-stem" rows="3" class="pqb-ta" placeholder="প্রশ্ন লেখো...">${esc(q ? q.stem : '')}</textarea>
          </div>
          <div class="space-y-1.5">
            ${[0, 1, 2, 3].map((i) => `
              <div style="display:grid;grid-template-columns:28px 1fr 1fr;gap:6px;align-items:center;">
                <label style="display:flex;align-items:center;gap:3px;font-size:11.5px;font-weight:800;cursor:pointer;">
                  <input type="radio" name="pqb-m-ans" value="${i}" ${(!q && i === 0) || (q && q.correctIndex === i) ? 'checked' : ''} style="accent-color:#10b981;" />${OPT_LBL[i]}
                </label>
                <input id="pqb-m-opt-${i}" class="pqb-inp" placeholder="অপশন ${OPT_LBL[i]}" value="${esc(q && q.options[i] ? q.options[i].text : '')}" />
                <input id="pqb-m-rat-${i}" class="pqb-inp" placeholder="কারণ (ঐচ্ছিক)" value="${esc(q && q.options[i] ? q.options[i].rationale : '')}" />
              </div>`).join('')}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">মূল সূত্র / ব্যাখ্যা</div>
              <textarea id="pqb-m-mf" rows="2" class="pqb-ta">${esc(q && q.explanation ? q.explanation.mainFormula : '')}</textarea>
            </div>
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">সতর্কতা</div>
              <textarea id="pqb-m-warn" rows="2" class="pqb-ta">${esc(q && q.explanation ? q.explanation.warning : '')}</textarea>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">বিকল্প শর্টকাট (প্রতি লাইনে ১টি)</div>
              <textarea id="pqb-m-alt" rows="2" class="pqb-ta">${esc(q ? (q.alternatives || []).join('\n') : '')}</textarea>
            </div>
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">ঘোরানো / টুইস্ট (প্রতি লাইনে ১টি)</div>
              <textarea id="pqb-m-twist" rows="2" class="pqb-ta">${esc(q ? (q.twists || []).join('\n') : '')}</textarea>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">প্রশ্নচিত্র SVG (উত্তরের আগে দেখাবে)</div>
              <textarea id="pqb-m-qsvg" rows="2" class="pqb-ta" placeholder="<svg viewBox='0 0 360 120'>...</svg>">${esc(q && q.questionMedia && q.questionMedia.svg ? q.questionMedia.svg : '')}</textarea>
              <div id="pqb-m-qsvg-prev" style="margin-top:4px;"></div>
            </div>
            <div>
              <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">ব্যাখ্যার চিত্র SVG (উত্তরের পরে দেখাবে)</div>
              <textarea id="pqb-m-svg" rows="2" class="pqb-ta" placeholder="<svg viewBox='0 0 360 120'>...</svg>">${esc(q && q.explanationMedia && q.explanationMedia.svg ? q.explanationMedia.svg : '')}</textarea>
              <div id="pqb-m-svg-prev" style="margin-top:4px;"></div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="pqb-m-status" class="pqb-sel">
              <option value="published" ${(!q || q.status === 'published') ? 'selected' : ''}>প্রকাশিত</option>
              <option value="draft" ${q && q.status === 'draft' ? 'selected' : ''}>ড্রাফট</option>
              <option value="needsReview" ${q && q.status === 'needsReview' ? 'selected' : ''}>রিভিউ দরকার</option>
            </select>
            <button type="button" id="pqb-m-save" class="pqb-btn pqb-btn-exam" style="height:36px;padding:0 18px;">${q ? 'আপডেট করো' : 'সেভ করো'}</button>
          </div>
        </div>`;

      const qSvgTa = body.querySelector('#pqb-m-qsvg');
      const qSvgPrev = body.querySelector('#pqb-m-qsvg-prev');
      const svgTa = body.querySelector('#pqb-m-svg');
      const svgPrev = body.querySelector('#pqb-m-svg-prev');
      const bindPrev = (ta, box) => {
        const up = () => {
          const s = E ? E.sanitizeSvg(ta.value) : '';
          box.innerHTML = s ? `<div class="pqb-svg-frame">${s}</div>` : '';
        };
        up();
        ta.addEventListener('input', up);
      };
      bindPrev(qSvgTa, qSvgPrev);
      bindPrev(svgTa, svgPrev);

      body.querySelector('#pqb-m-save').addEventListener('click', () => {
        const stem = body.querySelector('#pqb-m-stem').value.trim();
        if (!stem) { toast('প্রশ্ন লিখো!', 'error'); return; }
        const ansRadio = body.querySelector('input[name="pqb-m-ans"]:checked');
        const ansIdx = ansRadio ? Number(ansRadio.value) : 0;
        const options = [0, 1, 2, 3].map((i) => ({
          key: ['A', 'B', 'C', 'D'][i],
          label: OPT_LBL[i],
          text: body.querySelector(`#pqb-m-opt-${i}`).value.trim(),
          rationale: body.querySelector(`#pqb-m-rat-${i}`).value.trim()
        })).filter((o) => o.text);
        if (options.length < 2) { toast('কমপক্ষে ২টি অপশন লিখো!', 'error'); return; }
        const inst = body.querySelector('#pqb-m-inst').value.trim();
        const yr = body.querySelector('#pqb-m-year').value.trim();
        const subj = body.querySelector('#pqb-m-subj').value.trim();
        const paper = body.querySelector('#pqb-m-paper').value.trim();
        const ch = body.querySelector('#pqb-m-ch').value.trim();
        const sub = body.querySelector('#pqb-m-sub').value.trim();
        const payload = {
          type: 'mcq',
          stem,
          options,
          correctIndex: Math.min(options.length - 1, Math.max(0, ansIdx)),
          explanation: {
            mainFormula: body.querySelector('#pqb-m-mf').value.trim(),
            warning: body.querySelector('#pqb-m-warn').value.trim(),
            fullText: [body.querySelector('#pqb-m-mf').value.trim(), body.querySelector('#pqb-m-warn').value.trim()].filter(Boolean).join('\n')
          },
          alternatives: body.querySelector('#pqb-m-alt').value.split('\n').map((s) => s.trim()).filter(Boolean),
          twists: body.querySelector('#pqb-m-twist').value.split('\n').map((s) => s.trim()).filter(Boolean),
          topics: (subj || ch || sub) ? [{ subject: subj, paper, chapter: ch, subtopic: sub, canonicalPath: [subj, paper, ch, sub].filter(Boolean).join(' > ') }] : [],
          exams: inst ? [{ institution: inst, year: yr, label: `${inst} ${yr}`.trim() }] : [],
          timeSec: Number(body.querySelector('#pqb-m-time').value || 30),
          questionMedia: { svg: E ? E.sanitizeSvg(qSvgTa.value) : null, imageUrl: null, alt: 'প্রশ্ন চিত্র' },
          explanationMedia: { svg: E ? E.sanitizeSvg(svgTa.value) : null, imageUrl: null, alt: 'ব্যাখ্যার চিত্র' },
          isQuestionDiagram: Boolean(qSvgTa.value.trim()),
          status: body.querySelector('#pqb-m-status').value
        };
        if (ui.editId && getApi()?.updateById) {
          getApi().updateById(ui.editId, payload);
          toast('প্রশ্ন আপডেট হয়েছে!', 'success');
        } else {
          getApi()?.addItem?.(payload);
          toast('নতুন প্রশ্ন সেভ হয়েছে!', 'success');
        }
        closeDrawer();
      });
    }
  }

  /* ---- Mandatory Pre-Save Staging Preview Modal ---- */
  function openStagingModal(items, opts) {
    document.getElementById('pqb-staging-bd')?.remove();
    const existingHashes = new Set((getApi()?.getAll?.() || []).map((q) => q.stemHash || (E ? E.computeStemHash(q.stem || q.question) : '')).filter(Boolean));
    ui.stagingItems = (items || []).map((raw) => {
      const n = E ? E.normalizeQuestion(raw) : raw;
      return { q: n, isDupe: Boolean(n.stemHash && existingHashes.has(n.stemHash)) };
    });
    ui.stagingSource = (opts && opts.sourceLabel) || 'ইমপোর্ট';
    ui.stagingFilter = 'all';
    ui.stagingOverwrite = false;

    const bd = document.createElement('div');
    bd.id = 'pqb-staging-bd';
    bd.className = 'pqb-backdrop is-center';
    document.body.appendChild(bd);

    const renderStaging = () => {
      const total = ui.stagingItems.length;
      const reviewCnt = ui.stagingItems.filter((x) => x.q.status === 'needsReview').length;
      const dupeCnt = ui.stagingItems.filter((x) => x.isDupe).length;
      const cleanCnt = total - reviewCnt;
      const visible = ui.stagingItems.filter((x) => {
        if (ui.stagingFilter === 'review') return x.q.status === 'needsReview';
        if (ui.stagingFilter === 'dupe') return x.isDupe;
        return true;
      });
      const willSave = ui.stagingItems.filter((x) => ui.stagingOverwrite || !x.isDupe).length;

      bd.innerHTML = `
        <div class="pqb-modal" role="dialog" aria-modal="true" aria-label="সেভ করার আগে প্রিভিউ">
          <div class="pqb-dhdr">
            <strong style="font-size:14px;">প্রিভিউ ও যাচাই — ${esc(ui.stagingSource)}</strong>
            <button type="button" class="pqb-ico-btn" data-close="1">×</button>
          </div>
          <div style="padding:10px 16px;border-bottom:1px solid #1e293b;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              <button type="button" class="pqb-btn ${ui.stagingFilter === 'all' ? 'is-on' : ''}" data-sf="all">মোট শনাক্ত: ${bn(total)}</button>
              <span class="pqb-pill pqb-pill-exam">সঠিক ও সম্পূর্ণ: ${bn(cleanCnt)}</span>
              <button type="button" class="pqb-btn ${reviewCnt ? 'pqb-btn-amber' : ''} ${ui.stagingFilter === 'review' ? 'is-on' : ''}" data-sf="review">রিভিউ দরকার: ${bn(reviewCnt)}</button>
              <button type="button" class="pqb-btn ${ui.stagingFilter === 'dupe' ? 'is-on' : ''}" data-sf="dupe">ডুপ্লিকেট: ${bn(dupeCnt)}</button>
            </div>
            <label style="font-size:11px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" id="pqb-st-overwrite" ${ui.stagingOverwrite ? 'checked' : ''} style="accent-color:#10b981;" />
              <span>ডুপ্লিকেট ওভাররাইট করো</span>
            </label>
          </div>
          <div class="pqb-dbody" style="gap:8px;">
            ${visible.slice(0, 40).map((it, i) => `
              <div class="pqb-card ${it.q.status === 'needsReview' ? 'is-review' : ''}" style="padding:10px;">
                <div class="pqb-meta-line">
                  <span class="pqb-num">#${it.q.number ? bn(it.q.number) : bn(i + 1)}</span>
                  ${it.q.exams?.[0] ? `<span class="pqb-pill pqb-pill-exam">${esc(it.q.exams[0].label || it.q.exams[0].institution)}</span>` : ''}
                  ${it.q.questionMedia?.svg ? `<span class="pqb-pill pqb-pill-svg">প্রশ্নচিত্র</span>` : ''}
                  ${it.q.explanationMedia?.svg ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা (উত্তরের পরে)</span>` : ''}
                  ${it.isDupe ? `<span class="pqb-pill">ডুপ্লিকেট</span>` : ''}
                  ${it.q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">⚠ ${it.q.bleedIssues?.length ? 'Bleed/লিক' : 'উত্তর যাচাই করো'}</span>` : `<span class="pqb-pill pqb-pill-exam">উত্তর: ${esc(OPT_LBL[it.q.correctIndex] || 'ক')}</span>`}
                </div>
                <div class="pqb-stem" style="font-size:12.5px;">${richMath(it.q.stem)}</div>
                ${it.q.explanationMedia?.svg && E ? `<div style="font-size:10px;color:#94a3b8;font-weight:700;">ব্যাখ্যার SVG (লুকানো থাকবে উত্তরের আগে):</div>${E.renderQuestionMediaHtml(it.q.explanationMedia, { alt: 'ব্যাখ্যার চিত্র', className: 'pqb-st-mini-svg' })}` : (it.q.questionMedia?.svg && E ? E.renderQuestionMediaHtml(it.q.questionMedia, { alt: 'প্রশ্ন চিত্র', className: 'pqb-st-mini-svg' }) : '')}
              </div>`).join('')}
            ${visible.length > 40 ? `<div style="text-align:center;font-size:11.5px;color:#94a3b8;padding:6px;">আরও ${bn(visible.length - 40)}টি প্রশ্ন সেভ হওয়ার জন্য প্রস্তুত...</div>` : ''}
          </div>
          <div class="pqb-dfoot">
            <button type="button" class="pqb-btn" data-close="1">বাতিল</button>
            <button type="button" id="pqb-st-commit" class="pqb-btn pqb-btn-exam" style="height:36px;padding:0 18px;" ${willSave === 0 ? 'disabled style="opacity:0.45;"' : ''}>✓ সব সেভ করো (${bn(willSave)})</button>
          </div>
        </div>`;

      bd.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => bd.remove()));
      bd.querySelectorAll('[data-sf]').forEach((el) => el.addEventListener('click', () => { ui.stagingFilter = el.dataset.sf; renderStaging(); }));
      bd.querySelector('#pqb-st-overwrite')?.addEventListener('change', (e) => { ui.stagingOverwrite = e.target.checked; renderStaging(); });
      bd.querySelector('#pqb-st-commit')?.addEventListener('click', () => {
        const res = getApi()?.addItems?.(ui.stagingItems.map((x) => x.q), {}, { overwrite: ui.stagingOverwrite }) || { added: 0, skipped: 0, updated: 0 };
        toast(`${bn(res.added)}টি নতুন সেভ${res.updated ? `, ${bn(res.updated)}টি আপডেট` : ''}${res.skipped ? `, ${bn(res.skipped)}টি ডুপ্লিকেট বাদ` : ''}!`, 'success');
        bd.remove();
        if (opts && typeof opts.onSaved === 'function') opts.onSaved();
      });
    };

    bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
    renderStaging();
  }

  /* ---- Header Button Wiring & Admin Cleanup / Dedupe ---- */
  function wireHeader() {
    document.getElementById('qbank-font-btn')?.addEventListener('click', (e) => openFontPopover(e.currentTarget));
    document.getElementById('qbank-key-modal-btn')?.addEventListener('click', openKeyModal);
    document.getElementById('qbank-open-add-drawer-btn')?.addEventListener('click', () => openDrawer('paste'));
    document.getElementById('qbank-topic-analyze-btn')?.addEventListener('click', () => runTopicAnalysis(false));

    const moreBtn = document.getElementById('palla-qb-more-btn');
    const moreMenu = document.getElementById('palla-qb-more-menu');
    if (moreBtn && moreMenu) {
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moreMenu.classList.toggle('hidden');
      });
      moreMenu.addEventListener('click', (e) => {
        if (e.target.closest('button, label')) setTimeout(() => moreMenu.classList.add('hidden'), 10);
      });
    }

    document.getElementById('qbank-diag-btn')?.addEventListener('click', openDiagnosticModal);

    document.getElementById('qbank-clean-legacy-btn')?.addEventListener('click', () => {
      const api = getApi();
      if (!api || !E) return;
      const all = api.getAll();
      const res = E.cleanupLegacyPollutedQuestions(all);
      api.replaceAll(res.questions);
      toast(`ক্লিন সম্পন্ন! ${bn(res.cleanedCount)}টি পুরোনো ভাঙা/দূষিত প্রশ্ন মেরামত হয়েছে।`, 'success');
    });

    document.getElementById('qbank-dedupe-btn')?.addEventListener('click', () => {
      const api = getApi();
      if (!api || !E) return;
      const all = api.getAll();
      const seen = new Set();
      const kept = [];
      let dupes = 0;
      all.forEach((raw) => {
        const h = raw.stemHash || E.computeStemHash(raw.stem || raw.question);
        if (h && seen.has(h)) { dupes++; return; }
        if (h) seen.add(h);
        kept.push(raw);
      });
      if (!dupes) { toast('কোনো ডুপ্লিকেট প্রশ্ন পাওয়া যায়নি!', 'info'); return; }
      api.replaceAll(kept);
      toast(`${bn(dupes)}টি ডুপ্লিকেট প্রশ্ন সরানো হয়েছে!`, 'success');
    });

    document.addEventListener('click', (e) => {
      const battleMedia = e.target.closest('.pqb-battle-q-media, .pqb-exp-media-box');
      if (battleMedia) {
        const svgEl = battleMedia.querySelector('svg');
        const imgEl = battleMedia.querySelector('img');
        if (svgEl) { openLightboxSvg(svgEl.outerHTML); return; }
        if (imgEl && imgEl.src) { openLightboxImg(imgEl.src); return; }
      }
      if (moreMenu && !moreMenu.classList.contains('hidden') && !e.target.closest('#palla-qb-more-wrap')) {
        moreMenu.classList.add('hidden');
      }
      if (!e.target.closest('.pqb-popover') && !e.target.closest('#pqb-more-filter-btn') && !e.target.closest('#pqb-exam-settings-btn') && !e.target.closest('#qbank-font-btn')) {
        closePopovers();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePopovers();
        if (moreMenu) moreMenu.classList.add('hidden');
      }
    });
  }

  /* ---- Compact Bangla Font Customizer Popover ---- */
  function openFontPopover(anchor) {
    const existing = document.getElementById('pqb-font-pop');
    closePopovers();
    if (existing) return;
    const pop = document.createElement('div');
    pop.id = 'pqb-font-pop';
    pop.className = 'pqb-popover space-y-2.5';
    pop.style.width = 'min(276px, calc(100vw - 24px))';
    const render = () => {
      pop.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:12.5px;">অ বাংলা ফন্ট ও সাইজ</strong>
          <button type="button" class="pqb-ico-btn" data-close="1">×</button>
        </div>
        <div>
          <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:4px;">বাংলা ফন্ট</div>
          <div style="display:grid;grid-template-columns:1fr;gap:4px;">
            <button type="button" class="pqb-btn ${fontPrefs.family === 'hind' ? 'is-on' : ''}" data-ff="hind" style="justify-content:flex-start;font-family:'Hind Siliguri',sans-serif;">Hind Siliguri (ডিফল্ট)</button>
            <button type="button" class="pqb-btn ${fontPrefs.family === 'tiro' ? 'is-on' : ''}" data-ff="tiro" style="justify-content:flex-start;font-family:'Tiro Bangla',serif;">Tiro Bangla (বইয়ের সেরিফ)</button>
            <button type="button" class="pqb-btn ${fontPrefs.family === 'noto' ? 'is-on' : ''}" data-ff="noto" style="justify-content:flex-start;font-family:'Noto Sans Bengali',sans-serif;">Noto Sans Bengali</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>প্রশ্ন (${fontPrefs.stemPx}px)</span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="pqb-btn" data-sz="stem:-1" style="height:26px;padding:0 9px;">A−</button>
            <button type="button" class="pqb-btn" data-sz="stem:+1" style="height:26px;padding:0 9px;">A+</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>অপশন (${fontPrefs.optPx}px)</span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="pqb-btn" data-sz="opt:-0.5" style="height:26px;padding:0 9px;">A−</button>
            <button type="button" class="pqb-btn" data-sz="opt:+0.5" style="height:26px;padding:0 9px;">A+</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>লাইন স্পেসিং</span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="pqb-btn ${fontPrefs.lh <= 1.6 ? 'is-on' : ''}" data-lh="1.55" style="height:26px;">স্বাভাবিক</button>
            <button type="button" class="pqb-btn ${fontPrefs.lh > 1.6 ? 'is-on' : ''}" data-lh="1.76" style="height:26px;">আরামদায়ক</button>
          </div>
        </div>
        <div style="font-size:10px;color:#94a3b8;line-height:1.4;">ইংরেজি, সংখ্যা ও সমীকরণ সবসময় <strong>KaTeX_Main</strong> LaTeX ফন্টেই পরিষ্কার থাকবে।</div>
      `;
      pop.querySelector('[data-close]')?.addEventListener('click', closePopovers);
      pop.querySelectorAll('[data-ff]').forEach((b) => b.addEventListener('click', () => { fontPrefs.family = b.dataset.ff; applyFontPrefs(); render(); }));
      pop.querySelectorAll('[data-lh]').forEach((b) => b.addEventListener('click', () => { fontPrefs.lh = Number(b.dataset.lh); applyFontPrefs(); render(); }));
      pop.querySelectorAll('[data-sz]').forEach((b) => b.addEventListener('click', () => {
        const [k, d] = b.dataset.sz.split(':');
        const delta = Number(d);
        if (k === 'stem') fontPrefs.stemPx = Math.min(22, Math.max(12.5, +(fontPrefs.stemPx + delta).toFixed(1)));
        if (k === 'opt') {
          fontPrefs.optPx = Math.min(18, Math.max(11.5, +(fontPrefs.optPx + delta).toFixed(1)));
          fontPrefs.ratPx = Math.min(16, Math.max(10.5, +(fontPrefs.optPx - 1.3).toFixed(1)));
        }
        applyFontPrefs(); render();
      }));
    };
    render();
    placePopover(pop, anchor);
  }

  /* ---- Offline Question Topic Analyzer Trigger ---- */
  function runTopicAnalysis(overwrite) {
    const api = getApi();
    const C = window.PallaTopicClassifier;
    if (!api || !C) { toast('টপিক ক্লাসিফায়ার লোড হয়নি।', 'error'); return; }
    const all = api.getAll();
    if (!all.length) { toast('প্রশ্ন ব্যাংকে কোনো প্রশ্ন নেই।', 'info'); return; }
    const res = C.classifyBatch(all, { overwrite: Boolean(overwrite) });
    api.replaceAll(res.questions);
    toast(`টপিক অ্যানালাইসিস সম্পন্ন! ${bn(res.classified)}টি নতুন টপিক শনাক্ত${res.untagged ? ` (${bn(res.untagged)}টি অনির্ধারিত)` : ''}।`, 'success');
  }

  /* ---- Dry-Run Diagnostic, JSON Backup & Safe Repair Modal ---- */
  function openDiagnosticModal() {
    document.getElementById('pqb-diag-bd')?.remove();
    const api = getApi();
    if (!api || !E) return;
    const all = api.getAll();
    const diag = E.diagnoseCorruptedQuestions(all);
    const hasPreBackup = Boolean(localStorage.getItem('qc3x_qbank_backup_pre_v50'));

    const bd = document.createElement('div');
    bd.id = 'pqb-diag-bd';
    bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `
      <div class="pqb-modal pqb-modal-sm" role="dialog" aria-modal="true" aria-label="প্রশ্ন ব্যাংক ডায়াগনস্টিক ও মেরামত">
        <div class="pqb-dhdr">
          <strong style="font-size:14px;">🩺 ডায়াগনস্টিক ও নিরাপদ মেরামত</strong>
          <button type="button" class="pqb-ico-btn" data-close="1">×</button>
        </div>
        <div class="pqb-dbody" style="gap:10px;">
          <div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">কোনো প্রশ্ন না মুছেই আগে পুরো ব্যাংকের সমস্যা গণনা করা হলো। মেরামত বা খালি করার আগে JSON ব্যাকআপ ডাউনলোড করে রাখুন।</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;font-size:12px;">
            <div class="pqb-box">মোট প্রশ্ন: <strong>${bn(diag.total)}</strong></div>
            <div class="pqb-box">ব্যাখ্যা/টপিক Bleed: <strong style="color:${diag.bleedCount ? '#fb7185' : '#34d399'};">${bn(diag.bleedCount)}</strong></div>
            <div class="pqb-box">কাঁচা হেডার লিক: <strong style="color:${diag.rawHeaderCount ? '#fbbf24' : '#34d399'};">${bn(diag.rawHeaderCount)}</strong></div>
            <div class="pqb-box">স্পয়লার SVG (আগে): <strong style="color:${diag.spoilerMediaCount ? '#fbbf24' : '#34d399'};">${bn(diag.spoilerMediaCount)}</strong></div>
            <div class="pqb-box">ভাঙা ছবি URL: <strong style="color:${diag.brokenUrlCount ? '#fb7185' : '#34d399'};">${bn(diag.brokenUrlCount)}</strong></div>
            <div class="pqb-box">[object Object]: <strong style="color:${diag.objLeakCount ? '#fb7185' : '#34d399'};">${bn(diag.objLeakCount)}</strong></div>
          </div>
          ${hasPreBackup ? `<div style="font-size:10.5px;color:#6ee7b7;">✓ স্বয়ংক্রিয় প্রি-মাইগ্রেশন ব্যাকআপ localStorage-এ সংরক্ষিত আছে।</div>` : ''}
          <div style="display:flex;flex-direction:column;gap:7px;">
            <button type="button" class="pqb-btn pqb-btn-sky" style="height:36px;justify-content:center;" id="pqb-diag-backup">📥 ১) JSON ব্যাকআপ ডাউনলোড করো</button>
            <button type="button" class="pqb-btn pqb-btn-violet" style="height:36px;justify-content:center;" id="pqb-diag-classify">🧠 সব প্রশ্নে টপিক অ্যানালাইসিস চালাও</button>
            <button type="button" class="pqb-btn pqb-btn-emerald" style="height:36px;justify-content:center;" id="pqb-diag-repair">✨ ২) নিরাপদ মেরামত করো (স্পয়লার SVG + Bleed ক্লিন)</button>
            <button type="button" class="pqb-btn pqb-btn-danger" style="height:36px;justify-content:center;" id="pqb-diag-purge">🗑 ৩) ব্যাকআপ রেখে খালি ও রি-ইমপোর্ট করো</button>
          </div>
        </div>
      </div>`;
    const downloadBackup = () => {
      document.getElementById('qbank-export-json-btn')?.click();
    };
    bd.querySelector('#pqb-diag-backup').addEventListener('click', downloadBackup);
    bd.querySelector('#pqb-diag-classify').addEventListener('click', () => { runTopicAnalysis(true); bd.remove(); });
    bd.querySelector('#pqb-diag-repair').addEventListener('click', () => {
      const res = E.cleanupLegacyPollutedQuestions(api.getAll());
      api.replaceAll(res.questions);
      toast(`মেরামত সম্পন্ন! ${bn(res.cleanedCount)}টি প্রশ্ন ক্লিন ও স্পয়লার-মুক্ত হয়েছে।`, 'success');
      bd.remove();
    });
    bd.querySelector('#pqb-diag-purge').addEventListener('click', () => {
      downloadBackup();
      api.replaceAll([]);
      bd.remove();
      toast('ব্যাকআপ ডাউনলোড শেষে ব্যাংক খালি করা হয়েছে — এখন পরিষ্কার ফাইল পেস্ট করো!', 'info');
      openDrawer('paste');
    });
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  /* ---- Public Controller ---- */
  window.PallaQBankUI = {
    render: (allItems) => {
      injectStyles();
      ui.allItems = Array.isArray(allItems) ? allItems : [];
      const facets = computeFacets(ui.allItems);
      ui.filtered = applyFilters(ui.allItems);
      renderStickyBar(facets, ui.filtered);
      renderCardsAndPager(ui.filtered);
    },
    getFiltered: () => ui.filtered,
    openDrawer,
    openStaging: openStagingModal,
    openKeyModal,
    openDiagnosticModal,
    resetFilters
  };

  function boot() {
    injectStyles();
    applyFontPrefs();
    mountOfflineStatusPill();
    wireHeader();
    if (window.PallaQBankAPI && typeof window.PallaQBankAPI.render === 'function') {
      window.PallaQBankAPI.render();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
