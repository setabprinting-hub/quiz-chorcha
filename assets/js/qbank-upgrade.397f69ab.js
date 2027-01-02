/* Palla Master Question Bank UI (v53) — Fast, Buttery-Smooth, Strict Subject Filters,
 * Real Self-Hosted Bengali Fonts (Hind Siliguri / Tiro Bangla / Noto Sans Bengali / Baloo Da 2),
 * Full Option Images/SVG Upload & Rendering, Anti-Spoiler Cards, Staging Preview & Diagnostics.
 */
(function () {
  'use strict';

  const E = window.PallaQBEngine;
  const C = window.PallaTopicClassifier;
  const bn = (n) => (E ? E.toBnDigits(n) : String(n));
  const esc = (s) => (E ? E.escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  // Memoized KaTeX Render Cache (instant 0ms tab/column/answer switching!)
  const mathCache = new Map();
  const MATH_CACHE_MAX = 2500;
  function richMath(s) {
    const key = String(s == null ? '' : s);
    if (!key) return '';
    let hit = mathCache.get(key);
    if (hit !== undefined) return hit;
    hit = (E && typeof E.renderRichMathText === 'function') ? E.renderRichMathText(key) : esc(key);
    if (mathCache.size >= MATH_CACHE_MAX) mathCache.delete(mathCache.keys().next().value);
    mathCache.set(key, hit);
    return hit;
  }
  const inlineMathCache = new Map();
  function richMathInline(s) {
    const key = String(s == null ? '' : s);
    if (!key) return '';
    let hit = inlineMathCache.get(key);
    if (hit !== undefined) return hit;
    hit = (E && typeof E.renderRichMathInline === 'function')
      ? E.renderRichMathInline(key)
      : richMath(key).replace(/<div class="pqb-math-block">([\s\S]*?)<\/div>/g, '<span class="pqb-math-inline">$1</span>');
    if (inlineMathCache.size >= MATH_CACHE_MAX) inlineMathCache.delete(inlineMathCache.keys().next().value);
    inlineMathCache.set(key, hit);
    return hit;
  }
  function stripStepPrefix(s) {
    return String(s == null ? '' : s).replace(/^\s*ধাপ\s*[০-৯0-9]+\s*[:：\-—.]?\s*/i, '').trim();
  }

  const OPT_LBL = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
  const OPT_KEYS = ['A', 'B', 'C', 'D', 'E'];
  const UNI_PRESETS = ['BUET', 'KUET', 'RUET', 'CUET', 'CKRUET', 'BUTEX', 'IUT', 'MIST', 'DU', 'JU', 'RU', 'CU', 'SUST', 'GST', 'MAT', 'DAT', 'HSC', 'BCS'];
  const SUBJ_ACCENT = {
    'পদার্থবিজ্ঞান': '#38bdf8',
    'রসায়ন': '#34d399',
    'উচ্চতর গণিত': '#a78bfa',
    'জীববিজ্ঞান': '#fbbf24',
    'ইংরেজি': '#fbbf24',
    'আইসিটি': '#f472b6'
  };
  const FONT_PREF_KEY = 'palla_font_prefs';
  const LEGACY_FONT_KEY = 'palla_qb_font_prefs';
  const FONT_META = {
    hind:      { label: 'Hind Siliguri',       sub: 'ক্লিন ডিফল্ট',     family: 'Hind Siliguri',       stack: "'Hind Siliguri','Noto Sans Bengali',sans-serif",          nativeItalic: false },
    tatsam:    { label: 'Tatsam Round',        sub: 'রাউন্ডেড বোল্ড বাংলা', family: 'Tatsam Round',       stack: "'Tatsam Round','Hind Siliguri','Noto Sans Bengali',sans-serif", nativeItalic: false },
    noto:      { label: 'Noto Sans Bengali',   sub: 'আধুনিক স্যান্স',   family: 'Noto Sans Bengali',   stack: "'Noto Sans Bengali','Hind Siliguri',sans-serif",          nativeItalic: false },
    anek:      { label: 'Anek Bangla',         sub: 'আধুনিক ভ্যারিয়েবল', family: 'Anek Bangla',        stack: "'Anek Bangla','Hind Siliguri',sans-serif",                nativeItalic: false },
    baloo:     { label: 'Baloo Da 2',          sub: 'স্মুথ রাউন্ডেড',    family: 'Baloo Da 2',          stack: "'Baloo Da 2','Hind Siliguri',sans-serif",                 nativeItalic: false },
    notoserif: { label: 'Noto Serif Bengali',  sub: 'ক্লাসিক সেরিফ',     family: 'Noto Serif Bengali',  stack: "'Noto Serif Bengali','Tiro Bangla','Hind Siliguri',serif", nativeItalic: false },
    tiro:      { label: 'Tiro Bangla',         sub: 'বইয়ের সেরিফ + ইটালিক', family: 'Tiro Bangla',    stack: "'Tiro Bangla','Noto Serif Bengali','Hind Siliguri',serif", nativeItalic: true },
    mina:      { label: 'Mina',                sub: 'জ্যামিতিক স্যান্স',  family: 'Mina',               stack: "'Mina','Hind Siliguri',sans-serif",                       nativeItalic: false }
  };

  /* ---- Memoized Normalization Cache (Zero Redundant Parsing!) ---- */
  const normCache = new WeakMap();
  function getNorm(raw) {
    if (!raw || typeof raw !== 'object') return E ? E.normalizeQuestion({}) : {};
    if (E?.isNormalized?.(raw)) return raw;
    let hit = normCache.get(raw);
    if (!hit) {
      hit = E ? E.normalizeQuestion(raw) : raw;
      normCache.set(raw, hit);
    }
    return hit;
  }

  function normSubj(s) {
    if (C && typeof C.normalizeSubject === 'function') return C.normalizeSubject(s);
    return String(s || '').trim();
  }
  function normPaper(p) {
    if (C && typeof C.normalizePaper === 'function') return C.normalizePaper(p);
    return String(p || '').trim();
  }

  function getNormTopics(q) {
    const raw = Array.isArray(q.topics) ? q.topics : [];
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const t = raw[i];
      if (!t) continue;
      const subject = normSubj(t.subject);
      const paper = normPaper(t.paper);
      const chapter = String(t.chapter || '').trim();
      const subtopic = String(t.subtopic || t.topic || '').trim();
      if (subject || chapter || subtopic) {
        out.push({ subject, paper, chapter, subtopic, canonicalPath: t.canonicalPath || [subject, paper, chapter, subtopic].filter(Boolean).join(' > ') });
      }
    }
    return out;
  }

  /* ---- Single-Source-of-Truth Persistent Practice Store (localStorage offline-first) ---- */
  const PRACTICE_KEY = 'palla_qbank_practice_v1';
  function loadPracticeState() {
    const marks = new Map();
    const bookmarks = new Set();
    let repracticeMode = false;
    try {
      const s = JSON.parse(localStorage.getItem(PRACTICE_KEY) || 'null');
      if (s && typeof s === 'object') {
        if (s.marks && typeof s.marks === 'object') {
          Object.entries(s.marks).forEach(([k, v]) => {
            if (Number.isFinite(Number(v))) marks.set(k, Number(v));
          });
        }
        if (Array.isArray(s.bookmarks)) s.bookmarks.forEach((id) => { if (id) bookmarks.add(String(id)); });
        repracticeMode = Boolean(s.repracticeMode);
      }
    } catch (e) {}
    return { marks, bookmarks, repracticeMode };
  }
  const _practiceBoot = loadPracticeState();
  function savePracticeState() {
    try {
      const marksObj = {};
      ui.revealedOpts.forEach((v, k) => { marksObj[k] = v; });
      localStorage.setItem(PRACTICE_KEY, JSON.stringify({
        marks: marksObj,
        bookmarks: Array.from(ui.bookmarks),
        repracticeMode: Boolean(ui.repracticeMode)
      }));
    } catch (e) {}
  }

  /* ---- UI State ---- */
  const ui = {
    search: '',
    subject: 'all',
    paper: 'all',
    chapter: 'all',
    subtopic: 'all',
    includeCrossTopic: false, // STRICT primary-subject mode by default (ZERO Physics/Chem leaks in Math!)
    exam: 'all',
    year: 'all',
    qType: 'all',
    kindFilter: 'all', // legacy alias synced to formats Set
    subjects: new Set(),
    papers: new Set(),
    chapters: new Set(),
    subtopics: new Set(),
    exams: new Set(),
    years: new Set(),
    formats: new Set(), // 'mcq4' | 'mcq5' | 'written'
    qTypes: new Set(),
    statuses: new Set(),
    quickQueue: 'all', // 'all' | 'unanswered' | 'wrong' | 'bookmarked' | 'hasGraph' | 'hasFormula' | 'hasFlow'
    formulaFilterIds: null, // Set<questionId> when jumped from a Formula Exam badge
    formulaFilterLabel: '',
    formulaReturnCtx: null,
    hasSvg: false,
    hasOptImg: false,
    hasAlt: false,
    hasTwist: false,
    status: 'all',
    showAnswers: !_practiceBoot.repracticeMode,
    repracticeMode: _practiceBoot.repracticeMode,
    showExplanations: false,
    cols: 2,
    pageSize: (typeof window !== 'undefined' && window.innerWidth <= 640) ? 20 : 50,
    page: 1,
    filtered: [],
    allItems: [],
    revealedOpts: _practiceBoot.marks,
    bookmarks: _practiceBoot.bookmarks,
    openFooters: new Set(),
    drawerTab: 'paste',
    manualMode: 'mcq', // 'mcq' | 'written'
    sampleTab: 'mcq4', // 'mcq4' | 'mcq5' | 'written'
    editId: null,
    stagingItems: [],
    stagingSource: '',
    stagingFilter: 'all',
    stagingOverwrite: false,
    formatGuideOpen: false,
    sampleOpen: false
  };

  /* ---- Global Typography Store (synced to Question Bank, Live Battle, Self-Exam, Formula Sheet & App!) ---- */
  const DEFAULT_FONT = { family: 'hind', weight: 400, italic: false, scope: 'all', scalePct: 100, stemPx: 15, optPx: 13.5, ratPx: 12.2, lh: 1.56 };
  let fontPrefs = (() => {
    try {
      const cur = localStorage.getItem(FONT_PREF_KEY);
      const leg = !cur ? localStorage.getItem(LEGACY_FONT_KEY) : null;
      return Object.assign({}, DEFAULT_FONT, JSON.parse(cur || leg || '{}'));
    } catch (e) { return Object.assign({}, DEFAULT_FONT); }
  })();
  function applyFontPrefs() {
    const meta = FONT_META[fontPrefs.family] || FONT_META.hind;
    const root = document.documentElement;
    const w = [400, 500, 600, 700].includes(Number(fontPrefs.weight)) ? Number(fontPrefs.weight) : 400;
    const pct = Math.min(130, Math.max(85, Number(fontPrefs.scalePct) || 100));
    const stemPx = Math.min(24, Math.max(12.5, +((Number(fontPrefs.stemPx) || 15) * pct / 100).toFixed(1)));
    const optPx = Math.min(20, Math.max(11.5, +((Number(fontPrefs.optPx) || 13.5) * pct / 100).toFixed(1)));
    const ratPx = Math.min(18, Math.max(10.5, +((Number(fontPrefs.ratPx) || 12.2) * pct / 100).toFixed(1)));
    const cssStyle = fontPrefs.italic ? (meta.nativeItalic ? 'italic' : 'oblique 12deg') : 'normal';

    root.style.setProperty('--bn-font-family', meta.stack);
    root.style.setProperty('--bn-font-weight', String(w));
    root.style.setProperty('--bn-font-style', cssStyle);
    root.style.setProperty('--pqb-bn-font', meta.stack);
    root.style.setProperty('--pqb-bn-weight', String(w));
    root.style.setProperty('--pqb-bn-style', cssStyle);
    root.style.setProperty('--pqb-stem-px', `${stemPx}px`);
    root.style.setProperty('--pqb-opt-px', `${optPx}px`);
    root.style.setProperty('--pqb-rat-px', `${ratPx}px`);
    root.style.setProperty('--pqb-lh', String(Number(fontPrefs.lh) || 1.56));
    // Sync Live Battle & Formula Sheet globally!
    root.style.setProperty('--q-font-family', `PallaLatin, ${meta.stack}`);
    root.style.setProperty('--formula-font-family', `PallaLatin, ${meta.stack}`);
    root.setAttribute('data-bn-family', fontPrefs.family);
    root.setAttribute('data-bn-weight', String(w));
    root.setAttribute('data-bn-italic', fontPrefs.italic ? '1' : '0');
    root.setAttribute('data-bn-scope', fontPrefs.scope === 'question' ? 'question' : 'all');
    root.setAttribute('data-bn-custom', '1');
    if (fontPrefs.family === 'tiro') root.setAttribute('data-qfont', 'tiro');
    else if (root.getAttribute('data-qfont') === 'tiro') root.removeAttribute('data-qfont');

    const fqSel = document.getElementById('formula-font-quick-select');
    if (fqSel && fqSel.value !== fontPrefs.family && [...fqSel.options].some((o) => o.value === fontPrefs.family)) fqSel.value = fontPrefs.family;
    try { localStorage.setItem(FONT_PREF_KEY, JSON.stringify(fontPrefs)); } catch (e) {}
    if (document.fonts && typeof document.fonts.load === 'function') {
      document.fonts.load(`${fontPrefs.italic && meta.nativeItalic ? 'italic' : 'normal'} ${w} 16px "${meta.family}"`, 'বাংলা প্রশ্ন ব্যাংক').catch(() => {});
    }
  }
  function warmupAllFonts() {
    if (!document.fonts || typeof document.fonts.load !== 'function') return;
    const run = () => {
      Object.values(FONT_META).forEach((m) => {
        document.fonts.load(`400 15px "${m.family}"`, 'বাংলা').catch(() => {});
        if (m.nativeItalic) document.fonts.load(`italic 400 15px "${m.family}"`, 'বাংলা').catch(() => {});
      });
    };
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 500);
  }

  function toast(msg, kind) { if (typeof window.showToast === 'function') window.showToast(msg, kind || 'info'); }

  /* ---- Safe "Reset All" Undo Banner (Undo toast with restore action) ---- */
  function showResetUndoBanner(snapshot) {
    const sec = document.getElementById('view-qbank');
    if (!sec) return;
    const old = document.getElementById('pqb-reset-undo-banner'); if (old) old.remove();
    const banner = document.createElement('div');
    banner.id = 'pqb-reset-undo-banner';
    banner.className = 'pqb-reset-undo-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
      <span class="pqb-undo-msg">সব উত্তরের দাগ মুছে ফেলা হয়েছে — ${bn(snapshot.size)}টি প্রশ্ন</span>
      <button type="button" class="pqb-undo-restore" id="pqb-undo-restore-btn" aria-label="পুনরায় সংবলিত করুন / Restore">পুনরায় করো</button>
    `;
    sec.insertBefore(banner, sec.firstChild);
    const restore = banner.querySelector('#pqb-undo-restore-btn');
    let to = null;
    const cleanup = () => { if (to) clearTimeout(to); banner.remove(); };
    restore.addEventListener('click', () => {
      snapshot.forEach((oi, qid) => ui.revealedOpts.set(qid, oi));
      refreshView();
      cleanup();
      toast('দাগ পুনরায় সংবলিত হয়েছে', 'success');
    });
    to = setTimeout(cleanup, 4000);
    banner.addEventListener('click', (e) => e.stopPropagation());
  }
  function getApi() { return window.PallaQBankAPI || null; }
  function getSelectedIds() { const a = getApi(); return a && a.getSelectedIds ? a.getSelectedIds() : new Set(); }

  function copyText(str, okMsg) {
    const done = () => toast(okMsg, 'success');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(str).then(done).catch(() => { fallbackCopy(str); done(); });
    else { fallbackCopy(str); done(); }
  }
  function fallbackCopy(str) {
    const ta = document.createElement('textarea');
    ta.value = str; ta.style.cssText = 'position:fixed;top:-9999px;opacity:0;';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  /* ---- Client-Side Fast Image Compressor (keeps localStorage tiny!) ---- */
  function compressImageFile(file, maxW, quality) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('ফাইল নেই'));
      if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '')) {
        const rd = new FileReader();
        rd.onload = () => resolve({ svg: E ? E.sanitizeSvg(String(rd.result || '')) : String(rd.result || ''), imageUrl: null });
        rd.onerror = reject;
        rd.readAsText(file);
        return;
      }
      const rd = new FileReader();
      rd.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          try {
            const mw = maxW || 420;
            const scale = Math.min(1, mw / Math.max(1, img.width));
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(img.width * scale));
            cv.height = Math.max(1, Math.round(img.height * scale));
            const ctx = cv.getContext('2d');
            ctx.drawImage(img, 0, 0, cv.width, cv.height);
            resolve({ svg: null, imageUrl: cv.toDataURL('image/webp', quality || 0.78) });
          } catch (e) {
            resolve({ svg: null, imageUrl: String(ev.target.result || '') });
          }
        };
        img.onerror = reject;
        img.src = String(ev.target.result || '');
      };
      rd.onerror = reject;
      rd.readAsDataURL(file);
    });
  }

  function getFormulaTaxonomy() {
    const manifest = window.__PALLA_MANIFEST__;
    if (manifest && Array.isArray(manifest.taxonomy) && manifest.taxonomy.length) return manifest.taxonomy;
    const all = (window.PallaStore && window.PallaStore.getAllFormulas && window.PallaStore.getAllFormulas()) || [];
    const seen = new Map();
    all.forEach((f) => {
      const s = f.subject || 'physics', p = String(f.paper || '1'), ch = f.topic || 'সাধারণ';
      const k = `${s}|${p}|${ch}`;
      if (!seen.has(k)) seen.set(k, { subject: s, paper: p, chapter: ch });
    });
    return Array.from(seen.values());
  }

  /* ---- Crisp Master Styles (Dark-first #0B1120/#0F172A + Light Parity + 60-120fps Compositor!) ---- */
  function injectStyles() {
    document.getElementById('palla-v49-qbank-css')?.remove();
    if (document.getElementById('palla-v53-qbank-css')) return;
    const st = document.createElement('style');
    st.id = 'palla-v53-qbank-css';
    st.textContent = `
      #palla-offline-status-pill { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 10px; margin:4px 10px 6px; border-radius:10px; border:1px solid #223047; background:#0e1422; color:#94a3b8; font-size:10.5px; font-weight:700; line-height:1.3; }
      #palla-offline-status-pill[data-ready="1"] { border-color:rgba(52,211,153,0.35); color:#6ee7b7; background:rgba(16,185,129,0.08); }
      html.light-mode #palla-offline-status-pill { background:#f1f5f9; border-color:#cbd5e1; color:#475569; }
      html.light-mode #palla-offline-status-pill[data-ready="1"] { background:#ecfdf5; border-color:#6ee7b7; color:#047857; }

      /* Strictly 2-Line Unified Borderless Header (NO orphan wireframe box colliding with icon!) */
      .pqb-top-chrome { position:relative; z-index:32; border-radius:0; border:0; background:transparent; padding:2px 0 6px; display:flex; flex-direction:column; gap:8px; box-shadow:none; }
      html.light-mode .pqb-top-chrome { background:transparent; border:0; }
      .pqb-line1 { display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:36px; flex-wrap:nowrap; }
      .pqb-line1-left { display:flex; align-items:center; gap:7px; flex-shrink:0; min-width:0; }
      .pqb-brand-ico { width:28px; height:28px; border-radius:9px; background:linear-gradient(135deg,#14b8a6,#059669); color:#fff; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
      .pqb-title { font-size:15px; font-weight:800; color:#f8fafc; line-height:1.2; white-space:nowrap; margin:0; }
      .pqb-total-badge { padding:2px 8px; border-radius:999px; background:rgba(20,184,166,0.14); border:1px solid rgba(45,212,191,0.35); color:#5eead4; font-size:11px; font-weight:700; white-space:nowrap; }
      html.light-mode .pqb-title { color:#0f172a; }
      html.light-mode .pqb-total-badge { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      .pqb-subj-mount { flex:1 1 auto; min-width:0; display:flex; align-items:center; justify-content:safe center; overflow-x:auto; overflow-y:hidden; contain:paint; scrollbar-width:none; padding:0 4px; }
      .pqb-subj-mount::-webkit-scrollbar { display:none; }
      .pqb-line1-right { display:flex; align-items:center; gap:5px; flex-shrink:0; position:relative; z-index:2; }

      .pqb-hdr-pill { height:30px; padding:0 10px; border-radius:999px; border:1px solid #26344b; background:#111827; color:#e2e8f0; font-size:11px; font-weight:700; display:inline-flex; align-items:center; gap:5px; cursor:pointer; white-space:nowrap; transition:border-color 140ms ease, background 140ms ease; }
      .pqb-hdr-pill[data-active="1"] { border-color:rgba(52,211,153,0.45); color:#6ee7b7; background:rgba(16,185,129,0.1); }
      #qbank-font-btn { border-color:rgba(167,139,250,0.45); color:#ddd6fe; background:rgba(139,92,246,0.15); }
      #qbank-font-btn:hover { background:rgba(139,92,246,0.26); }
      .pqb-hdr-btn { height:30px; width:30px; border-radius:9px; border:1px solid #26344b; background:#111827; color:#e2e8f0; font-size:16px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
      .pqb-hdr-btn:hover, .pqb-hdr-pill:hover { background:#1b263b; }
      .pqb-hdr-primary { height:30px; padding:0 11px; border-radius:9px; border:1px solid rgba(45,212,191,0.4); background:linear-gradient(135deg,#0d9488,#059669); color:#fff; font-size:11.5px; font-weight:800; display:inline-flex; align-items:center; gap:4px; cursor:pointer; white-space:nowrap; }
      html.light-mode .pqb-hdr-pill, html.light-mode .pqb-hdr-btn { background:#fff; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode #qbank-font-btn { background:#ede9fe; border-color:#a78bfa; color:#5b21b6; }
      html.light-mode #palla-qb-shell-header h2 { color:#0f172a; }

      .pqb-more-menu { position:absolute; right:0; top:38px; min-width:225px; z-index:900; border-radius:12px; border:1px solid #26344a; background:#0f172a; padding:5px; box-shadow:0 16px 40px rgba(0,0,0,0.48); transform-origin:top right; animation:pqbPopIn 150ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-more-menu { background:#fff; border-color:#cbd5e1; box-shadow:0 12px 28px rgba(15,23,42,0.14); }
      .pqb-menu-item { width:100%; text-align:left; padding:8px 10px; border-radius:8px; font-size:12px; font-weight:600; color:#e2e8f0; background:transparent; border:0; cursor:pointer; display:flex; align-items:center; gap:8px; }
      .pqb-menu-item:hover { background:#1e293b; }
      .pqb-menu-danger { color:#fb7185; }
      .pqb-menu-danger:hover { background:rgba(244,63,94,0.14); }
      .pqb-menu-sep { height:1px; background:#1e293b; margin:4px 0; }
      html.light-mode .pqb-menu-item { color:#0f172a; }
      html.light-mode .pqb-menu-item:hover { background:#f1f5f9; }
      html.light-mode .pqb-menu-sep { background:#e2e8f0; }

      /* Health Alert Banner (shown ONLY when legacy corrupted/shifted records detected) */
      .pqb-health-banner { border-radius:11px; border:1px solid rgba(251,191,36,0.45); background:rgba(245,158,11,0.1); padding:8px 11px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:11.5px; color:#fde68a; }
      html.light-mode .pqb-health-banner { background:#fef3c7; border-color:#f59e0b; color:#92400e; }

      /* Segmented Subject Pill Strip with GPU Sliding Active Indicator */
      .pqb-sticky-bar { position:static; background:transparent; border:0; border-top:1px solid #1b2638; border-radius:0; padding:6px 0 0; display:flex; flex-direction:column; gap:6px; }
      html.light-mode .pqb-sticky-bar { border-top-color:#e2e8f0; background:transparent; }
      .pqb-subj-pills { position:relative; display:inline-flex; align-items:center; gap:2px; padding:2px; border-radius:999px; border:1px solid #223047; background:#0b1120; flex-shrink:0; }
      html.light-mode .pqb-subj-pills { background:#f1f5f9; border-color:#cbd5e1; }
      .pqb-subj-glider { position:absolute; top:2px; bottom:2px; left:2px; border-radius:999px; background:rgba(45,212,191,0.16); border:1px solid var(--glider-accent,#2dd4bf); pointer-events:none; transition:transform 180ms cubic-bezier(0.22,1,0.36,1), width 180ms cubic-bezier(0.22,1,0.36,1), border-color 180ms ease; will-change:transform, width; }
      .pqb-subj-pill { position:relative; z-index:1; height:27px; padding:0 10px; border-radius:999px; border:0; background:transparent; color:#cbd5e1; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; gap:4px; cursor:pointer; white-space:nowrap; flex-shrink:0; transition:color 140ms ease; }
      .pqb-subj-pill:hover { color:#f8fafc; }
      .pqb-subj-pill.is-active { color:#fff; }
      .pqb-subj-dot { width:6px; height:6px; border-radius:999px; background:var(--pill-accent,#2dd4bf); flex-shrink:0; }
      .pqb-cnt { font-size:10px; opacity:0.78; font-variant-numeric:tabular-nums; }
      html.light-mode .pqb-subj-pill { color:#334155; }
      html.light-mode .pqb-subj-pill.is-active { color:#0f172a; }
      html.light-mode .pqb-subj-glider { background:#e0f2fe; }

      /* Line 2: Clean flex-wrap unified Filter + View + Launch Row (ZERO clipping of রি-প্র্যাকটিস at 1280px & mobile!) */
      .pqb-line2-row { display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; min-height:32px; overflow:visible; }
      .pqb-line2-left { display:flex; align-items:center; gap:5px; flex:1 1 auto; min-width:0; flex-wrap:wrap; overflow:visible; }
      .pqb-line2-right { display:flex; align-items:center; gap:4px; flex-shrink:0; flex-wrap:nowrap; }
      .pqb-search-wrap { position:relative; flex:0 1 140px; min-width:96px; max-width:200px; }
      @media (max-width:1360px) { .pqb-facet-pill.pqb-xl-only { display:none; } }
      @media (max-width:1180px) {
        .pqb-subj-mount { justify-content:flex-start; }
      }
      @media (max-width:1023px) { .pqb-facet-pill.pqb-desk-only { display:none !important; } }
      .pqb-search-wrap svg { position:absolute; left:9px; top:50%; transform:translateY(-50%); width:13px; height:13px; color:#64748b; pointer-events:none; }
      .pqb-inp, .pqb-sel, .pqb-ta { border-radius:8px; border:1px solid #253349; background:#111827; color:#f1f5f9; font-size:11.5px; line-height:1.4; outline:none; transition:border-color 140ms ease; }
      .pqb-inp, .pqb-sel { height:30px; padding:0 6px; }
      .pqb-search-inp { width:100%; height:30px; padding:0 8px 0 27px; }
      .pqb-ta { width:100%; padding:10px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11.5px; resize:vertical; }
      .pqb-inp:focus, .pqb-sel:focus, .pqb-ta:focus { border-color:#14b8a6; }
      html.light-mode .pqb-inp, html.light-mode .pqb-sel, html.light-mode .pqb-ta { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-sel { max-width:116px; flex-shrink:0; }
      @media (max-width:1360px) { .pqb-sel.pqb-xl-only { display:none; } }

      .pqb-bulk-bar { display:flex; align-items:center; gap:6px; padding:4px 8px; border-radius:9px; border:1px solid rgba(16,185,129,0.4); background:rgba(16,185,129,0.1); font-size:11.5px; }

      @media (max-width:1180px) {
        .pqb-subj-mount { justify-content:flex-start; }
      }
      @media (max-width:1023px) {
        .pqb-top-chrome { position:static; padding:7px 8px; }
        .pqb-line1 { flex-wrap:wrap; gap:6px; }
        .pqb-subj-mount { order:3; flex:1 1 100%; justify-content:flex-start; }
        .pqb-sel.pqb-desk-only { display:none; }
      }
      @media (max-width:959px) { #pqb-toggle-cols-btn { display:none !important; } }
      @media (max-width:640px) {
        .pqb-line1-right { gap:4px; }
        .pqb-hdr-pill, .pqb-hdr-primary { height:28px; padding:0 8px; font-size:10.5px; }
        .pqb-hdr-btn { height:28px; width:28px; }
        .pqb-search-wrap { flex:1 1 88px; min-width:74px; }
        #pqb-pagesize-sel, #pqb-toggle-exp-btn, #pqb-launch-room-btn, #pqb-select-page-lbl, #pqb-exam-settings-btn { display:none; }
        #pqb-launch-self-btn { padding:0 8px; font-size:10.5px; }
        .pqb-cards-grid { padding-bottom:92px; }
      }

      #palla-qb-more-menu.hidden, .pqb-opt-edit-card.hidden, #pqb-m-add-opt5.hidden, #pqb-d-guide-body.hidden, #pqb-d-sample-wrap.hidden { display:none !important; }
      .pqb-btn { height:29px; padding:0 10px; border-radius:8px; border:1px solid #253349; background:#151e30; color:#cbd5e1; font-size:11px; font-weight:700; line-height:1.3; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap; transition:background 130ms ease, border-color 130ms ease, color 130ms ease; }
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
      html.light-mode .pqb-btn.is-on { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-btn-room { background:#ede9fe; border-color:#8b5cf6; color:#5b21b6; }

      .pqb-chip { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; line-height:1.45; border:1px solid rgba(45,212,191,0.4); background:rgba(20,184,166,0.12); color:#5eead4; animation:pqbChipIn 170ms cubic-bezier(0.22,1,0.36,1); white-space:nowrap; flex-shrink:0; }
      .pqb-chip-ex { border-color:rgba(251,191,36,0.4); background:rgba(245,158,11,0.12); color:#fde68a; }
      .pqb-chip-yr { border-color:rgba(167,139,250,0.42); background:rgba(139,92,246,0.14); color:#ddd6fe; }
      .pqb-chip-fmt { border-color:rgba(56,189,248,0.42); background:rgba(14,165,233,0.13); color:#bae6fd; }
      .pqb-chip button { background:none; border:0; color:inherit; cursor:pointer; font-weight:800; padding:0 2px; line-height:1; opacity:0.85; }
      .pqb-chip button:hover { opacity:1; }
      html.light-mode .pqb-chip { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-chip-ex { background:#fef3c7; border-color:#f59e0b; color:#92400e; }
      html.light-mode .pqb-chip-yr { background:#ede9fe; border-color:#8b5cf6; color:#5b21b6; }
      html.light-mode .pqb-chip-fmt { background:#e0f2fe; border-color:#0ea5e9; color:#0369a1; }

      /* Filter 3.0: Modern Multi-Select Facet Pills + Token Strip + Popover + Mobile Bottom Sheet */
      .pqb-facet-pill { height:29px; padding:0 9px; border-radius:8px; border:1px solid #253349; background:#111827; color:#cbd5e1; font-size:11px; font-weight:700; display:inline-flex; align-items:center; gap:5px; cursor:pointer; white-space:nowrap; flex-shrink:0; transition:border-color 140ms ease, background 140ms ease, color 140ms ease; }
      .pqb-facet-pill:hover { border-color:#3b5274; color:#f8fafc; background:#172235; }
      .pqb-facet-pill.is-active { border-color:rgba(45,212,191,0.6); background:rgba(20,184,166,0.16); color:#5eead4; }
      .pqb-facet-badge { min-width:16px; height:16px; padding:0 4px; border-radius:999px; background:#14b8a6; color:#042f2e; font-size:9.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; font-variant-numeric:tabular-nums; }
      .pqb-facet-chev { font-size:9px; opacity:0.7; }
      html.light-mode .pqb-facet-pill { background:#f8fafc; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-facet-pill.is-active { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }

      .pqb-active-strip { display:flex; align-items:center; gap:5px; padding:5px 2px 1px; border-top:1px dashed #1e293b; overflow-x:auto; scrollbar-width:none; flex-wrap:nowrap; }
      .pqb-active-strip::-webkit-scrollbar { display:none; }
      html.light-mode .pqb-active-strip { border-top-color:#e2e8f0; }

      .pqb-ms-pop { position:fixed; z-index:9150; border-radius:14px; border:1px solid #26344a; background:#0f172a; padding:10px; box-shadow:0 22px 54px rgba(0,0,0,0.62); width:min(300px, calc(100vw - 24px)); display:flex; flex-direction:column; gap:8px; transform-origin:top left; animation:pqbPopIn 160ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-ms-pop { background:#ffffff; border-color:#cbd5e1; box-shadow:0 16px 40px rgba(15,23,42,0.16); color:#0f172a; }
      .pqb-ms-search { width:100%; height:30px; padding:0 9px; border-radius:8px; border:1px solid #26344a; background:#0b1120; color:#f1f5f9; font-size:11.5px; outline:none; }
      .pqb-ms-search:focus { border-color:#14b8a6; }
      html.light-mode .pqb-ms-search { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-ms-list { max-height:240px; overflow-y:auto; display:flex; flex-direction:column; gap:2px; padding-right:2px; }
      .pqb-ms-opt { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 8px; border-radius:8px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer; user-select:none; transition:background 110ms ease, opacity 140ms ease; }
      .pqb-ms-opt:hover { background:#1a2538; }
      .pqb-ms-opt.is-checked { background:rgba(20,184,166,0.14); color:#5eead4; }
      .pqb-ms-opt.is-zero { opacity:0.42; }
      .pqb-ms-opt-l { display:flex; align-items:center; gap:7px; min-width:0; flex:1; }
      .pqb-ms-opt-l span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .pqb-ms-opt input[type="checkbox"] { accent-color:#14b8a6; width:14px; height:14px; margin:0; flex-shrink:0; }
      .pqb-ms-cnt { font-size:10.5px; font-variant-numeric:tabular-nums; opacity:0.78; padding:1px 6px; border-radius:999px; background:rgba(148,163,184,0.12); flex-shrink:0; }
      html.light-mode .pqb-ms-opt { color:#0f172a; }
      html.light-mode .pqb-ms-opt:hover { background:#f1f5f9; }
      html.light-mode .pqb-ms-opt.is-checked { background:#ccfbf1; color:#0f766e; }

      /* Mobile Airbnb-Style Bottom Sheet / Desktop All-Filters Drawer */
      .pqb-fs-backdrop { position:fixed; inset:0; z-index:9200; background:rgba(2,6,23,0.68); display:flex; align-items:flex-end; justify-content:center; animation:pqbFadeIn 180ms ease; }
      .pqb-fs-sheet { width:100%; max-width:560px; max-height:88vh; background:#0f172a; border:1px solid #26344a; border-bottom:0; border-radius:20px 20px 0 0; display:flex; flex-direction:column; overflow:hidden; animation:pqbSheetUp 260ms cubic-bezier(0.16,1,0.36,1); }
      @media (min-width:1024px) {
        .pqb-fs-backdrop { align-items:center; padding:20px; }
        .pqb-fs-sheet { max-width:720px; max-height:84vh; border-radius:18px; border-bottom:1px solid #26344a; animation:pqbPopIn 180ms cubic-bezier(0.22,1,0.36,1); }
      }
      html.light-mode .pqb-fs-sheet { background:#ffffff; border-color:#cbd5e1; color:#0f172a; }
      .pqb-fs-handle { width:38px; height:4px; border-radius:999px; background:#334155; margin:8px auto 0; flex-shrink:0; }
      @media (min-width:1024px) { .pqb-fs-handle { display:none; } }
      .pqb-fs-hdr { display:flex; align-items:center; justify-content:space-between; padding:10px 16px; border-bottom:1px solid #1e293b; flex-shrink:0; }
      html.light-mode .pqb-fs-hdr { border-bottom-color:#e2e8f0; }
      .pqb-fs-body { flex:1; overflow-y:auto; padding:12px 16px; display:flex; flex-direction:column; gap:14px; }
      .pqb-fs-sec-lbl { font-size:11px; font-weight:800; color:#94a3b8; display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; letter-spacing:0.01em; }
      .pqb-fs-pills { display:flex; flex-wrap:wrap; gap:6px; }
      .pqb-fs-pill { padding:5px 10px; border-radius:999px; border:1px solid #26344a; background:#111827; color:#cbd5e1; font-size:11.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; transition:background-color 120ms ease, border-color 120ms ease, color 120ms ease; }
      .pqb-fs-pill:hover { border-color:#475569; color:#fff; }
      .pqb-fs-pill.is-on { border-color:#14b8a6; background:rgba(20,184,166,0.18); color:#5eead4; }
      .pqb-fs-pill.is-zero { opacity:0.4; }
      html.light-mode .pqb-fs-pill { background:#f8fafc; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-fs-pill.is-on { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      .pqb-fs-foot { padding:10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-shrink:0; background:#0b1120; }
      html.light-mode .pqb-fs-foot { border-top-color:#e2e8f0; background:#f8fafc; }

      @keyframes pqbChipIn { from { opacity:0; transform:scale(0.88); } to { opacity:1; transform:scale(1); } }
      @keyframes pqbFadeIn { from { opacity:0; } to { opacity:1; } }
      @keyframes pqbSheetUp { from { opacity:0.7; transform:translate3d(0,100%,0); } to { opacity:1; transform:translate3d(0,0,0); } }
      html.shanto-mode .pqb-chip, html.shanto-mode .pqb-ms-pop, html.shanto-mode .pqb-fs-backdrop, html.shanto-mode .pqb-fs-sheet, html.shanto-mode #pqb-formula-peek { animation:none !important; transition:none !important; }
      @media (prefers-reduced-motion: reduce) { .pqb-chip, .pqb-ms-pop, .pqb-fs-backdrop, .pqb-fs-sheet, #pqb-formula-peek { animation:none !important; transition:none !important; } }

      /* ---- Formula Quick-Preview Card (Hover on Desktop, Tap Card on Mobile!) ---- */
      #pqb-formula-peek { position:fixed; z-index:9350; width:min(368px, calc(100vw - 24px)); border-radius:16px; border:1px solid rgba(56,189,248,0.45); background:rgba(11,18,32,0.98); padding:12px 13px; box-shadow:0 24px 60px rgba(0,0,0,0.68), 0 0 0 1px rgba(14,165,233,0.12) inset; color:#f1f5f9; display:flex; flex-direction:column; gap:8px; transform-origin:bottom center; animation:pqbPeekIn 170ms cubic-bezier(0.22,1,0.36,1); }
      #pqb-formula-peek.is-mobile-modal { left:50% !important; top:50% !important; transform:translate(-50%,-50%) !important; animation:pqbFadeIn 150ms ease; }
      #pqb-formula-peek-scrim { position:fixed; inset:0; z-index:9340; background:rgba(2,6,23,0.6); animation:pqbFadeIn 140ms ease; }
      html.light-mode #pqb-formula-peek { background:#ffffff; border-color:#0ea5e9; color:#0f172a; box-shadow:0 20px 48px rgba(15,23,42,0.2); }
      .pqb-fp-hdr { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; }
      .pqb-fp-crumb { font-size:10px; font-weight:800; color:#7dd3fc; display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:999px; background:rgba(14,165,233,0.14); border:1px solid rgba(56,189,248,0.35); }
      html.light-mode .pqb-fp-crumb { color:#0369a1; background:#e0f2fe; border-color:#38bdf8; }
      .pqb-fp-title { font-size:13.5px; font-weight:800; line-height:1.38; color:#f8fafc; margin-top:2px; }
      html.light-mode .pqb-fp-title { color:#0f172a; }
      .pqb-fp-eq { padding:8px 10px; border-radius:10px; border:1px solid rgba(56,189,248,0.22); background:#070c17; overflow-x:auto; font-size:13px; color:#e0f2fe; }
      .pqb-fp-eq .katex-display { margin:0.1em 0 !important; }
      html.light-mode .pqb-fp-eq { background:#f1f5f9; border-color:#cbd5e1; color:#0f172a; }
      .pqb-fp-vars { display:flex; flex-direction:column; gap:2px; font-size:11px; color:#cbd5e1; line-height:1.45; }
      html.light-mode .pqb-fp-vars { color:#334155; }
      .pqb-fp-tip { font-size:11px; color:#fde68a; background:rgba(245,158,11,0.1); border:1px solid rgba(251,191,36,0.3); padding:5px 8px; border-radius:8px; line-height:1.42; }
      html.light-mode .pqb-fp-tip { color:#92400e; background:#fef3c7; border-color:#f59e0b; }
      .pqb-fp-foot { display:flex; align-items:center; justify-content:space-between; gap:6px; padding-top:4px; border-top:1px solid rgba(148,163,184,0.16); }
      .pqb-fp-open-btn { flex:1; height:32px; border-radius:9px; border:1px solid rgba(56,189,248,0.5); background:linear-gradient(135deg,#0284c7,#6366f1); color:#fff; font-size:11.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; transition:filter 140ms ease; }
      .pqb-fp-open-btn:hover { filter:brightness(1.1); }
      @keyframes pqbPeekIn { from { opacity:0; transform:translate3d(0,6px,0) scale(0.96); } to { opacity:1; transform:translate3d(0,0,0) scale(1); } }

      /* ---- Surgical Queue Strip, Reset Popover & Mobile 40px Reset Target ---- */
      .pqb-queue-strip { display:flex; align-items:center; gap:5px; overflow-x:auto; padding-bottom:2px; scrollbar-width:none; }
      @media (min-width:1024px) { .pqb-queue-strip { flex-wrap:wrap; overflow:visible; } }
      .pqb-queue-strip::-webkit-scrollbar { display:none; }
      .pqb-q-pill { display:inline-flex; align-items:center; gap:4px; min-height:26px; padding:2px 9px; border-radius:999px; border:1px solid rgba(148,163,184,0.22); background:rgba(15,23,42,0.55); color:#cbd5e1; font-size:10.5px; font-weight:700; cursor:pointer; white-space:nowrap; transition:background 150ms cubic-bezier(0.22,1,0.36,1), border-color 150ms cubic-bezier(0.22,1,0.36,1); }
      .pqb-q-pill.is-active { background:rgba(190,18,60,0.2); border-color:rgba(244,63,94,0.5); color:#fda4af; }
      html.light-mode .pqb-q-pill { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-q-pill.is-active { background:rgba(159,18,57,0.1); border-color:rgba(159,18,57,0.4); color:#9f1239; }
      .pqb-acc-pill { margin-left:auto; flex-shrink:0; display:inline-flex; align-items:center; gap:6px; font-size:10.5px; font-weight:800; padding:2px 9px; border-radius:999px; border:1px solid rgba(16,185,129,0.35); background:rgba(16,185,129,0.1); color:#6ee7b7; white-space:nowrap; }
      html.light-mode .pqb-acc-pill { color:#047857; background:rgba(16,185,129,0.09); }
      .pqb-ico-reset { width:28px; height:28px; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; border-color:rgba(244,63,94,0.38); color:#fda4af; background:rgba(190,18,60,0.12); transition:transform 180ms cubic-bezier(0.22,1,0.36,1), background 140ms ease; }
      .pqb-ico-reset:hover { background:rgba(190,18,60,0.22); }
      .pqb-ico-reset.is-spinning svg { transform:rotate(-220deg); transition:transform 260ms cubic-bezier(0.22,1,0.36,1); }
      .pqb-ico-bm.is-saved { color:#fbbf24; border-color:rgba(251,191,36,0.48); background:rgba(245,158,11,0.14); }
      @media (max-width:640px) {
        .pqb-card-hdr { flex-wrap:wrap !important; align-items:center !important; gap:6px !important; }
        .pqb-card-hdr .pqb-meta-line { flex:1 1 100% !important; min-width:0 !important; flex-wrap:wrap !important; }
        .pqb-card-hdr .pqb-card-acts { margin-left:auto !important; gap:6px !important; }
        .pqb-ico-reset, .pqb-ico-bm { width:34px !important; height:34px !important; position:relative; }
        .pqb-ico-reset::after, .pqb-ico-bm::after { content:""; position:absolute; inset:-5px; }
        .pqb-q-pill { min-height:32px; padding:4px 10px; font-size:11px; }
      }
      .pqb-card { --mx:50%; --my:50%; position:relative; }
      .pqb-popover { position:fixed; z-index:9100; border-radius:14px; border:1px solid #26344a; background:#0f172a; padding:12px; box-shadow:0 20px 50px rgba(0,0,0,0.58); width:min(320px,calc(100vw - 24px)); animation:pqbPopIn 150ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-popover { background:#fff; border-color:#cbd5e1; color:#0f172a; box-shadow:0 16px 36px rgba(15,23,42,0.16); }

      /* Buttery-Smooth Question Cards with content-visibility Windowing + GPU Containment */
      .pqb-cards-grid { display:grid; grid-template-columns:1fr; gap:12px; }
      @media (min-width:960px) {
        .pqb-cards-grid.pqb-cols-2 { grid-template-columns:repeat(2, minmax(0, 1fr)); }
      }
      .pqb-card {
        position:relative;
        border-radius:14px;
        border:1px solid var(--pl-border, rgba(148,163,184,0.16));
        background:#0f172a;
        padding:13px 14px 13px 16px;
        display:flex;
        flex-direction:column;
        gap:10px;
        min-width:0;
        scroll-margin-top:112px;
        contain:layout style;
        content-visibility:auto;
        contain-intrinsic-size:auto 380px;
        transition:border-color 140ms ease;
      }
      .pqb-card::before {
        content:'';
        position:absolute;
        left:0;
        top:14px;
        bottom:14px;
        width:3px;
        border-radius:0 3px 3px 0;
        background:var(--pqb-accent, #2dd4bf);
        pointer-events:none;
      }
      .pqb-btn, .pqb-subj-pill, .pqb-facet-pill, .pqb-fs-pill, .pqb-hdr-pill, .pqb-hdr-btn, .pqb-hdr-primary, .pqb-ico-btn { touch-action:manipulation; }
      @media (max-width:640px) {
        .pqb-card { padding:11px 11px; gap:8px; transition:none; }
        .pqb-top-chrome { transform:translateZ(0); }
        .pqb-chip, .pqb-ms-pop, .pqb-more-menu { animation:none !important; }
      }
      .pqb-card:hover { border-color:#33496a; border-left-color:var(--pqb-accent, #2dd4bf); }
      .pqb-card.is-selected { border-color:#10b981; box-shadow:inset 0 0 0 1px rgba(16,185,129,0.45); }
      .pqb-card.is-review { border-color:rgba(245,158,11,0.55); border-left-color:#f59e0b; }
      .pqb-card.is-return-flash { outline:2.5px solid #38bdf8; outline-offset:2px; box-shadow:0 0 0 4px rgba(56,189,248,0.18); }
      html.light-mode .pqb-card { background:#fff; border-color:#cbd5e1; border-left-color:var(--pqb-accent, #0d9488); }

      .pqb-card-hdr { display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:nowrap; min-width:0; }
      .pqb-meta-line { display:flex; flex-wrap:nowrap; align-items:center; gap:4px; min-width:0; flex:1; overflow:hidden; }
      .pqb-num { font-size:11.5px; font-weight:800; color:#94a3b8; font-variant-numeric:tabular-nums; flex-shrink:0; }
      .pqb-pill { display:inline-flex; align-items:center; gap:3px; padding:2px 6px; border-radius:999px; font-size:10px; font-weight:700; line-height:1.4; border:1px solid #26344a; background:#151f30; color:#cbd5e1; max-width:210px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex-shrink:0; }
      .pqb-pill-topic { border-color:rgba(129,140,248,0.35); background:rgba(99,102,241,0.12); color:#c7d2fe; flex:0 1 auto; min-width:0; max-width:220px; }
      .pqb-pill-svg { border-color:rgba(232,121,249,0.4); background:rgba(192,38,211,0.12); color:#f0abfc; }
      .pqb-pill-warn { border-color:rgba(251,191,36,0.45); background:rgba(245,158,11,0.14); color:#fde68a; }
      html.light-mode .pqb-pill { background:#f1f5f9; border-color:#cbd5e1; color:#334155; }
      html.light-mode .pqb-pill-exam { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      html.light-mode .pqb-pill-topic { background:#e0e7ff; border-color:#818cf8; color:#3730a3; }

      .pqb-card-acts { display:flex; align-items:center; gap:3px; flex-shrink:0; }
      .pqb-ico-btn { width:26px; height:26px; border-radius:7px; border:1px solid #223047; background:#141d2e; color:#94a3b8; font-size:12px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
      .pqb-ico-btn:hover { color:#f8fafc; background:#1f2c44; }
      .pqb-ico-del:hover { color:#fb7185; border-color:rgba(244,63,94,0.4); background:rgba(244,63,94,0.12); }
      .pqb-ico-reset { border-radius:9999px; background:rgba(16,185,129,0.12); border-color:rgba(16,185,129,0.4); color:#10b981; }
      .pqb-ico-reset:hover { color:#052e16; background:rgba(16,185,129,0.1); border-color:rgba(16,185,129,0.6); }
      html.light-mode .pqb-ico-btn { background:#f1f5f9; border-color:#cbd5e1; color:#475569; }
      .pqb-reset-undo-banner { position:sticky; top:0; z-index:9000; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin:6px 0 10px; padding:8px 10px; border-radius:12px; border:1px solid rgba(16,185,129,0.4); background:rgba(6,78,59,0.35); color:#a7f3d0; font-size:11.5px; font-weight:700; animation:pqbUndoIn 220ms cubic-bezier(0.22,1,0.36,1) both; }
      html.light-mode .pqb-reset-undo-banner { background:#ecfdf5; border-color:#10b981; color:#064e3b; }
      .pqb-reset-undo-banner .pqb-undo-msg { flex:1 1 auto; min-width:0; }
      .pqb-reset-undo-banner .pqb-undo-restore { flex-shrink:0; height:24px; padding:0 10px; border-radius:9999px; border:1px solid rgba(10,185,129,0.5); background:rgba(16,185,129,0.16); color:inherit; font-size:10.5px; font-weight:800; cursor:pointer; transition:color 130ms ease, background 130ms ease; }
      @keyframes pqbUndoIn { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }

      /* Typography: KaTeX_Main (PallaLatin) + Global User Bangla Font, Weight & Italic! */
      .pqb-stem { font-family:PallaLatin,var(--bn-font-family,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif)); font-size:var(--pqb-stem-px,15px); font-weight:var(--bn-font-weight,500); font-style:var(--bn-font-style,normal); font-synthesis:weight style; color:#f8fafc; line-height:var(--pqb-lh,1.62); word-break:break-word; overflow-x:auto; }
      html.light-mode .pqb-stem { color:#0f172a; }
      .pqb-stem .katex, .pqb-opt-txt .katex, .pqb-opt-rat .katex, .pqb-study-box .katex { font-family:KaTeX_Main,'Times New Roman',serif; font-size:1.07em; font-weight:400; font-style:normal; vertical-align:-0.04em; }
      .pqb-stem .katex .mtext, .pqb-opt-txt .katex .mtext, .pqb-opt-rat .katex .mtext, .pqb-study-box .katex .mtext, .pqb-fp-vars .katex .mtext, .pqb-fp-tip .katex .mtext, .pqb-fp-title .katex .mtext { font-family:var(--bn-font-family,'Hind Siliguri','Noto Sans Bengali',sans-serif) !important; }
      .pqb-math-block { margin:6px 0; overflow-x:auto; padding:4px 0; }
      .pqb-math-block .katex-display { margin:0.25em 0 !important; }

      .pqb-svg-frame { border-radius:11px; border:1px solid #1e2d44; background:#090f1c; padding:8px; max-width:420px; cursor:zoom-in; overflow:hidden; }
      .pqb-svg-frame:hover { border-color:#0891b2; }
      .pqb-svg-frame svg { width:100%; height:auto; max-height:190px; display:block; }
      .pqb-svg-frame img { width:100%; height:auto; max-height:190px; object-fit:contain; display:block; border-radius:6px; }

      /* 2x2 Option Grid (supports Option Images / SVGs + Zoom!) */
      .pqb-opts-grid { display:grid; grid-template-columns:1fr; gap:8px; align-items:stretch; }
      @media (min-width:540px) { .pqb-opts-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
      .pqb-opt { font-family:PallaLatin,var(--bn-font-family,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif)) !important; font-weight:var(--bn-font-weight,400) !important; font-style:var(--bn-font-style,normal); font-synthesis:weight style; text-align:left; border-radius:10px; border:1px solid #223047; background:#111927; padding:9px 11px; color:#e2e8f0; font-size:var(--pqb-opt-px,13.5px); line-height:var(--pqb-lh,1.55); cursor:pointer; display:flex; flex-direction:column; gap:6px; transition:border-color 130ms ease, background 130ms ease; min-width:0; max-width:100%; overflow:hidden; box-sizing:border-box; }
      .pqb-opt:hover { border-color:#38bdf8; }
      .pqb-opt.is-correct { border-color:rgba(16,185,129,0.72); background:rgba(16,185,129,0.12); color:#ecfdf5; }
      .pqb-opt.is-wrong-pick { border-color:rgba(244,63,94,0.72); background:rgba(244,63,94,0.12); color:#ffe4e6; }
      html.light-mode .pqb-opt { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .pqb-opt.is-correct { background:#ecfdf5; border-color:#10b981; color:#064e3b; }
      .pqb-opt-head { display:flex; align-items:flex-start; gap:7px; min-width:0; width:100%; }
      .pqb-opt-key { width:22px; height:22px; border-radius:6px; background:#1e293b; color:#cbd5e1; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
      .pqb-opt.is-correct .pqb-opt-key { background:#10b981; color:#052e16; }
      .pqb-opt.is-wrong-pick .pqb-opt-key { background:#f43f5e; color:#fff; }
      html.light-mode .pqb-opt-key { background:#e2e8f0; color:#334155; }
      .pqb-opt-txt { flex:1 1 auto; min-width:0; max-width:100%; font-size:var(--pqb-opt-px,13.5px); font-weight:500; line-height:var(--pqb-lh,1.52); overflow-x:auto; overflow-y:hidden; overflow-wrap:anywhere; word-break:break-word; padding:2px 0; scrollbar-width:none; }
      .pqb-opt-txt::-webkit-scrollbar { display:none; }
      .pqb-opt-media { margin-left:29px; width:calc(100% - 29px); max-width:240px; border-radius:8px; border:1px solid #26344a; background:#090f1c; color:#e2e8f0; padding:6px; overflow:hidden; cursor:zoom-in; flex-shrink:0; box-sizing:border-box; }
      html.light-mode .pqb-opt-media { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-opt-media svg { width:100%; height:auto; max-height:140px; display:block; }
      .pqb-opt-media img { width:100%; height:auto; max-height:140px; object-fit:contain; display:block; border-radius:5px; }
      .pqb-battle-opt-media { margin-top:6px; max-width:190px; padding:3px !important; cursor:zoom-in; flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; }
      .pqb-battle-opt-media svg { width:100%; height:auto; max-height:84px; display:block; }
      .pqb-battle-opt-media img { height:68px !important; max-height:80px !important; width:auto !important; max-width:100% !important; border-radius:6px; object-fit:contain; display:block; margin:0 auto; }
      .pqb-opt-rat { font-size:var(--pqb-rat-px,12.2px); font-weight:var(--bn-font-weight,400) !important; font-style:var(--bn-font-style,normal); font-synthesis:weight style; color:#cbd5e1; line-height:var(--pqb-lh,1.55); padding-left:29px; }
      .pqb-opt.is-correct .pqb-opt-rat { color:#86efac; }
      html.light-mode .pqb-opt-rat { color:#475569; }
      html.light-mode .pqb-opt.is-correct .pqb-opt-rat { color:#047857; }
      .pqb-pill-exam { border-color:rgba(45,212,191,0.4); background:rgba(20,184,166,0.12); color:#5eead4; }
      .pqb-pill-time { border-color:rgba(56,189,248,0.35); background:rgba(14,165,233,0.1); color:#7dd3fc; font-variant-numeric:tabular-nums; }
      .pqb-font-list-btn { height:32px; padding:0 9px; border-radius:8px; border:1px solid #253349; background:#111827; color:#e2e8f0; display:flex; align-items:center; justify-content:space-between; gap:6px; cursor:pointer; transition:border-color 130ms ease, background 130ms ease; }
      .pqb-font-list-btn:hover { background:#1b263b; }
      .pqb-font-list-btn.is-on { border-color:#a78bfa; background:rgba(139,92,246,0.18); color:#fff; }
      html.light-mode .pqb-font-list-btn { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .pqb-font-list-btn.is-on { background:#ede9fe; border-color:#7c3aed; color:#4c1d95; }
      .pqb-font-prev { border-radius:9px; border:1px solid #223047; background:#090f1c; padding:8px 10px; line-height:1.55; color:#f1f5f9; }
      html.light-mode .pqb-font-prev { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      @media (prefers-reduced-motion: reduce) { .pqb-subj-glider, .pqb-top-chrome, .pqb-popover { transition:none !important; animation:none !important; } }

      #qbank-questions-list, .pqb-cards-grid, .pqb-card { overflow-anchor:none; }
      .pqb-card-foot { border-top:1px solid #1b2638; padding-top:7px; display:flex; flex-direction:column; gap:6px; overflow-anchor:none; }
      html.light-mode .pqb-card-foot { border-top-color:#e2e8f0; }
      .pqb-foot-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; }
      .pqb-study-wrap {
        display:grid;
        grid-template-rows:0fr;
        opacity:0;
        transition:grid-template-rows 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease;
        overflow-anchor:none;
        will-change:auto;
      }
      .pqb-study-wrap.is-open { grid-template-rows:1fr; opacity:1; }
      .pqb-study-inner { overflow:hidden; min-height:0; }
      html.shanto-mode .pqb-study-wrap { transition:none !important; }
      @media (prefers-reduced-motion: reduce) { .pqb-study-wrap { transition:none !important; } }
      .pqb-study-box { margin-top:2px; font-family:PallaLatin,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif); border-radius:10px; border:1px solid #1e293b; background:#0b1120; padding:10px 12px; font-size:var(--pqb-rat-px,12.8px); font-weight:400; color:#cbd5e1; line-height:var(--pqb-lh,1.62); display:flex; flex-direction:column; gap:7px; }
      html.light-mode .pqb-study-box { background:#f8fafc; border-color:#cbd5e1; color:#1e293b; }
      .pqb-study-lbl { font-size:11px; font-weight:700; color:#7dd3fc; margin-bottom:2px; }
      html.light-mode .pqb-study-lbl { color:#0369a1; }
      .pqb-written-ans-row { display:inline-flex; align-items:center; justify-content:flex-start; flex-wrap:wrap; gap:6px; padding:6px 10px; border-radius:8px; border:1px solid rgba(52,211,153,0.38); background:rgba(16,185,129,0.1); color:#a7f3d0; font-weight:700; font-size:12.5px; align-self:flex-start; max-width:100%; }
      html.light-mode .pqb-written-ans-row { background:#ecfdf5; border-color:#10b981; color:#065f46; }
      .pqb-opt-txt .pqb-math-inline .katex-display, .pqb-written-ans-row .katex-display, .pqb-fp-vars .katex-display, .pqb-fp-tip .katex-display { display:inline !important; margin:0 !important; text-align:left !important; }
      .pqb-fp-vars .katex, .pqb-fp-tip .katex, .pqb-fp-title .katex { font-family:KaTeX_Main,'Times New Roman',serif; font-size:1.03em; }
      .pqb-warn-box { padding:7px 9px; border-radius:8px; border-left:3px solid #f59e0b; background:rgba(245,158,11,0.1); color:#fde68a; font-size:12px; line-height:1.55; }
      html.light-mode .pqb-warn-box { background:#fef3c7; color:#92400e; }

      .pqb-pagination { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:6px; padding:8px 0 22px; font-size:12px; color:#94a3b8; }

      /* Slide-Over Drawer & Modals */
      .pqb-backdrop { position:fixed; inset:0; z-index:9200; background:rgba(2,6,23,0.72); display:flex; justify-content:flex-end; animation:pqbFadeIn 150ms ease; }
      .pqb-backdrop.is-center { justify-content:center; align-items:center; padding:14px; }
      .pqb-drawer { width:min(720px,100vw); height:100%; background:#0b1120; border-left:1px solid #223047; display:flex; flex-direction:column; overflow:hidden; animation:pqbSlideIn 210ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-drawer { background:#f8fafc; border-left-color:#cbd5e1; color:#0f172a; }
      .pqb-modal { width:min(820px,100%); max-height:92vh; border-radius:16px; border:1px solid #26344a; background:#0b1120; display:flex; flex-direction:column; overflow:hidden; animation:pqbPopIn 170ms cubic-bezier(0.22,1,0.36,1); }
      .pqb-modal-sm { width:min(460px,100%); }
      html.light-mode .pqb-modal { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      .pqb-dhdr { padding:12px 16px; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:10px; background:#0f172a; }
      html.light-mode .pqb-dhdr { background:#fff; border-bottom-color:#cbd5e1; }
      .pqb-dbody { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:11px; }
      .pqb-dfoot { padding:10px 16px; border-top:1px solid #1e293b; background:#0f172a; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
      html.light-mode .pqb-dfoot { background:#fff; border-top-color:#cbd5e1; }

      .pqb-tabs { display:flex; gap:4px; padding:8px 16px; border-bottom:1px solid #1e293b; background:#0d1424; overflow-x:auto; }
      html.light-mode .pqb-tabs { background:#f1f5f9; border-bottom-color:#cbd5e1; }
      .pqb-tab { height:32px; padding:0 12px; border-radius:8px; border:1px solid transparent; background:transparent; color:#94a3b8; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap; }
      .pqb-tab.is-active { background:#111c33; border-color:#0d9488; color:#5eead4; }
      html.light-mode .pqb-tab.is-active { background:#fff; border-color:#14b8a6; color:#0f766e; }

      .pqb-box { border:1px solid #1f2d45; background:#0f172a; border-radius:12px; padding:11px; }
      html.light-mode .pqb-box { background:#fff; border-color:#cbd5e1; }
      .pqb-opt-edit-card { border:1px solid #1e293b; background:#0b1120; border-radius:10px; padding:8px; display:flex; flex-direction:column; gap:6px; }
      html.light-mode .pqb-opt-edit-card { background:#f1f5f9; border-color:#cbd5e1; }
      .pqb-sample-pre { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:10.5px; line-height:1.55; white-space:pre-wrap; word-break:break-word; padding:10px; border-radius:10px; background:#070b14; border:1px solid #1e293b; color:#cbd5e1; max-height:220px; overflow:auto; }
      html.light-mode .pqb-sample-pre { background:#f1f5f9; border-color:#cbd5e1; color:#1e293b; }
      .pqb-rule-list { margin:0; padding-left:14px; display:flex; flex-direction:column; gap:4px; font-size:11.5px; line-height:1.55; color:#cbd5e1; }
      html.light-mode .pqb-rule-list { color:#334155; }
      .pqb-rule-list code { background:rgba(14,165,233,0.14); color:#7dd3fc; padding:1px 4px; border-radius:4px; font-size:10.5px; }
      .pqb-progress { height:6px; border-radius:999px; background:#1e293b; overflow:hidden; }
      .pqb-progress > div { height:100%; background:linear-gradient(90deg,#14b8a6,#8b5cf6); transition:width 200ms ease; }

      @keyframes pqbFadeIn { from { opacity:0; } to { opacity:1; } }
      @keyframes pqbPopIn { from { opacity:0; transform:translate3d(0,-6px,0) scale(0.985); } to { opacity:1; transform:translate3d(0,0,0) scale(1); } }
      @keyframes pqbSlideIn { from { opacity:0; transform:translate3d(24px,0,0); } to { opacity:1; transform:translate3d(0,0,0); } }
      html.shanto-mode .pqb-backdrop, html.shanto-mode .pqb-drawer, html.shanto-mode .pqb-modal, html.shanto-mode .pqb-more-menu, html.shanto-mode .pqb-popover { animation:none !important; }
      @media (prefers-reduced-motion:reduce) { .pqb-backdrop, .pqb-drawer, .pqb-modal, .pqb-more-menu, .pqb-popover { animation:none !important; } }
    `;
    document.head.appendChild(st);
  }

  function mountOfflineStatusPill() {
    if (document.getElementById('palla-offline-status-pill')) return;
    // Place inside #profile-modal footer slot so #sidebar stays strictly minimal!
    const host = document.getElementById('profile-modal-status-slot') || document.querySelector('#profile-modal .p-5.overflow-y-auto');
    if (!host) return;
    const pill = document.createElement('div');
    pill.id = 'palla-offline-status-pill';
    pill.setAttribute('data-ready', window.PallaStore?.isReady() ? '1' : '0');
    const st = window.PallaStore ? window.PallaStore.getStatus() : { done: 0, total: 0, ready: false };
    const txt = document.createElement('span');
    txt.id = 'palla-offline-status-txt';
    txt.textContent = st.ready && st.total > 0 ? `অফলাইন প্রস্তুত: ${st.done}/${st.total}` : (st.total > 0 ? `প্রস্তুত হচ্ছে: ${st.done}/${st.total}` : 'অফলাইন রেডি');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.title = 'ক্যাশ রিফ্রেশ';
    btn.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer;font-size:12px;padding:0 2px;line-height:1;';
    btn.textContent = '↻';
    btn.addEventListener('click', () => { if (window.PallaStore?.refreshCache) window.PallaStore.refreshCache(); });
    pill.appendChild(txt); pill.appendChild(btn);
    host.appendChild(pill);
  }

  const FILTER_PRESETS_KEY = 'palla_qb_filter_presets_v1';
  const FORMAT_LBL = { mcq4: 'MCQ ৪ অপশন', mcq5: 'MCQ ৫ অপশন', written: 'লিখিত' };
  const STATUS_LBL = { published: 'প্রকাশিত', needsReview: 'রিভিউ', draft: 'ড্রাফট' };

  function loadFilterPresets() {
    try {
      const a = JSON.parse(localStorage.getItem(FILTER_PRESETS_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function saveFilterPresets(list) {
    try { localStorage.setItem(FILTER_PRESETS_KEY, JSON.stringify((list || []).slice(0, 12))); } catch (e) {}
  }
  function serializeFilterState() {
    return {
      subjects: Array.from(ui.subjects),
      papers: Array.from(ui.papers),
      chapters: Array.from(ui.chapters),
      subtopics: Array.from(ui.subtopics),
      exams: Array.from(ui.exams),
      years: Array.from(ui.years),
      formats: Array.from(ui.formats),
      qTypes: Array.from(ui.qTypes),
      statuses: Array.from(ui.statuses),
      includeCrossTopic: Boolean(ui.includeCrossTopic),
      hasSvg: Boolean(ui.hasSvg),
      hasOptImg: Boolean(ui.hasOptImg),
      hasAlt: Boolean(ui.hasAlt),
      hasTwist: Boolean(ui.hasTwist),
      search: String(ui.search || '')
    };
  }
  function applyPresetObject(p) {
    if (!p) return;
    ui.subjects = new Set(p.subjects || []);
    ui.papers = new Set(p.papers || []);
    ui.chapters = new Set(p.chapters || []);
    ui.subtopics = new Set(p.subtopics || []);
    ui.exams = new Set(p.exams || []);
    ui.years = new Set(p.years || []);
    ui.formats = new Set(p.formats || []);
    ui.qTypes = new Set(p.qTypes || []);
    ui.statuses = new Set(p.statuses || []);
    ui.includeCrossTopic = Boolean(p.includeCrossTopic);
    ui.hasSvg = Boolean(p.hasSvg);
    ui.hasOptImg = Boolean(p.hasOptImg);
    ui.hasAlt = Boolean(p.hasAlt);
    ui.hasTwist = Boolean(p.hasTwist);
    if (typeof p.search === 'string') ui.search = p.search;
    syncLegacyFilterAliases();
    ui.page = 1;
    refreshView();
  }
  function syncLegacyFilterAliases() {
    ui.subject = ui.subjects.size === 1 ? Array.from(ui.subjects)[0] : 'all';
    ui.paper = ui.papers.size === 1 ? Array.from(ui.papers)[0] : 'all';
    ui.chapter = ui.chapters.size === 1 ? Array.from(ui.chapters)[0] : 'all';
    ui.subtopic = ui.subtopics.size === 1 ? Array.from(ui.subtopics)[0] : 'all';
    ui.exam = ui.exams.size === 1 ? Array.from(ui.exams)[0] : 'all';
    ui.year = ui.years.size === 1 ? Array.from(ui.years)[0] : 'all';
    ui.qType = ui.qTypes.size === 1 ? Array.from(ui.qTypes)[0] : 'all';
    ui.kindFilter = ui.formats.size === 1 ? Array.from(ui.formats)[0] : 'all';
    ui.status = ui.statuses.size === 1 ? Array.from(ui.statuses)[0] : 'all';
  }
  function getFormatCode(q) {
    if (q.type === 'written') return 'written';
    return (q.options || []).length === 5 ? 'mcq5' : 'mcq4';
  }

  /* ---- STRICT Primary-Subject Matching (Multi-Select OR within facet, AND across facets!) ---- */
  function topicMatchSubjects(topics, subjSet) {
    if (!subjSet || subjSet.size === 0) return true;
    if (subjSet.has('__untagged__') && topics.length === 0) return true;
    if (!topics.length) return false;
    if (ui.includeCrossTopic) return topics.some((t) => subjSet.has(t.subject));
    return subjSet.has(topics[0].subject);
  }
  function getScopedTopics(topics, subjSet) {
    if (!subjSet || subjSet.size === 0 || (subjSet.size === 1 && subjSet.has('__untagged__'))) return topics;
    return ui.includeCrossTopic ? topics.filter((t) => subjSet.has(t.subject)) : (topics[0] ? [topics[0]] : []);
  }
  function matchesExcluding(raw, excludeKey) {
    const q = getNorm(raw);
    const topics = getNormTopics(q);
    if (excludeKey !== 'subjects' && !topicMatchSubjects(topics, ui.subjects)) return false;
    const scope = excludeKey === 'subjects' ? topics : getScopedTopics(topics, ui.subjects);
    if (excludeKey !== 'papers' && ui.papers.size > 0 && !scope.some((t) => ui.papers.has(t.paper))) return false;
    if (excludeKey !== 'chapters' && ui.chapters.size > 0 && !scope.some((t) => (ui.papers.size === 0 || ui.papers.has(t.paper)) && ui.chapters.has(t.chapter))) return false;
    if (excludeKey !== 'subtopics' && ui.subtopics.size > 0 && !scope.some((t) => (ui.papers.size === 0 || ui.papers.has(t.paper)) && (ui.chapters.size === 0 || ui.chapters.has(t.chapter)) && ui.subtopics.has(t.subtopic))) return false;
    if (excludeKey !== 'exams' && ui.exams.size > 0 && !(q.exams || []).some((ex) => ui.exams.has(ex.institution))) return false;
    if (excludeKey !== 'years' && ui.years.size > 0 && !(q.exams || []).some((ex) => ui.years.has(ex.year))) return false;
    if (excludeKey !== 'qTypes' && ui.qTypes.size > 0 && !(q.questionTypes || []).some((tp) => ui.qTypes.has(tp))) return false;
    if (excludeKey !== 'formats' && ui.formats.size > 0 && !ui.formats.has(getFormatCode(q))) return false;
    if (excludeKey !== 'statuses' && ui.statuses.size > 0 && !ui.statuses.has(q.status)) return false;
    if (ui.hasSvg && !((q.questionMedia && (q.questionMedia.svg || q.questionMedia.imageUrl)) || (q.explanationMedia && (q.explanationMedia.svg || q.explanationMedia.imageUrl)))) return false;
    if (ui.hasOptImg && !(q.options || []).some((o) => o && o.media && (o.media.svg || o.media.imageUrl))) return false;
    if (ui.hasAlt && !(q.alternatives && q.alternatives.length)) return false;
    if (ui.formulaFilterIds && ui.formulaFilterIds.size > 0 && !ui.formulaFilterIds.has(raw.id || q.id)) return false;
    if (ui.hasTwist && !(q.twists && q.twists.length)) return false;
    if (ui.quickQueue && ui.quickQueue !== 'all') {
      const id = raw.id || q.id;
      const marked = ui.revealedOpts.has(id);
      if (ui.quickQueue === 'unanswered' && marked) return false;
      if (ui.quickQueue === 'wrong' && !(marked && Number.isInteger(q.correctIndex) && ui.revealedOpts.get(id) !== q.correctIndex)) return false;
      if (ui.quickQueue === 'bookmarked' && !ui.bookmarks.has(id)) return false;
      if (ui.quickQueue === 'hasGraph' || ui.quickQueue === 'hasFormula' || ui.quickQueue === 'hasFlow') {
        const cv = window.PallaCrossVault?.getLinksForQuestion?.(q);
        if (ui.quickQueue === 'hasGraph' && !((cv && cv.graphIds.length) || q.questionMedia?.svg || q.explanationMedia?.svg)) return false;
        if (ui.quickQueue === 'hasFormula' && !((cv && cv.formulaIds.length) || (q.formulas && q.formulas.length))) return false;
        if (ui.quickQueue === 'hasFlow' && !(cv && cv.flowchartIds.length)) return false;
      }
    }
    const term = ui.search.trim().toLowerCase();
    if (term) {
      const hay = [q.stem || '', q.reference || '', topics.map((t) => t.canonicalPath).join(' '), (q.exams || []).map((e) => `${e.institution} ${e.year} ${e.label}`).join(' '), (q.concepts || []).join(' '), (q.formulas || []).join(' '), (q.options || []).map((o) => o.text || '').join(' ')].join(' ').toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  }

  /* ---- Disjunctive Cross-Filtered Facet Counts (Airbnb / Stripe Standard!) ---- */
  function computeFacets(items) {
    const allSubjs = new Set(), allPapers = new Set(), allChapters = new Set(), allSubtopics = new Set();
    const allExams = new Set(), allYears = new Set(), allTypes = new Set();
    const subjCounts = new Map(), paperCounts = new Map(), chapterCounts = new Map(), subtopicCounts = new Map();
    const examCounts = new Map(), yearCounts = new Map(), formatCounts = new Map([['mcq4', 0], ['mcq5', 0], ['written', 0]]);
    const typeCounts = new Map(), statusCounts = new Map([['published', 0], ['needsReview', 0], ['draft', 0]]);
    let untaggedCount = 0;

    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      const q = getNorm(raw);
      const topics = getNormTopics(q);
      if (!topics.length) untaggedCount++;
      topics.forEach((t) => {
        if (t.subject) allSubjs.add(t.subject);
        if (t.paper) allPapers.add(t.paper);
        if (t.chapter) allChapters.add(t.chapter);
        if (t.subtopic) allSubtopics.add(t.subtopic);
      });
      (q.exams || []).forEach((ex) => { if (ex.institution) allExams.add(ex.institution); if (ex.year) allYears.add(ex.year); });
      (q.questionTypes || []).forEach((tp) => { if (tp) allTypes.add(tp); });

      if (matchesExcluding(raw, 'subjects')) {
        const list = ui.includeCrossTopic ? Array.from(new Set(topics.map((t) => t.subject).filter(Boolean))) : (topics[0]?.subject ? [topics[0].subject] : []);
        list.forEach((s) => subjCounts.set(s, (subjCounts.get(s) || 0) + 1));
      }
      if (matchesExcluding(raw, 'papers')) {
        const sp = new Set();
        getScopedTopics(topics, ui.subjects).forEach((t) => { if (t.paper && !sp.has(t.paper)) { sp.add(t.paper); paperCounts.set(t.paper, (paperCounts.get(t.paper) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'chapters')) {
        const sc = new Set();
        getScopedTopics(topics, ui.subjects).forEach((t) => { if ((ui.papers.size === 0 || ui.papers.has(t.paper)) && t.chapter && !sc.has(t.chapter)) { sc.add(t.chapter); chapterCounts.set(t.chapter, (chapterCounts.get(t.chapter) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'subtopics')) {
        const ss = new Set();
        getScopedTopics(topics, ui.subjects).forEach((t) => { if ((ui.papers.size === 0 || ui.papers.has(t.paper)) && (ui.chapters.size === 0 || ui.chapters.has(t.chapter)) && t.subtopic && !ss.has(t.subtopic)) { ss.add(t.subtopic); subtopicCounts.set(t.subtopic, (subtopicCounts.get(t.subtopic) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'exams')) {
        const se = new Set();
        (q.exams || []).forEach((ex) => { if (ex.institution && !se.has(ex.institution)) { se.add(ex.institution); examCounts.set(ex.institution, (examCounts.get(ex.institution) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'years')) {
        const sy = new Set();
        (q.exams || []).forEach((ex) => { if (ex.year && !sy.has(ex.year)) { sy.add(ex.year); yearCounts.set(ex.year, (yearCounts.get(ex.year) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'formats')) {
        const fc = getFormatCode(q);
        formatCounts.set(fc, (formatCounts.get(fc) || 0) + 1);
      }
      if (matchesExcluding(raw, 'qTypes')) {
        const st = new Set();
        (q.questionTypes || []).forEach((tp) => { if (tp && !st.has(tp)) { st.add(tp); typeCounts.set(tp, (typeCounts.get(tp) || 0) + 1); } });
      }
      if (matchesExcluding(raw, 'statuses')) {
        statusCounts.set(q.status, (statusCounts.get(q.status) || 0) + 1);
      }
    }

    // Include any known values with 0 count so multi-select users never lose visibility
    allSubjs.forEach((k) => { if (!subjCounts.has(k)) subjCounts.set(k, 0); });
    allPapers.forEach((k) => { if (!paperCounts.has(k)) paperCounts.set(k, 0); });
    allExams.forEach((k) => { if (!examCounts.has(k)) examCounts.set(k, 0); });
    allYears.forEach((k) => { if (!yearCounts.has(k)) yearCounts.set(k, 0); });
    allTypes.forEach((k) => { if (!typeCounts.has(k)) typeCounts.set(k, 0); });

    const byCnt = (m) => Array.from(m.entries()).sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]));
    return {
      subjEntries: byCnt(subjCounts),
      paperEntries: Array.from(paperCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      chapterEntries: byCnt(chapterCounts),
      subtopicEntries: byCnt(subtopicCounts),
      examEntries: byCnt(examCounts),
      yearEntries: Array.from(yearCounts.entries()).sort((a, b) => b[0].localeCompare(a[0])),
      years: Array.from(allYears).sort().reverse(),
      formatEntries: [['mcq4', formatCounts.get('mcq4') || 0], ['mcq5', formatCounts.get('mcq5') || 0], ['written', formatCounts.get('written') || 0]],
      typeEntries: byCnt(typeCounts),
      types: Array.from(allTypes).sort(),
      statusEntries: [['published', statusCounts.get('published') || 0], ['needsReview', statusCounts.get('needsReview') || 0], ['draft', statusCounts.get('draft') || 0]],
      untaggedCount
    };
  }

  function applyFilters(allItems) {
    return allItems.filter((raw) => matchesExcluding(raw, ''));
  }

  function getActiveFilterCount() {
    return ui.subjects.size + ui.papers.size + ui.chapters.size + ui.subtopics.size +
      ui.exams.size + ui.years.size + ui.formats.size + ui.qTypes.size + ui.statuses.size +
      (ui.includeCrossTopic ? 1 : 0) + (ui.hasSvg ? 1 : 0) + (ui.hasOptImg ? 1 : 0) +
      (ui.hasAlt ? 1 : 0) + (ui.hasTwist ? 1 : 0);
  }
  function hasActiveFilters() {
    return Boolean(ui.search.trim() || getActiveFilterCount() > 0);
  }
  function resetFilters() {
    ui.search = '';
    ui.subjects.clear(); ui.papers.clear(); ui.chapters.clear(); ui.subtopics.clear();
    ui.exams.clear(); ui.years.clear(); ui.formats.clear(); ui.qTypes.clear(); ui.statuses.clear();
    ui.includeCrossTopic = false; ui.hasSvg = false; ui.hasOptImg = false;
    ui.hasAlt = false; ui.hasTwist = false; ui.page = 1;
    syncLegacyFilterAliases();
    refreshView();
  }

  /* ---- Render Modern Filter 3.0 Command Bar + Conditional Token Strip ---- */
  function renderStickyBar(facets, filtered) {
    const bar = document.getElementById('palla-qb-sticky-bar');
    if (!bar) return;
    const selIds = getSelectedIds();
    const selCount = selIds.size;

    const cleanChipLbl = (rawVal) => {
      const s = String(rawVal || '').trim();
      if (!s || /^https?:\/\//i.test(s)) return 'ফিল্টার';
      const parts = s.split(/\s*[>›/]\s*/).filter(Boolean);
      const last = parts.length ? parts[parts.length - 1] : s;
      return last.length > 24 ? last.slice(0, 22) + '…' : last;
    };
    const chips = [];
    ui.subjects.forEach((v) => chips.push({ group: 'subjects', v, l: v === '__untagged__' ? 'টপিক নেই' : cleanChipLbl(v), cls: '' }));
    ui.papers.forEach((v) => chips.push({ group: 'papers', v, l: cleanChipLbl(v), cls: '' }));
    ui.chapters.forEach((v) => chips.push({ group: 'chapters', v, l: cleanChipLbl(v), cls: '' }));
    ui.subtopics.forEach((v) => chips.push({ group: 'subtopics', v, l: cleanChipLbl(v), cls: '' }));
    ui.exams.forEach((v) => chips.push({ group: 'exams', v, l: cleanChipLbl(v), cls: 'pqb-chip-ex' }));
    ui.years.forEach((v) => chips.push({ group: 'years', v, l: cleanChipLbl(v), cls: 'pqb-chip-yr' }));
    ui.formats.forEach((v) => chips.push({ group: 'formats', v, l: cleanChipLbl(FORMAT_LBL[v] || v), cls: 'pqb-chip-fmt' }));
    ui.qTypes.forEach((v) => chips.push({ group: 'qTypes', v, l: v, cls: '' }));
    ui.statuses.forEach((v) => chips.push({ group: 'statuses', v, l: STATUS_LBL[v] || v, cls: '' }));
    if (ui.includeCrossTopic) chips.push({ group: 'flag', v: 'includeCrossTopic', l: 'ক্রস-টপিক', cls: 'pqb-chip-yr' });
    if (ui.hasSvg) chips.push({ group: 'flag', v: 'hasSvg', l: 'SVG আছে', cls: 'pqb-chip-fmt' });
    if (ui.hasOptImg) chips.push({ group: 'flag', v: 'hasOptImg', l: 'অপশন চিত্র', cls: 'pqb-chip-fmt' });
    if (ui.hasAlt) chips.push({ group: 'flag', v: 'hasAlt', l: 'বিকল্প', cls: '' });
    if (ui.hasTwist) chips.push({ group: 'flag', v: 'hasTwist', l: 'টুইস্ট', cls: '' });

    // Non-blocking background diagnostic check (NEVER run JSON.stringify across 2,425 Qs on click path!)
    const diagSig = `${ui.allItems.length}_${ui.allItems[0]?.id || ''}_${ui.allItems[ui.allItems.length - 1]?.id || ''}`;
    if (ui._diagSig !== diagSig) {
      ui._diagSig = diagSig;
      ui._diagCache = ui._diagCache || { bleedCount: 0, rawHeaderCount: 0, spoilerMediaCount: 0, ansMismatchCount: 0 };
      const runDiag = () => {
        if (ui._diagSig !== diagSig || !E) return;
        try {
          ui._diagCache = E.diagnoseCorruptedQuestions(ui.allItems);
          const wt = ui._diagCache.bleedCount + ui._diagCache.rawHeaderCount + ui._diagCache.spoilerMediaCount + (ui._diagCache.ansMismatchCount || 0);
          const btn = document.getElementById('pqb-open-diag-inline');
          if (btn) btn.textContent = wt > 0 ? `ডায়াগনস্টিক (${bn(wt)})` : 'ডায়াগনস্টিক';
        } catch (e) {}
      };
      if (typeof requestIdleCallback === 'function') setTimeout(() => requestIdleCallback(runDiag, { timeout: 2500 }), 1800);
      else setTimeout(runDiag, 1800);
    }
    const diag = ui._diagCache || { bleedCount: 0, rawHeaderCount: 0, spoilerMediaCount: 0, ansMismatchCount: 0 };
    const warnTotal = diag.bleedCount + diag.rawHeaderCount + diag.spoilerMediaCount + (diag.ansMismatchCount || 0);
    const totalActive = getActiveFilterCount();
    const pSize = ui.pageSize > 0 ? ui.pageSize : Math.max(1, filtered.length);
    const pageSlice = filtered.slice((ui.page - 1) * pSize, ui.page * pSize);
    const allPageSelected = pageSlice.length > 0 && pageSlice.every((q) => selIds.has(q.id));

    const mkPill = (key, label, count, clsExtra) => `
      <button type="button" class="pqb-facet-pill ${clsExtra || ''} ${count > 0 ? 'is-active' : ''}" data-pqb-ms-btn="${key}">
        <span>${label}</span>${count > 0 ? `<span class="pqb-facet-badge">${bn(count)}</span>` : ''}<span class="pqb-facet-chev">▾</span>
      </button>`;

    const qLblMap = { all: 'সব প্রশ্ন', unanswered: 'অনুত্তরিত', wrong: 'ভুল', bookmarked: 'বুকমার্ক', hasGraph: 'গ্রাফযুক্ত', hasFormula: 'সূত্রযুক্ত', hasFlow: 'ফ্লোচার্টযুক্ত' };
    const targetTotalMeta = Number((window.__PALLA_DEFAULT_QBANK_META__ && window.__PALLA_DEFAULT_QBANK_META__.total) || 2425);
    const missingBuiltin = ui.allItems.length < targetTotalMeta && Boolean(window.__PALLA_DEFAULT_QBANK_URL__);
    const isClearedFlag = Boolean(getApi()?.isUserCleared?.());
    const hasSmallAdmin = Boolean(getApi()?.hasStaleSmallAdmin?.());
    const missingHint = isClearedFlag ? 'আগে মুছে ফেলা হয়েছিল' : (hasSmallAdmin ? 'পুরোনো ছোট ডিফল্ট সেট' : 'অটো-সিঙ্ক বাকি');
    bar.innerHTML = `
      ${missingBuiltin ? `
      <div class="pqb-health-banner" id="pqb-missing-all-banner" style="background:rgba(16,185,129,0.12);border-color:rgba(45,212,191,0.45);color:#ccfbf1;">
        <span>বর্তমানে <strong>${bn(ui.allItems.length)}</strong>টি প্রশ্ন লোড আছে (মোট <strong>${bn(targetTotalMeta)}</strong>টি বিল্ট-ইন প্রশ্ন উপলব্ধ · ${esc(missingHint)})।</span>
        <button type="button" id="pqb-load-all-1420-btn" class="pqb-btn pqb-btn-exam">▶ সব ${bn(targetTotalMeta)}টি লোড করো</button>
      </div>` : ''}
      ${warnTotal > 0 ? `
      <div class="pqb-health-banner">
        <span>⚠ পুরোনো ফরম্যাটের <strong>${bn(warnTotal)}</strong>টি অসঙ্গতি (bleed/স্পয়লার) শনাক্ত হয়েছে।</span>
        <button type="button" id="pqb-open-diag-inline" class="pqb-btn pqb-btn-amber">ডায়াগনস্টিক ও ব্যাকআপ মেরামত</button>
      </div>` : ''}

      <div class="pqb-line2-row">
        <div class="pqb-line2-left">
          <div class="pqb-search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="pqb-ui-search" type="search" class="pqb-inp pqb-search-inp" placeholder="${window.innerWidth <= 640 ? 'খুঁজো...' : 'খুঁজো... (প্রেস /)'}" value="${esc(ui.search)}" />
          </div>
          ${mkPill('papers', 'পত্র', ui.papers.size, 'pqb-desk-only')}
          ${mkPill('chapters', 'অধ্যায়', ui.chapters.size, 'pqb-desk-only')}
          ${mkPill('exams', 'পরীক্ষা', ui.exams.size, 'pqb-desk-only')}
          ${mkPill('years', 'সাল', ui.years.size, 'pqb-desk-only')}
          <button id="pqb-queue-menu-btn" type="button" class="pqb-facet-pill ${ui.quickQueue !== 'all' || ui.repracticeMode ? 'is-active' : ''}" title="কুইক প্র্যাকটিস ফিল্টার">
            <span>${esc(ui.repracticeMode ? 'রি-প্র্যাকটিস' : (qLblMap[ui.quickQueue] || 'সব'))}</span><span class="pqb-facet-chev">▾</span>
          </button>
          <button id="pqb-more-filter-btn" type="button" class="pqb-btn ${totalActive ? 'is-on' : ''}">ফিল্টার${totalActive ? ` (${bn(totalActive)})` : ''}</button>
          ${hasActiveFilters() || chips.length > 0 || ui.quickQueue !== 'all' ? `<button id="pqb-reset-filter-btn" type="button" class="pqb-btn pqb-btn-danger" title="সব ফিল্টার রিসেট (${bn(filtered.length)}টি দেখাচ্ছে)">${bn(filtered.length)}</button>` : ''}
          ${ui.formulaFilterIds ? `<button type="button" id="pqb-formula-ret-pill" class="pqb-btn is-on">← সূত্রে ফেরো</button>` : ''}
          <label id="pqb-select-page-lbl" class="pqb-btn" style="cursor:pointer;" title="এই পেজের সব নির্বাচন">
            <input id="pqb-select-page-chk" type="checkbox" ${allPageSelected ? 'checked' : ''} style="accent-color:#10b981;margin:0;" />
            <span>সব</span>
          </label>
        </div>
        <div class="pqb-line2-right">
          <span class="pqb-acc-pill tabular-nums pqb-desk-only" id="pqb-live-acc-pill" style="height:26px;font-size:10.5px;"></span>
          <button id="pqb-toggle-ans-btn" type="button" class="pqb-btn ${ui.showAnswers ? 'is-on' : ''}">${ui.showAnswers ? 'উত্তর' : 'লুকানো'}</button>
          <button id="pqb-toggle-exp-btn" type="button" class="pqb-btn ${ui.showExplanations ? 'is-on' : ''}">ব্যাখ্যা</button>
          <select id="pqb-pagesize-sel" class="pqb-sel" style="height:29px;font-size:11px;padding:0 5px;max-width:78px;" title="প্রতি পেজে প্রশ্ন">
            <option value="20" ${ui.pageSize === 20 ? 'selected' : ''}>20/পেজ</option>
            <option value="50" ${ui.pageSize === 50 ? 'selected' : ''}>50/পেজ</option>
            <option value="0" ${ui.pageSize === 0 ? 'selected' : ''}>সব (${bn(filtered.length)})</option>
          </select>
          <button id="pqb-toggle-cols-btn" type="button" class="pqb-btn" title="১/২ কলাম">${ui.cols === 2 ? '⊞ ২' : '☰ ১'}</button>
          <button id="pqb-exam-settings-btn" type="button" class="pqb-btn" title="পরীক্ষার সেটিংস">⚙</button>
          <button id="pqb-launch-self-btn" type="button" class="pqb-btn pqb-btn-exam">${selCount > 0 ? `▶ সেলফ (${bn(selCount)})` : '▶ সেলফ পরীক্ষা'}</button>
          <button id="pqb-launch-room-btn" type="button" class="pqb-btn pqb-btn-room">${selCount > 0 ? `লাইভ রুম (${bn(selCount)})` : 'লাইভ রুম'}</button>
        </div>
      </div>

      ${selCount > 0 ? `
      <div class="pqb-bulk-bar">
        <strong>${bn(selCount)}টি নির্বাচিত</strong>
        <button type="button" id="pqb-bulk-self-btn" class="pqb-btn pqb-btn-exam">▶ সেলফ পরীক্ষা (${bn(selCount)})</button>
        <button type="button" id="pqb-bulk-room-btn" class="pqb-btn pqb-btn-room">⚔ লাইভ রুম (${bn(selCount)})</button>
        <button type="button" id="pqb-clear-sel-chip" class="pqb-btn">বাতিল</button>
        <button type="button" id="pqb-bulk-draft-btn" class="pqb-btn pqb-btn-violet">+ ড্রাফটে</button>
        <button type="button" id="pqb-bulk-del-btn" class="pqb-btn pqb-btn-danger">ডিলিট</button>
      </div>` : ''}
    `;

    // Mount Segmented Subject Pill Strip inside Line 1 (#pqb-subj-tabs-mount) with GPU sliding glider!
    const tabsMount = document.getElementById('pqb-subj-tabs-mount');
    if (tabsMount) {
      const totalBadge = document.getElementById('qbank-total-badge');
      if (totalBadge) totalBadge.textContent = bn(ui.allItems.length);
      tabsMount.innerHTML = `
        <div class="pqb-subj-pills" role="tablist" aria-label="বিষয় দ্রুত বাছাই">
          <span class="pqb-subj-glider" id="pqb-subj-glider" aria-hidden="true"></span>
          <button type="button" class="pqb-subj-pill ${ui.subjects.size === 0 ? 'is-active' : ''}" data-pqb-subj-pill="all" style="--pill-accent:#2dd4bf;">
            সব <span class="pqb-cnt">(${bn(ui.allItems.length)})</span>
          </button>
          ${facets.subjEntries.map(([s, c]) => `
            <button type="button" class="pqb-subj-pill ${ui.subjects.has(s) ? 'is-active' : ''}" data-pqb-subj-pill="${esc(s)}" style="--pill-accent:${SUBJ_ACCENT[s] || '#38bdf8'};">
              <span class="pqb-subj-dot"></span>${esc(s)} <span class="pqb-cnt">(${bn(c)})</span>
            </button>`).join('')}
          ${facets.untaggedCount > 0 ? `<button type="button" class="pqb-subj-pill ${ui.subjects.has('__untagged__') ? 'is-active' : ''}" data-pqb-subj-pill="__untagged__" style="--pill-accent:#94a3b8;">টপিক নেই <span class="pqb-cnt">(${bn(facets.untaggedCount)})</span></button>` : ''}
        </div>`;
      const positionGlider = () => {
        const glider = document.getElementById('pqb-subj-glider');
        const active = tabsMount.querySelector('.pqb-subj-pill.is-active');
        if (!glider || !active) return;
        const color = getComputedStyle(active).getPropertyValue('--pill-accent').trim() || '#2dd4bf';
        glider.style.setProperty('--glider-accent', color);
        glider.style.width = `${Math.round(active.offsetWidth)}px`;
        glider.style.transform = `translate3d(${Math.round(active.offsetLeft - 2)}px, 0, 0)`;
      };
      requestAnimationFrame(positionGlider);
      tabsMount.querySelectorAll('[data-pqb-subj-pill]').forEach((b) => {
        b.addEventListener('click', (ev) => {
          const val = b.dataset.pqbSubjPill || 'all';
          if (val === 'all') {
            ui.subjects.clear();
          } else if (ev.shiftKey || ev.ctrlKey || ev.metaKey) {
            if (ui.subjects.has(val)) ui.subjects.delete(val);
            else ui.subjects.add(val);
          } else {
            ui.subjects.clear();
            ui.subjects.add(val);
          }
          ui.papers.clear(); ui.chapters.clear(); ui.subtopics.clear(); ui.page = 1;
          syncLegacyFilterAliases();
          refreshView();
        });
      });
    }

    document.getElementById('pqb-open-diag-inline')?.addEventListener('click', openDiagnosticModal);
    const searchEl = document.getElementById('pqb-ui-search');
    if (searchEl) {
      let tid = 0;
      searchEl.addEventListener('input', (e) => {
        ui.search = e.target.value || ''; ui.page = 1;
        clearTimeout(tid);
        tid = setTimeout(() => refreshView({ keepFocusSearch: true, caret: searchEl.selectionStart }), 110);
      });
    }
    bar.querySelectorAll('[data-pqb-ms-btn]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMultiFacetPopover(btn, btn.dataset.pqbMsBtn, facets);
      });
    });
    bar.querySelectorAll('[data-pqb-rmgroup]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = b.dataset.pqbRmgroup, v = b.dataset.pqbRmval;
        if (g === 'flag') ui[v] = false;
        else if (ui[g] instanceof Set) ui[g].delete(v);
        syncLegacyFilterAliases();
        ui.page = 1;
        refreshView();
      });
    });
    document.getElementById('pqb-clear-all-chips')?.addEventListener('click', resetFilters);
    document.getElementById('pqb-save-preset-inline')?.addEventListener('click', () => {
      const defName = chips.slice(0, 2).map((c) => c.l).join(' + ') || 'কাস্টম ফিল্টার';
      const name = typeof window.prompt === 'function' ? window.prompt('এই ফিল্টার প্রিসেটের নাম দাও:', defName) : defName;
      if (!name || !name.trim()) return;
      const list = loadFilterPresets();
      list.unshift({ id: 'fp_' + Date.now(), name: name.trim().slice(0, 32), state: serializeFilterState() });
      saveFilterPresets(list);
      toast(`⭐ "${name.trim()}" প্রিসেট সেভ হয়েছে!`, 'success');
    });

    document.getElementById('pqb-pagesize-sel')?.addEventListener('change', (e) => {
      ui.pageSize = Number(e.target.value || 0); ui.page = 1; refreshView();
    });
    document.getElementById('pqb-reset-filter-btn')?.addEventListener('click', resetFilters);
    document.getElementById('pqb-more-filter-btn')?.addEventListener('click', (e) => openFilterSheet(e.currentTarget));
    document.getElementById('pqb-exam-settings-btn')?.addEventListener('click', (e) => openExamSettingsPopover(e.currentTarget));
    document.getElementById('pqb-toggle-ans-btn')?.addEventListener('click', () => {
      ui.showAnswers = !ui.showAnswers;
      if (!ui.showAnswers) {
        ui.revealedOpts.clear();
      } else if (ui.repracticeMode) {
        ui.repracticeMode = false;
        savePracticeState();
      }
      refreshView();
      if (typeof window.PallaQuickDock?.sync === 'function') window.PallaQuickDock.sync();
    });
    document.getElementById('pqb-toggle-exp-btn')?.addEventListener('click', () => {
      ui.showExplanations = !ui.showExplanations;
      if (ui.showExplanations) pageSlice.forEach((q) => ui.openFooters.add(q.id));
      else ui.openFooters.clear();
      refreshView();
    });
    document.getElementById('pqb-toggle-cols-btn')?.addEventListener('click', () => { ui.cols = ui.cols === 2 ? 1 : 2; refreshView(); });
    bar.querySelectorAll('[data-pqb-queue]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.quickQueue = b.dataset.pqbQueue || 'all';
        ui.page = 1;
        refreshView();
      });
    });
    document.getElementById('pqb-queue-menu-btn')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const anchor = ev.currentTarget;
      closePopovers();
      const pop = document.createElement('div');
      pop.className = 'pqb-popover';
      pop.style.minWidth = '210px';
      const qOpts = [
        ['all', 'সব প্রশ্ন'],
        ['unanswered', 'অনুত্তরিত'],
        ['wrong', 'ভুল উত্তর'],
        ['bookmarked', 'বুকমার্ক'],
        ['hasGraph', 'গ্রাফযুক্ত'],
        ['hasFormula', 'সূত্রযুক্ত'],
        ['hasFlow', 'ফ্লোচার্টযুক্ত']
      ];
      pop.innerHTML = `<div style="display:flex;flex-direction:column;gap:4px;">
        <strong style="font-size:11.5px;opacity:.8;padding:0 2px 3px;">দ্রুত প্র্যাকটিস ফিল্টার</strong>
        ${qOpts.map(([k, lbl]) => `<button type="button" class="pqb-btn ${ui.quickQueue === k && !ui.repracticeMode ? 'is-on' : ''}" data-pqb-qpick="${k}" style="justify-content:flex-start;min-height:32px;">${lbl}</button>`).join('')}
        <button type="button" class="pqb-btn ${ui.repracticeMode ? 'is-on' : ''}" data-pqb-qpick="__repractice__" style="justify-content:flex-start;min-height:32px;">↻ রি-প্র্যাকটিস মোড</button>
      </div>`;
      document.body.appendChild(pop);
      placePopover(pop, anchor);
      pop.querySelectorAll('[data-pqb-qpick]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.pqbQpick;
        closePopovers();
        if (k === '__repractice__') {
          ui.repracticeMode = !ui.repracticeMode;
          ui.showAnswers = !ui.repracticeMode;
          savePracticeState();
        } else {
          ui.quickQueue = k;
        }
        ui.page = 1;
        refreshView();
      }));
    });
    document.getElementById('pqb-repractice-btn')?.addEventListener('click', () => {
      ui.repracticeMode = !ui.repracticeMode;
      ui.showAnswers = !ui.repracticeMode;
      savePracticeState();
      refreshView();
      toast(ui.repracticeMode ? 'রি-প্র্যাকটিস মোড চালু — উত্তর লুকানো!' : 'স্বাভাবিক উত্তর প্রদর্শন মোড চালু', 'info');
    });
    updateLiveAccuracyUI();
    const qbankResetMarksBtn = document.getElementById('qbank-reset-marks-btn');
    if (qbankResetMarksBtn && !qbankResetMarksBtn.dataset.pallaResetBound) {
      qbankResetMarksBtn.dataset.pallaResetBound = '1';
      qbankResetMarksBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openResetMarksPopover(qbankResetMarksBtn);
      });
    }
    document.getElementById('pqb-select-page-chk')?.addEventListener('change', (e) => {
      const ids = getSelectedIds();
      pageSlice.forEach((q) => { if (e.target.checked) ids.add(q.id); else ids.delete(q.id); });
      refreshView();
    });
    document.getElementById('pqb-load-all-1420-btn')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      if (btn) { btn.disabled = true; btn.textContent = 'লোড হচ্ছে…'; }
      try { localStorage.removeItem('qc3x_qbank_user_cleared_v1'); } catch (e) {}
      const ok = await getApi()?.applyDefaultBank?.({ forceBuiltin: true, mergeExisting: true, silent: false });
      if (!ok && btn) { btn.disabled = false; btn.textContent = 'আবার চেষ্টা করো'; }
      else refreshView();
    });
    document.getElementById('pqb-clear-sel-chip')?.addEventListener('click', () => { getSelectedIds().clear(); refreshView(); });
    document.getElementById('pqb-bulk-draft-btn')?.addEventListener('click', () => {
      let cnt = 0; getSelectedIds().forEach((id) => { if (getApi()?.toDraftById?.(id)) cnt++; });
      toast(`${bn(cnt)}টি প্রশ্ন ড্রাফটে যোগ হয়েছে!`, 'success');
    });
    document.getElementById('pqb-bulk-del-btn')?.addEventListener('click', () => {
      const ids = Array.from(getSelectedIds());
      if (!ids.length) return;
      const run = () => { const d = getApi()?.deleteMany?.(ids) || 0; toast(`${bn(d)}টি প্রশ্ন মুছে ফেলা হয়েছে।`, 'info'); };
      if (typeof window.showConfirmDialog === 'function') window.showConfirmDialog('নির্বাচিত প্রশ্ন মুছুন', `${bn(ids.length)}টি প্রশ্ন মুছবেন?`, run);
      else run();
    });
    document.getElementById('pqb-clear-formula-filter')?.addEventListener('click', () => {
      ui.formulaFilterIds = null; ui.formulaFilterLabel = ''; ui.formulaReturnCtx = null; ui.page = 1; refreshView();
    });
    document.getElementById('pqb-formula-ret-pill')?.addEventListener('click', () => {
      const ctx = ui.formulaReturnCtx;
      ui.formulaFilterIds = null; ui.formulaFilterLabel = ''; ui.formulaReturnCtx = null;
      refreshView();
      window.showView?.(ctx?.fromView || 'formulas');
      if (ctx?.scrollTop != null) requestAnimationFrame(() => setTimeout(() => window.scrollTo({ top: Number(ctx.scrollTop), behavior: 'auto' }), 80));
    });
    const getLaunchPool = () => {
      const sel = getSelectedIds();
      if (sel && sel.size > 0) {
        const picked = [];
        const seen = new Set();
        for (let i = 0; i < filtered.length; i++) {
          const q = filtered[i];
          if (sel.has(q.id) && !seen.has(q.id)) { picked.push(q); seen.add(q.id); }
        }
        if (picked.length < sel.size) {
          for (let i = 0; i < ui.allItems.length; i++) {
            const q = ui.allItems[i];
            if (sel.has(q.id) && !seen.has(q.id)) { picked.push(q); seen.add(q.id); }
          }
        }
        if (picked.length) return { pool: picked, isSelection: true };
      }
      return { pool: filtered, isSelection: false };
    };
    const launchSelf = () => {
      const { pool } = getLaunchPool();
      if (!pool.length) { toast('কোনো প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
      getApi()?.launchFilteredExam?.(false, pool);
    };
    const launchLiveRoom = () => {
      const { pool, isSelection } = getLaunchPool();
      if (!pool.length) { toast('কোনো প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
      if (window.PallaLiveRoom?.openCreator) {
        window.PallaLiveRoom.openCreator({
          title: isSelection ? `নির্বাচিত প্রশ্ন রুম (${bn(pool.length)}টি)` : `প্রশ্ন ব্যাংক রুম (${bn(pool.length)}টি)`,
          questions: pool,
          preselected: isSelection,
          openPicker: false,
          source: isSelection ? 'qbank-selected' : 'qbank-filtered'
        });
      } else {
        getApi()?.launchFilteredExam?.(true, pool);
      }
    };
    document.getElementById('pqb-launch-self-btn')?.addEventListener('click', launchSelf);
    document.getElementById('pqb-launch-room-btn')?.addEventListener('click', launchLiveRoom);
    document.getElementById('pqb-bulk-self-btn')?.addEventListener('click', launchSelf);
    document.getElementById('pqb-bulk-room-btn')?.addEventListener('click', launchLiveRoom);
  }

  /* ---- Popovers: Multi-Select Facet Dropdown + Airbnb Bottom Sheet + Real Font Picker ---- */
  function closePopovers() { document.querySelectorAll('.pqb-popover, .pqb-ms-pop').forEach((el) => el.remove()); }
  function closeFilterSheet() {
    const sheet = document.getElementById('pqb-fs-backdrop');
    if (!sheet) return;
    sheet.remove();
    // The count updates inside the sheet. Repaint the full feed once on close.
    if (sheet.dataset.dirty) refreshView();
    document.getElementById('pqb-more-filter-btn')?.focus({preventScroll:true});
  }
  function placePopover(pop, anchor) {
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
    let left = Math.min(window.innerWidth - pr.width - 12, Math.max(12, r.left));
    if (r.right > window.innerWidth - 200) left = Math.min(window.innerWidth - pr.width - 12, Math.max(12, r.right - pr.width));
    let top = r.bottom + 6;
    if (top + pr.height > window.innerHeight - 12) top = Math.max(12, r.top - pr.height - 6);
    pop.style.left = `${Math.round(left)}px`; pop.style.top = `${Math.round(top)}px`;
  }

  const FACET_META = {
    papers:   { title: 'পত্র (একাধিক বাছাই)',       get: (f) => f.paperEntries,   fmt: (k) => k },
    chapters: { title: 'অধ্যায় (একাধিক বাছাই)',    get: (f) => f.chapterEntries, fmt: (k) => k },
    exams:    { title: 'বিশ্ববিদ্যালয় / পরীক্ষা',   get: (f) => f.examEntries,    fmt: (k) => k },
    years:    { title: 'সাল / সেশন', get: (f) => f.yearEntries,    fmt: (k) => k },
    formats:  { title: 'প্রশ্নের ফরম্যাট',            get: (f) => f.formatEntries,  fmt: (k) => FORMAT_LBL[k] || k },
    subjects: { title: 'বিষয় (একাধিক বাছাই)',      get: (f) => f.subjEntries,    fmt: (k) => k },
    qTypes:   { title: 'প্রশ্নের ধরন',               get: (f) => f.typeEntries,    fmt: (k) => k }
  };

  function openMultiFacetPopover(anchor, groupKey) {
    const existing = document.getElementById('pqb-ms-pop-' + groupKey);
    closePopovers();
    if (existing) return;
    const meta = FACET_META[groupKey];
    if (!meta || !(ui[groupKey] instanceof Set)) return;
    const pop = document.createElement('div');
    pop.id = 'pqb-ms-pop-' + groupKey;
    pop.className = 'pqb-ms-pop';
    let qTerm = '';

    const draw = () => {
      const facets = computeFacets(ui.allItems);
      const entries = meta.get(facets) || [];
      const shown = qTerm ? entries.filter(([k]) => String(meta.fmt(k)).toLowerCase().includes(qTerm.toLowerCase())) : entries;
      const selSet = ui[groupKey];
      pop.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:12.5px;">${meta.title}${selSet.size ? ` (${bn(selSet.size)})` : ''}</strong>
          <div style="display:flex;gap:4px;align-items:center;">
            ${selSet.size ? `<button type="button" class="pqb-btn" data-ms-clear="1" style="height:22px;padding:0 7px;font-size:10px;">ক্লিয়ার</button>` : ''}
            <button type="button" class="pqb-ico-btn" style="width:24px;height:24px;" data-close="1">×</button>
          </div>
        </div>
        ${entries.length >= 6 ? `<input type="search" class="pqb-ms-search" data-ms-q="1" placeholder="তালিকায় খুঁজো..." value="${esc(qTerm)}" />` : ''}
        <div class="pqb-ms-list">
          ${shown.length === 0 ? `<div style="padding:12px;text-align:center;font-size:11.5px;color:#94a3b8;">কোনো আইটেম পাওয়া যায়নি</div>` : shown.map(([k, cnt]) => {
            const chk = selSet.has(k);
            return `<label class="pqb-ms-opt ${chk ? 'is-checked' : ''} ${cnt === 0 && !chk ? 'is-zero' : ''}">
              <span class="pqb-ms-opt-l"><input type="checkbox" data-ms-val="${esc(k)}" ${chk ? 'checked' : ''} /><span>${esc(meta.fmt(k))}</span></span>
              <span class="pqb-ms-cnt">${bn(cnt)}</span>
            </label>`;
          }).join('')}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:4px;border-top:1px solid #1e293b;font-size:11px;">
          <span style="color:#94a3b8;">মোট ফলাফল: <strong style="color:#5eead4;">${bn(ui.filtered.length)}</strong></span>
          <button type="button" class="pqb-btn pqb-btn-emerald" style="height:25px;padding:0 10px;font-size:10.5px;" data-close="1">সম্পন্ন</button>
        </div>
      `;
      pop.querySelector('[data-close]')?.addEventListener('click', closePopovers);
      pop.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closePopovers));
      pop.querySelector('[data-ms-clear]')?.addEventListener('click', () => {
        selSet.clear(); syncLegacyFilterAliases(); ui.page = 1; refreshView(); draw();
      });
      const sInp = pop.querySelector('[data-ms-q]');
      if (sInp) {
        sInp.addEventListener('input', (e) => {
          qTerm = e.target.value || '';
          const pos = sInp.selectionStart;
          draw();
          const nInp = pop.querySelector('[data-ms-q]');
          if (nInp) { nInp.focus(); try { nInp.setSelectionRange(pos, pos); } catch (er) {} }
        });
      }
      pop.querySelectorAll('[data-ms-val]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const val = chk.dataset.msVal;
          if (chk.checked) selSet.add(val);
          else selSet.delete(val);
          syncLegacyFilterAliases();
          ui.page = 1;
          refreshView();
          draw();
        });
      });
    };
    pop.addEventListener('click', (e) => e.stopPropagation());
    draw();
    placePopover(pop, anchor);
  }

  /* ---- Airbnb-Style Mobile Bottom Sheet / Desktop All-Filters Studio ---- */
  function openFilterSheet() {
    closePopovers();
    closeFilterSheet();
    const bd = document.createElement('div');
    bd.id = 'pqb-fs-backdrop';
    bd.className = 'pqb-fs-backdrop';
    let chSearch = '';

    const draw = () => {
      const body = bd.querySelector('.pqb-fs-body');
      const scroll = body?.scrollTop || 0;
      const chapterScroll = bd.querySelector('#pqb-fs-chapters')?.scrollTop || 0;
      const focused = document.activeElement;
      const active = body?.contains(focused) ? focused.dataset : null;
      const facets = computeFacets(ui.allItems);
      const filteredNow = applyFilters(ui.allItems);
      const presets = loadFilterPresets();

      const renderPills = (group, entries, fmtFn) => entries.map(([k, cnt]) => {
        const on = ui[group] instanceof Set && ui[group].has(k);
        return `<button type="button" class="pqb-fs-pill ${on ? 'is-on' : ''} ${cnt === 0 && !on ? 'is-zero' : ''}" data-fs-grp="${group}" data-fs-val="${esc(k)}"><span>${esc(fmtFn ? fmtFn(k) : k)}</span><span style="opacity:0.72;font-variant-numeric:tabular-nums;">${bn(cnt)}</span></button>`;
      }).join('');

      bd.innerHTML = `<div class="pqb-fs-sheet" role="dialog" aria-modal="true" aria-label="সব ফিল্টার">
        <div class="pqb-fs-handle"></div>
        <div class="pqb-fs-hdr">
          <strong style="font-size:14.5px;">ফিল্টার</strong>
          <div style="display:flex;gap:6px;align-items:center;">
            ${hasActiveFilters() ? `<button type="button" class="pqb-btn" id="pqb-fs-reset-top" style="height:26px;font-size:11px;">সব রিসেট</button>` : ''}
            <button type="button" class="pqb-ico-btn" data-fs-close="1" aria-label="বন্ধ করো"><svg></svg></button>
          </div>
        </div>
        <div class="pqb-fs-body">
          <div>
            <div class="pqb-fs-sec-lbl"><span>দ্রুত প্রিসেট</span><button type="button" class="pqb-btn" id="pqb-fs-save-preset" style="height:22px;padding:0 7px;font-size:10px;border-style:dashed;color:#7dd3fc;">+ বর্তমান ফিল্টার সেভ</button></div>
            <div class="pqb-fs-pills">
              <button type="button" class="pqb-fs-pill ${ui.hasSvg ? 'is-on' : ''}" data-fs-flag="hasSvg">SVG চিত্র</button>
              <button type="button" class="pqb-fs-pill ${ui.hasOptImg ? 'is-on' : ''}" data-fs-flag="hasOptImg">অপশন চিত্র</button>
              <button type="button" class="pqb-fs-pill ${ui.hasAlt ? 'is-on' : ''}" data-fs-flag="hasAlt">বিকল্প শর্টকাট</button>
              <button type="button" class="pqb-fs-pill ${ui.hasTwist ? 'is-on' : ''}" data-fs-flag="hasTwist">টুইস্ট প্রশ্ন</button>
              <button type="button" class="pqb-fs-pill ${ui.includeCrossTopic ? 'is-on' : ''}" data-fs-flag="includeCrossTopic">ক্রস-টপিক সহ</button>
              ${presets.map((pr) => `<span class="pqb-fs-pill" style="border-color:rgba(167,139,250,0.45);color:#ddd6fe;" data-fs-preset="${esc(pr.id)}">⭐ ${esc(pr.name)} <b data-fs-del-preset="${esc(pr.id)}" style="margin-left:3px;opacity:0.75;">×</b></span>`).join('')}
            </div>
          </div>

          <div>
            <div class="pqb-fs-sec-lbl"><span>বিষয়</span><span style="color:#5eead4;">${ui.subjects.size ? bn(ui.subjects.size) + ' নির্বাচিত' : 'সব'}</span></div>
            <div class="pqb-fs-pills">${renderPills('subjects', facets.subjEntries)}</div>
          </div>

          <div>
            <div class="pqb-fs-sec-lbl"><span>পত্র</span></div>
            <div class="pqb-fs-pills">${renderPills('papers', facets.paperEntries)}</div>
          </div>

          <div>
            <div class="pqb-fs-sec-lbl"><span>বিশ্ববিদ্যালয় / পরীক্ষা</span><span style="color:#fde68a;">${ui.exams.size ? bn(ui.exams.size) + ' নির্বাচিত' : 'সব'}</span></div>
            <div class="pqb-fs-pills">${renderPills('exams', facets.examEntries)}</div>
          </div>

          <div>
            <div class="pqb-fs-sec-lbl"><span>সাল / সেশন</span><span style="color:#ddd6fe;">${ui.years.size ? bn(ui.years.size) + ' নির্বাচিত' : 'সব'}</span></div>
            <div class="pqb-fs-pills">${renderPills('years', facets.yearEntries)}</div>
          </div>

          <div>
            <div class="pqb-fs-sec-lbl"><span>প্রশ্নের ফরম্যাট</span></div>
            <div class="pqb-fs-pills">${renderPills('formats', facets.formatEntries, (k) => FORMAT_LBL[k] || k)}</div>
          </div>

          ${facets.chapterEntries.length ? `
          <div>
            <div class="pqb-fs-sec-lbl"><span>অধ্যায় (${bn(facets.chapterEntries.length)})</span><span style="color:#5eead4;">${ui.chapters.size ? bn(ui.chapters.size) + ' নির্বাচিত' : 'সব'}</span></div>
            ${facets.chapterEntries.length >= 8 ? `<input id="pqb-fs-ch-search" type="search" class="pqb-ms-search" style="margin-bottom:7px;" placeholder="অধ্যায় খুঁজো..." value="${esc(chSearch)}" />` : ''}
            <div id="pqb-fs-chapters" class="pqb-fs-pills" style="max-height:165px;overflow-y:auto;">${renderPills('chapters', facets.chapterEntries)}</div>
          </div>` : ''}

          ${facets.typeEntries.length ? `
          <div>
            <div class="pqb-fs-sec-lbl"><span>প্রশ্নের ধরন / ট্যাগ</span></div>
            <div class="pqb-fs-pills">${renderPills('qTypes', facets.typeEntries)}</div>
          </div>` : ''}

          <div>
            <div class="pqb-fs-sec-lbl"><span>স্ট্যাটাস</span></div>
            <div class="pqb-fs-pills">${renderPills('statuses', facets.statusEntries, (k) => STATUS_LBL[k] || k)}</div>
          </div>
        </div>
        <div class="pqb-fs-foot">
          <button type="button" class="pqb-btn" id="pqb-fs-reset-bot">সব ক্লিয়ার</button>
          <button type="button" class="pqb-btn pqb-btn-exam" id="pqb-fs-apply-btn" style="height:36px;padding:0 18px;font-size:12.5px;">${bn(filteredNow.length)}টি প্রশ্ন দেখাও</button>
        </div>
      </div>`;

      bd.querySelectorAll('[data-fs-close]').forEach((b) => b.addEventListener('click', closeFilterSheet));
      bd.querySelector('#pqb-fs-apply-btn')?.addEventListener('click', closeFilterSheet);
      bd.querySelector('#pqb-fs-reset-top')?.addEventListener('click', () => { resetFilters(); draw(); });
      bd.querySelector('#pqb-fs-reset-bot')?.addEventListener('click', () => { resetFilters(); draw(); });
      bd.querySelectorAll('[data-fs-grp]').forEach((b) => {
        b.addEventListener('click', () => {
          const g = b.dataset.fsGrp, v = b.dataset.fsVal;
          if (ui[g] instanceof Set) {
            if (ui[g].has(v)) ui[g].delete(v);
            else ui[g].add(v);
          }
          syncLegacyFilterAliases(); ui.page = 1; bd.dataset.dirty='1'; draw();
        });
      });
      bd.querySelectorAll('[data-fs-flag]').forEach((b) => {
        b.addEventListener('click', () => {
          const fk = b.dataset.fsFlag;
          ui[fk] = !ui[fk];
          ui.page = 1; bd.dataset.dirty='1'; draw();
        });
      });
      bd.querySelector('#pqb-fs-save-preset')?.addEventListener('click', () => {
        if (!hasActiveFilters()) { toast('আগে অন্তত ১টি ফিল্টার বাছাই করো!', 'info'); return; }
        const name = typeof window.prompt === 'function' ? window.prompt('প্রিসেটের নাম দাও:', 'আমার ফিল্টার') : 'আমার ফিল্টার';
        if (!name || !name.trim()) return;
        const list = loadFilterPresets();
        list.unshift({ id: 'fp_' + Date.now(), name: name.trim().slice(0, 32), state: serializeFilterState() });
        saveFilterPresets(list);
        toast(`⭐ "${name.trim()}" প্রিসেট সেভ হয়েছে!`, 'success');
        draw();
      });
      bd.querySelectorAll('[data-fs-del-preset]').forEach((del) => {
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          const pid = del.dataset.fsDelPreset;
          saveFilterPresets(loadFilterPresets().filter((p) => p.id !== pid));
          draw();
        });
      });
      bd.querySelectorAll('[data-fs-preset]').forEach((el) => {
        el.addEventListener('click', () => {
          const pr = loadFilterPresets().find((p) => p.id === el.dataset.fsPreset);
          if (pr) { applyPresetObject(pr.state); draw(); toast(`প্রিসেট "${pr.name}" চালু হয়েছে!`, 'success'); }
        });
      });
      const cs = bd.querySelector('#pqb-fs-ch-search');
      const chapters = bd.querySelector('#pqb-fs-chapters');
      const filterChapters = () => {
        const query = chSearch.trim().toLowerCase();
        for (const chip of chapters.children) chip.hidden = !chip.dataset.fsVal.toLowerCase().includes(query);
      };
      if (cs && chapters) {
        filterChapters();
        cs.oninput = () => { chSearch = cs.value; filterChapters(); };
      }
      if (chapters) chapters.scrollTop = chapterScroll;
      bd.querySelector('.pqb-fs-body').scrollTop = scroll;
      window.PallaDrawIcon?.(bd.querySelector('[data-fs-close] svg'),'close');
      for (const chip of bd.querySelectorAll('button.pqb-fs-pill')) {
        chip.setAttribute('aria-pressed',String(chip.classList.contains('is-on')));
        if (active && ((active.fsFlag && active.fsFlag === chip.dataset.fsFlag) ||
          (active.fsGrp && active.fsGrp === chip.dataset.fsGrp && active.fsVal === chip.dataset.fsVal)))
          chip.focus({preventScroll:true});
      }
      bd.classList.add('is-ready');
    };
    bd.addEventListener('click', (e) => { if (e.target === bd) closeFilterSheet(); });
    document.body.appendChild(bd);
    draw();
  }

  function openFontPopover(anchor) {
    const exists = document.getElementById('pqb-font-pop');
    closePopovers();
    if (exists) return;
    const pop = document.createElement('div');
    pop.id = 'pqb-font-pop'; pop.className = 'pqb-popover space-y-2';
    pop.style.width = 'min(320px, calc(100vw - 20px))';
    const render = () => {
      const meta = FONT_META[fontPrefs.family] || FONT_META.hind;
      const curW = Number(fontPrefs.weight) || 400;
      const curPct = Number(fontPrefs.scalePct) || 100;
      const prevStyle = fontPrefs.italic ? (meta.nativeItalic ? 'italic' : 'oblique 12deg') : 'normal';
      pop.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:13px;">অ বাংলা ফন্ট, বোল্ড ও ইটালিক</strong>
          <div style="display:flex;gap:4px;align-items:center;">
            <button type="button" class="pqb-btn" id="pqb-fp-reset" style="height:24px;padding:0 7px;font-size:10px;">রিসেট</button>
            <button type="button" class="pqb-ico-btn" data-close="1">×</button>
          </div>
        </div>
        <div style="display:grid;gap:4px;max-height:265px;overflow-y:auto;">
          ${Object.entries(FONT_META).map(([k, m]) => `
            <button type="button" class="pqb-font-list-btn ${fontPrefs.family === k ? 'is-on' : ''}" data-ff="${k}" style="font-family:${m.stack};">
              <span style="font-size:13.5px;font-weight:${curW};font-style:${fontPrefs.italic ? (m.nativeItalic ? 'italic' : 'oblique 12deg') : 'normal'};font-synthesis:weight style;">${m.label}</span>
              <span style="font-size:10px;opacity:0.75;font-family:'Hind Siliguri',sans-serif;">${m.sub}</span>
            </button>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;">
          <div style="display:flex;gap:3px;">
            ${[400, 500, 600, 700].map((w) => `<button type="button" class="pqb-btn ${curW === w ? 'is-on' : ''}" data-fw="${w}" style="height:26px;padding:0 7px;font-weight:${w};font-size:10.5px;">${w === 700 ? 'B' : w}</button>`).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" id="pqb-fp-bold" class="pqb-btn ${curW >= 700 ? 'is-on' : ''}" style="height:26px;padding:0 9px;font-weight:800;" title="বোল্ড টগল">B বোল্ড</button>
            <button type="button" id="pqb-fp-italic" class="pqb-btn ${fontPrefs.italic ? 'is-on' : ''}" style="height:26px;padding:0 9px;font-style:italic;" title="ইটালিক টগল">I ইটালিক</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>সাইজ (${curPct}%)</span>
          <div style="display:flex;gap:3px;">
            <button type="button" class="pqb-btn" data-pct="-5" style="height:25px;padding:0 7px;">A−</button>
            <button type="button" class="pqb-btn" data-pct="0" style="height:25px;padding:0 7px;">100%</button>
            <button type="button" class="pqb-btn" data-pct="+5" style="height:25px;padding:0 7px;">A+</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>লাইন হাইট</span>
          <div style="display:flex;gap:3px;">
            <button type="button" class="pqb-btn ${fontPrefs.lh < 1.48 ? 'is-on' : ''}" data-lh="1.40" style="height:25px;padding:0 7px;">ঘন</button>
            <button type="button" class="pqb-btn ${fontPrefs.lh >= 1.48 && fontPrefs.lh <= 1.64 ? 'is-on' : ''}" data-lh="1.56" style="height:25px;padding:0 7px;">স্বাভাবিক</button>
            <button type="button" class="pqb-btn ${fontPrefs.lh > 1.64 ? 'is-on' : ''}" data-lh="1.78" style="height:25px;padding:0 7px;">খোলা</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">
          <span>প্রয়োগ</span>
          <div style="display:flex;gap:3px;">
            <button type="button" class="pqb-btn ${fontPrefs.scope !== 'question' ? 'is-on' : ''}" data-sc="all" style="height:25px;padding:0 8px;">সব টেক্সট</button>
            <button type="button" class="pqb-btn ${fontPrefs.scope === 'question' ? 'is-on' : ''}" data-sc="question" style="height:25px;padding:0 8px;">শুধু প্রশ্ন</button>
          </div>
        </div>
        <div class="pqb-font-prev" style="font-family:PallaLatin,${meta.stack};font-weight:${curW};font-style:${prevStyle};font-synthesis:weight style;font-size:${Math.round(13.5 * curPct / 100)}px;line-height:${fontPrefs.lh};">
          চাপ বাড়ালে সাম্যাবস্থা বামে সরে (${richMath('$\\Delta n_g = +1$')})
        </div>
      `;
      pop.querySelector('[data-close]')?.addEventListener('click', closePopovers);
      pop.querySelector('#pqb-fp-reset')?.addEventListener('click', () => { fontPrefs = Object.assign({}, DEFAULT_FONT); applyFontPrefs(); render(); });
      pop.querySelectorAll('[data-ff]').forEach((b) => b.addEventListener('click', () => { fontPrefs.family = b.dataset.ff; applyFontPrefs(); render(); }));
      pop.querySelectorAll('[data-fw]').forEach((b) => b.addEventListener('click', () => { fontPrefs.weight = Number(b.dataset.fw); applyFontPrefs(); render(); }));
      pop.querySelector('#pqb-fp-bold')?.addEventListener('click', () => { fontPrefs.weight = (Number(fontPrefs.weight) || 400) >= 700 ? 400 : 700; applyFontPrefs(); render(); });
      pop.querySelector('#pqb-fp-italic')?.addEventListener('click', () => { fontPrefs.italic = !fontPrefs.italic; applyFontPrefs(); render(); });
      pop.querySelectorAll('[data-lh]').forEach((b) => b.addEventListener('click', () => { fontPrefs.lh = Number(b.dataset.lh); applyFontPrefs(); render(); }));
      pop.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => { fontPrefs.scope = b.dataset.sc; applyFontPrefs(); render(); }));
      pop.querySelectorAll('[data-pct]').forEach((b) => b.addEventListener('click', () => {
        const d = b.dataset.pct;
        fontPrefs.scalePct = d === '0' ? 100 : Math.min(130, Math.max(85, (Number(fontPrefs.scalePct) || 100) + Number(d)));
        applyFontPrefs(); render();
      }));
    };
    render();
    pop.addEventListener('click', (e) => e.stopPropagation());
    placePopover(pop, anchor);
  }

  function openExtraFilterPopover(anchor, facets) {
    const exists = document.getElementById('pqb-extra-pop');
    closePopovers();
    if (exists) return;
    const pop = document.createElement('div');
    pop.id = 'pqb-extra-pop'; pop.className = 'pqb-popover space-y-2.5';
    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12.5px;">অতিরিক্ত ফিল্টার</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
      <label style="display:flex;align-items:center;gap:7px;font-size:12px;cursor:pointer;padding:6px 8px;border-radius:8px;background:rgba(139,92,246,0.12);border:1px solid rgba(167,139,250,0.35);">
        <input type="checkbox" id="pqb-ep-cross" ${ui.includeCrossTopic ? 'checked' : ''} style="accent-color:#8b5cf6;" />
        <span>ক্রস-টপিক প্রশ্নও দেখাও</span>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px;font-weight:700;">পত্র</div>
          <select id="pqb-ep-paper" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব পত্র</option>${facets.paperEntries.map(([p, c]) => `<option value="${esc(p)}" ${ui.paper === p ? 'selected' : ''}>${esc(p)} (${bn(c)})</option>`).join('')}</select></div>
        <div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px;font-weight:700;">সাল</div>
          <select id="pqb-ep-year" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব সাল</option>${facets.years.map((y) => `<option value="${esc(y)}" ${ui.year === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select></div>
      </div>
      <div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px;font-weight:700;">অধ্যায়</div>
        <select id="pqb-ep-ch" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব অধ্যায় (${bn(facets.chapterEntries.length)})</option>${facets.chapterEntries.map(([c, n]) => `<option value="${esc(c)}" ${ui.chapter === c ? 'selected' : ''}>${esc(c)} (${bn(n)})</option>`).join('')}</select></div>
      ${facets.subtopicEntries.length ? `<div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px;font-weight:700;">সাব-টপিক</div>
        <select id="pqb-ep-sub" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব টপিক (${bn(facets.subtopicEntries.length)})</option>${facets.subtopicEntries.map(([st, n]) => `<option value="${esc(st)}" ${ui.subtopic === st ? 'selected' : ''}>${esc(st)} (${bn(n)})</option>`).join('')}</select></div>` : ''}
      <div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px;font-weight:700;">পরীক্ষা</div>
        <select id="pqb-ep-exam" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব পরীক্ষা</option>${facets.examEntries.map(([k, v]) => `<option value="${esc(k)}" ${ui.exam === k ? 'selected' : ''}>${esc(k)} (${bn(v)})</option>`).join('')}</select></div>
      <div><div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">প্রশ্নের ফরম্যাট</div>
        <select id="pqb-ep-kind" class="pqb-sel" style="width:100%;max-width:none;">
          <option value="all" ${ui.kindFilter === 'all' ? 'selected' : ''}>সব (৪/৫ অপশন + লিখিত)</option>
          <option value="mcq4" ${ui.kindFilter === 'mcq4' ? 'selected' : ''}>MCQ (৪ অপশন)</option>
          <option value="mcq5" ${ui.kindFilter === 'mcq5' ? 'selected' : ''}>MCQ (৫ অপশন • ঙ সহ)</option>
          <option value="written" ${ui.kindFilter === 'written' ? 'selected' : ''}>লিখিত প্রশ্ন</option>
        </select></div>
      <div><div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">প্রশ্নের ধরন</div>
        <select id="pqb-ep-qtype" class="pqb-sel" style="width:100%;max-width:none;"><option value="all">সব ধরন</option>${facets.types.map((t) => `<option value="${esc(t)}" ${ui.qType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <div><div style="font-size:10.5px;color:#94a3b8;margin-bottom:3px;font-weight:700;">স্ট্যাটাস</div>
        <select id="pqb-ep-status" class="pqb-sel" style="width:100%;max-width:none;">
          <option value="all" ${ui.status === 'all' ? 'selected' : ''}>সব</option><option value="published" ${ui.status === 'published' ? 'selected' : ''}>প্রকাশিত</option><option value="needsReview" ${ui.status === 'needsReview' ? 'selected' : ''}>রিভিউ দরকার</option><option value="draft" ${ui.status === 'draft' ? 'selected' : ''}>ড্রাফট</option>
        </select></div>
      <div style="display:flex;flex-direction:column;gap:5px;font-size:12px;">
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-svg" ${ui.hasSvg ? 'checked' : ''} style="accent-color:#14b8a6;" /> প্রশ্ন/ব্যাখ্যার SVG আছে</label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-optimg" ${ui.hasOptImg ? 'checked' : ''} style="accent-color:#14b8a6;" /> অপশনে ছবি/SVG আছে</label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-alt" ${ui.hasAlt ? 'checked' : ''} style="accent-color:#14b8a6;" /> বিকল্প শর্টকাট আছে</label>
        <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="pqb-ep-twist" ${ui.hasTwist ? 'checked' : ''} style="accent-color:#14b8a6;" /> ঘোরানো / টুইস্ট আছে</label>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:6px;"><button type="button" class="pqb-btn" id="pqb-ep-reset">রিসেট</button><button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-ep-apply">প্রয়োগ করো</button></div>
    `;
    pop.querySelector('[data-close]').addEventListener('click', closePopovers);
    pop.querySelector('#pqb-ep-reset').addEventListener('click', () => {
      ui.paper = 'all'; ui.chapter = 'all'; ui.subtopic = 'all'; ui.exam = 'all'; ui.year = 'all';
      ui.includeCrossTopic = false; ui.qType = 'all'; ui.kindFilter = 'all'; ui.status = 'all'; ui.hasSvg = false; ui.hasOptImg = false; ui.hasAlt = false; ui.hasTwist = false;
      closePopovers(); ui.page = 1; refreshView();
    });
    pop.querySelector('#pqb-ep-apply').addEventListener('click', () => {
      ui.paper = pop.querySelector('#pqb-ep-paper')?.value || 'all';
      ui.chapter = pop.querySelector('#pqb-ep-ch')?.value || 'all';
      ui.subtopic = pop.querySelector('#pqb-ep-sub')?.value || 'all';
      ui.exam = pop.querySelector('#pqb-ep-exam')?.value || 'all';
      ui.year = pop.querySelector('#pqb-ep-year')?.value || 'all';
      ui.includeCrossTopic = pop.querySelector('#pqb-ep-cross').checked;
      ui.kindFilter = pop.querySelector('#pqb-ep-kind')?.value || 'all';
      ui.qType = pop.querySelector('#pqb-ep-qtype').value;
      ui.status = pop.querySelector('#pqb-ep-status').value;
      ui.hasSvg = pop.querySelector('#pqb-ep-svg').checked;
      ui.hasOptImg = pop.querySelector('#pqb-ep-optimg').checked;
      ui.hasAlt = pop.querySelector('#pqb-ep-alt').checked;
      ui.hasTwist = pop.querySelector('#pqb-ep-twist').checked;
      closePopovers(); ui.page = 1; refreshView();
    });
    pop.addEventListener('click', (e) => e.stopPropagation());
    placePopover(pop, anchor);
  }

  function openExamSettingsPopover(anchor) {
    const exists = document.getElementById('pqb-exam-pop');
    closePopovers();
    if (exists) return;
    const tEl = document.getElementById('qbank-exam-title'), mEl = document.getElementById('qbank-total-minutes'), nEl = document.getElementById('qbank-neg-mark'), sqEl = document.getElementById('qbank-shuffle-q'), soEl = document.getElementById('qbank-shuffle-opt');
    const pop = document.createElement('div');
    pop.id = 'pqb-exam-pop'; pop.className = 'pqb-popover space-y-2.5';
    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12.5px;">সেলফ পরীক্ষা ও লাইভ রুম সেটিংস</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
      <input id="pqb-ex-title" class="pqb-inp" style="width:100%;" placeholder="পরীক্ষার নাম (যেমন: উচ্চতর গণিত টেস্ট)" value="${esc(tEl?.value || '')}" />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div><div style="font-size:10px;color:#94a3b8;font-weight:700;margin-bottom:2px;">মোট সময় (মিনিট)</div><input id="pqb-ex-mins" type="number" min="1" max="300" class="pqb-inp" style="width:100%;" value="${esc(mEl?.value || '15')}" /></div>
        <div><div style="font-size:10px;color:#94a3b8;font-weight:700;margin-bottom:2px;">নেগেটিভ মার্ক</div>
          <select id="pqb-ex-neg" class="pqb-sel" style="width:100%;max-width:none;"><option value="-0.25" ${(nEl?.value || '-0.25') === '-0.25' ? 'selected' : ''}>-০.২৫</option><option value="0" ${nEl?.value === '0' ? 'selected' : ''}>০</option><option value="-0.5" ${nEl?.value === '-0.5' ? 'selected' : ''}>-০.৫০</option></select></div>
      </div>
      <div style="display:flex;gap:12px;font-size:11.5px;">
        <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="pqb-ex-sq" ${sqEl?.checked !== false ? 'checked' : ''} style="accent-color:#10b981;" /> প্রশ্ন এলোমেলো</label>
        <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="pqb-ex-so" ${soEl?.checked !== false ? 'checked' : ''} style="accent-color:#10b981;" /> অপশন এলোমেলো</label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button type="button" class="pqb-btn pqb-btn-exam" style="justify-content:center;" id="pqb-ex-go-self">▶ শুরু</button><button type="button" class="pqb-btn pqb-btn-room" style="justify-content:center;" id="pqb-ex-go-room">লাইভ রুম</button></div>
    `;
    const sync = () => {
      if (tEl) tEl.value = pop.querySelector('#pqb-ex-title').value;
      if (mEl) mEl.value = pop.querySelector('#pqb-ex-mins').value;
      if (nEl) nEl.value = pop.querySelector('#pqb-ex-neg').value;
      if (sqEl) sqEl.checked = pop.querySelector('#pqb-ex-sq').checked;
      if (soEl) soEl.checked = pop.querySelector('#pqb-ex-so').checked;
    };
    pop.querySelector('[data-close]').addEventListener('click', () => { sync(); closePopovers(); });
    pop.querySelector('#pqb-ex-go-self').addEventListener('click', () => { sync(); closePopovers(); getApi()?.launchFilteredExam?.(false, ui.filtered); });
    pop.querySelector('#pqb-ex-go-room').addEventListener('click', () => { sync(); closePopovers(); getApi()?.launchFilteredExam?.(true, ui.filtered); });
    placePopover(pop, anchor);
  }

  function updateLiveAccuracyUI() {
    let answered = 0, correct = 0;
    const byId = new Map(ui.allItems.map((q) => [q.id, q]));
    ui.revealedOpts.forEach((pickedIdx, qid) => {
      const raw = byId.get(qid);
      if (!raw || !Number.isInteger(getNorm(raw).correctIndex)) return;
      answered++;
      if (pickedIdx === getNorm(raw).correctIndex) correct++;
    });
    const wrong = answered - correct;
    const pill = document.getElementById('pqb-live-acc-pill');
    if (pill) {
      if (answered > 0) {
        const pct = Math.round((correct / answered) * 100);
        pill.textContent = `✓ ${bn(correct)} • ✕ ${bn(wrong)} (${bn(pct)}%)`;
        pill.hidden = false;
      } else {
        pill.textContent = `অনুশীলন: ০`;
      }
    }
    const rmBtn = document.getElementById('qbank-reset-marks-btn');
    if (rmBtn) {
      rmBtn.hidden = false;
      rmBtn.disabled = false;
      rmBtn.style.opacity = '1';
      rmBtn.title = ui.revealedOpts.size === 0 ? 'প্রশ্ন ব্যাংক রিফ্রেশ / রিলোড' : `রিফ্রেশ ও উত্তরের দাগ রিসেট (${bn(ui.revealedOpts.size)}টি)`;
    }
  }

  function resetMarksWithUndo(idsToClear, label) {
    const snapshot = new Map();
    const targets = idsToClear ? new Set(idsToClear) : null;
    ui.revealedOpts.forEach((v, k) => {
      if (!targets || targets.has(k)) snapshot.set(k, v);
    });
    if (!snapshot.size) { toast('মুছে ফেলার মতো কোনো উত্তর নেই।', 'info'); return; }
    snapshot.forEach((_, k) => { ui.revealedOpts.delete(k); });
    savePracticeState();
    // Surgical DOM patch for visible cards so scroll pixel stays locked!
    snapshot.forEach((_, k) => patchCardInPlace(k));
    updateLiveAccuracyUI();
    const undoFn = () => {
      snapshot.forEach((v, k) => { ui.revealedOpts.set(k, v); patchCardInPlace(k); });
      savePracticeState();
      updateLiveAccuracyUI();
      toast('উত্তরের দাগ পুনরায় ফেরানো হয়েছে ✓', 'success');
    };
    if (window.PallaUndoToast?.show) {
      window.PallaUndoToast.show(`${label} — ${bn(snapshot.size)}টি প্রশ্নের দাগ মোছা হয়েছে`, undoFn, 6000);
    } else {
      showResetUndoBanner(snapshot);
    }
  }

  function openResetMarksPopover(anchor) {
    closePopovers();
    const hasMarks = ui.revealedOpts.size > 0;
    const filteredIds = ui.filtered.map((q) => q.id);
    const filteredMarked = filteredIds.filter((id) => ui.revealedOpts.has(id)).length;
    const pop = document.createElement('div');
    pop.className = 'pqb-popover';
    pop.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:7px;">
        <strong style="font-size:12.5px;">রিফ্রেশ ও রিসেট</strong>
        <button type="button" class="pqb-btn" id="pqb-reload-bank" style="justify-content:center;min-height:36px;">↻ প্রশ্ন ব্যাংক রিফ্রেশ করো</button>
        <button type="button" class="pqb-btn" id="pqb-rst-filt" style="justify-content:center;min-height:36px;${filteredMarked ? '' : 'opacity:.45;'}" ${filteredMarked ? '' : 'disabled'}>এই ফিল্টারের উত্তর রিসেট (${bn(filteredMarked)}টি)</button>
        <button type="button" class="pqb-btn pqb-btn-danger" id="pqb-rst-all" style="justify-content:center;min-height:36px;${hasMarks ? '' : 'opacity:.45;'}" ${hasMarks ? '' : 'disabled'}>সব প্রশ্নের উত্তর রিসেট (${bn(ui.revealedOpts.size)}টি)</button>
      </div>`;
    document.body.appendChild(pop);
    placePopover(pop, anchor);
    pop.querySelector('#pqb-reload-bank')?.addEventListener('click', async () => {
      closePopovers();
      try {
        mathCache.clear();
        inlineMathCache.clear();
        if (typeof window.PallaQBankAPI?.load === 'function') window.PallaQBankAPI.load();
        const fresh = getApi()?.getAll?.();
        if (Array.isArray(fresh)) ui.allItems = fresh;
        refreshView();
        toast(`প্রশ্ন ব্যাংক রিফ্রেশ হয়েছে (${bn(ui.allItems.length)}টি প্রশ্ন) ✓`, 'success');
      } catch (err) {
        refreshView();
        toast('রিফ্রেশ সম্পন্ন ✓', 'info');
      }
    });
    pop.querySelector('#pqb-rst-filt')?.addEventListener('click', () => { closePopovers(); resetMarksWithUndo(filteredIds, 'ফিল্টার রিসেট'); });
    pop.querySelector('#pqb-rst-all')?.addEventListener('click', () => { closePopovers(); resetMarksWithUndo(null, 'সব উত্তর রিসেট'); });
  }

  function bindCardEvents(scopeEl) {
    if (!scopeEl) return;
    // Live-sync individual checkbox ticks -> immediate bulk bar & toolbar count update!
    scopeEl.querySelectorAll('.qbank-select-chk').forEach((chk) => {
      if (chk.dataset.pqbChkBound === '1') return;
      chk.dataset.pqbChkBound = '1';
      chk.addEventListener('change', () => {
        const qid = chk.dataset.qbankSel;
        const ids = getSelectedIds();
        if (qid) {
          if (chk.checked) ids.add(qid);
          else ids.delete(qid);
        }
        chk.closest('.pqb-card')?.classList.toggle('is-selected', Boolean(chk.checked));
        const sy = window.scrollY || 0;
        refreshView();
        if (Math.abs((window.scrollY || 0) - sy) > 2) window.scrollTo({ top: sy, behavior: 'auto' });
      });
    });
    scopeEl.querySelectorAll('[data-pqb-zoom-opt]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const [qid, ois] = String(el.dataset.pqbZoomOpt || '').split(':');
        const rec = ui.allItems.find((x) => x.id === qid);
        const opt = rec ? getNorm(rec).options[Number(ois)] : null;
        if (opt && opt.media?.svg) openLightboxSvg(opt.media.svg);
        else if (opt && opt.media?.imageUrl) openLightboxImg(opt.media.imageUrl);
      });
    });
    // Surgical option click: ZERO navigation, ZERO full-list re-render, ZERO scroll jump!
    // Written questions toggle cleanly between "উত্তর দেখো" and "লুকাও".
    scopeEl.querySelectorAll('[data-pqb-opt-q]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const qid = b.dataset.pqbOptQ;
        const oi = Number(b.dataset.pqbOptI);
        const rec = ui.allItems.find((x) => x.id === qid);
        const isWritten = Boolean(rec && getNorm(rec).type === 'written');
        if (isWritten && ui.revealedOpts.has(qid)) ui.revealedOpts.delete(qid);
        else ui.revealedOpts.set(qid, oi);
        savePracticeState();
        patchCardInPlace(qid);
        updateLiveAccuracyUI();
      });
    });
    // Dedicated circular per-question reset icon button (instant surgical clear!)
    scopeEl.querySelectorAll('[data-pqb-reset]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const qid = b.dataset.pqbReset;
        if (!ui.revealedOpts.has(qid)) return;
        b.classList.add('is-spinning');
        ui.revealedOpts.delete(qid);
        savePracticeState();
        setTimeout(() => {
          patchCardInPlace(qid);
          updateLiveAccuracyUI();
        }, 90);
      });
    });
    scopeEl.querySelectorAll('[data-pqb-bookmark]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const qid = b.dataset.pqbBookmark;
        if (ui.bookmarks.has(qid)) ui.bookmarks.delete(qid);
        else ui.bookmarks.add(qid);
        savePracticeState();
        patchCardInPlace(qid);
      });
    });
    scopeEl.querySelectorAll('[data-pqb-foot-toggle]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const id = b.dataset.pqbFootToggle;
        toggleExplanationInPlace(id, b);
      });
    });
    scopeEl.querySelectorAll('[data-pqb-edit]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); const rec = ui.allItems.find((x) => x.id === b.dataset.pqbEdit); if (rec) openDrawer('manual', rec); });
    });
    scopeEl.querySelectorAll('[data-pqb-draft]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); if (getApi()?.toDraftById?.(b.dataset.pqbDraft)) toast('ড্রাফটে যোগ হয়েছে!', 'success'); });
    });
    scopeEl.querySelectorAll('[data-pqb-extract-graph]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const rec = ui.allItems.find((x) => x.id === b.dataset.pqbExtractGraph);
        if (!rec) return;
        const norm = getNorm(rec);
        const hasSvg = Boolean(norm.questionMedia?.svg || norm.explanationMedia?.svg || (norm.options || []).some((o) => o?.media?.svg));
        if (hasSvg && window.PallaGraphExtractor?.autoExtractAll) window.PallaGraphExtractor.autoExtractAll({ silent: false });
        else window.PallaGraphExtractor?.extractWithAI?.(norm);
      });
    });
    scopeEl.querySelectorAll('[data-pqb-del]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); getApi()?.deleteById?.(b.dataset.pqbDel); toast('প্রশ্ন মুছে ফেলা হয়েছে।', 'info'); });
    });
    scopeEl.querySelectorAll('[data-pqb-zoom-media]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const spec = String(el.dataset.pqbZoomMedia || ''), isExp = spec.startsWith('e:'), id = spec.slice(2);
        const rec = ui.allItems.find((x) => x.id === id);
        const m = rec ? (isExp ? getNorm(rec).explanationMedia : getNorm(rec).questionMedia) : null;
        if (m && m.svg) openLightboxSvg(m.svg);
        else if (m && m.imageUrl) openLightboxImg(m.imageUrl);
        else if (el.querySelector('svg')) openLightboxSvg(el.innerHTML);
      });
    });
    for (const svg of scopeEl.querySelectorAll('.pqb-card-acts button svg')) {
      const b=svg.parentElement.dataset;
      const name=b.pqbDel?'trash':b.pqbEdit?'edit':b.pqbDraft?'draft':b.pqbBookmark?'saved-quizzes':b.pqbReset?'refresh':'';
      if (name) window.PallaDrawIcon?.(svg,name);
    }
    scopeEl.querySelectorAll('[data-pqb-goto-formula]').forEach((el) => {
      const getMatchForBtn = () => {
        const qid = el.dataset.pqbGotoFormula;
        const expr = el.dataset.pqbGotoExpr || '';
        const rec = ui.allItems.find((x) => x.id === qid);
        if (!rec) return null;
        const norm = getNorm(rec);
        const qForMatch = expr ? { ...norm, formulas: [expr, ...(norm.formulas || [])] } : norm;
        return { rec, norm, qForMatch };
      };
      el.addEventListener('pointerenter', (e) => {
        if (window.__pallaIsScrolling) return;
        if (e.pointerType !== 'mouse') return;
        if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        clearTimeout(fpHideTimer);
        const hit = getMatchForBtn();
        if (!hit) return;
        clearTimeout(fpShowTimer);
        fpShowTimer = setTimeout(() => showFormulaPeekCard(el, hit.rec, hit.norm, hit.qForMatch, { pinned: false }), 120);
      });
      el.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(fpShowTimer);
        scheduleHideFormulaPeek(240);
      });
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        clearTimeout(fpShowTimer);
        clearTimeout(fpHideTimer);
        const hit = getMatchForBtn();
        if (!hit) {
          getApi()?.openFormulaView?.({ returnLabel: 'প্রশ্ন ব্যাংক', returnQId: el.dataset.pqbGotoFormula, returnScrollTop: window.scrollY || 0 });
          return;
        }
        showFormulaPeekCard(el, hit.rec, hit.norm, hit.qForMatch, { pinned: true });
      });
    });
  }

  function buildStudyBoxInnerHtml(raw, q, eMedia, hasEMedia, E) {
    // v98: Avoid printing duplicate written derivation steps inside ব্যাখ্যা when already shown above!
    const normStr = (s) => String(s || '').replace(/ধাপ\s*[০-৯0-9]+\s*:\s*/g, '').replace(/\s+/g, ' ').trim();
    const stepsBlob = q.type === 'written' && Array.isArray(q.solutionSteps) ? normStr(q.solutionSteps.join(' ')) : '';
    const expMainRaw = q.explanation && q.explanation.mainFormula ? q.explanation.mainFormula : (q.explanation && q.explanation.fullText ? q.explanation.fullText : '');
    const isDupWritten = Boolean(q.type === 'written' && stepsBlob && expMainRaw && normStr(expMainRaw) === stepsBlob);
    const showExpText = Boolean(expMainRaw && !isDupWritten);
    return `
      <div class="pqb-study-box">
        ${showExpText ? `<div><div class="pqb-study-lbl">${q.explanation && q.explanation.mainFormula ? 'মূল সূত্র ও ব্যাখ্যা' : 'ব্যাখ্যা'}</div>${richMath(expMainRaw)}</div>` : ''}
        ${q.explanation && q.explanation.warning ? `<div class="pqb-warn-box"><strong>⚠ সতর্কতা:</strong> ${richMath(q.explanation.warning)}</div>` : ''}
        ${hasEMedia && E ? `<div><div class="pqb-study-lbl">ভিজ্যুয়াল ব্যাখ্যা (SVG)</div>${E.renderQuestionMediaHtml(eMedia, { alt: 'ব্যাখ্যার চিত্র', zoomAttr: `data-pqb-zoom-media="e:${esc(raw.id)}"` })}</div>` : ''}
        ${q.alternatives && q.alternatives.length ? `<div><div class="pqb-study-lbl">বিকল্প শর্টকাট</div>${q.alternatives.map((a) => `<div>• ${richMath(a)}</div>`).join('')}</div>` : ''}
        ${q.twists && q.twists.length ? `<div><div class="pqb-study-lbl">ঘোরানো / ভ্যারিয়েশন</div>${q.twists.map((t) => `<div>• ${richMath(t)}</div>`).join('')}</div>` : ''}
        ${(q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">${(q.concepts || []).map((c) => `<span class="pqb-pill">${esc(c)}</span>`).join('')}${(q.formulas || []).map((f) => `<button type="button" class="palla-link-chip is-formula" data-pqb-goto-formula="${esc(raw.id)}" data-pqb-goto-expr="${esc(f)}" title="এই সূত্রটি প্রিভিউ করো">∑ ${esc(f)}</button>`).join('')}</div>` : ''}
        ${q.note ? `<div style="font-size:10.5px;color:#fbbf24;">নোট: ${esc(q.note)}</div>` : ''}
      </div>`;
  }

  function toggleExplanationInPlace(qid, btnEl) {
    const card = btnEl?.closest('.pqb-card');
    if (!card) return;
    const wrap = card.querySelector('.pqb-study-wrap');
    const inner = card.querySelector('.pqb-study-inner');
    if (!wrap || !inner) {
      if (ui.openFooters.has(qid)) ui.openFooters.delete(qid);
      else ui.openFooters.add(qid);
      patchCardInPlace(qid);
      return;
    }
    const willOpen = !wrap.classList.contains('is-open');
    const anchorTopBefore = btnEl.getBoundingClientRect().top;

    if (willOpen) {
      ui.openFooters.add(qid);
      if (!inner.dataset.pqbLoaded) {
        const raw = ui.allItems.find((x) => x.id === qid);
        if (raw) {
          const q = getNorm(raw);
          const eMedia = q.explanationMedia || { svg: null, imageUrl: null };
          const hasEMedia = Boolean(eMedia.svg || eMedia.imageUrl);
          inner.innerHTML = buildStudyBoxInnerHtml(raw, q, eMedia, hasEMedia, E);
          inner.dataset.pqbLoaded = '1';
          bindCardEvents(inner);
        }
      }
      wrap.setAttribute('aria-hidden', 'false');
      wrap.classList.add('is-open');
      btnEl.textContent = '▾ ব্যাখ্যা লুকাও';
      btnEl.setAttribute('aria-expanded', 'true');
    } else {
      ui.openFooters.delete(qid);
      wrap.setAttribute('aria-hidden', 'true');
      wrap.classList.remove('is-open');
      btnEl.textContent = '▸ ব্যাখ্যা';
      btnEl.setAttribute('aria-expanded', 'false');
    }

    // Lock exact button Y relative to viewport — ZERO background scroll jump!
    const anchorTopAfter = btnEl.getBoundingClientRect().top;
    if (Math.abs(anchorTopAfter - anchorTopBefore) > 0.5) {
      window.scrollBy({ top: anchorTopAfter - anchorTopBefore, behavior: 'auto' });
    }
  }

  function patchCardInPlace(qid) {
    const listEl = document.getElementById('qbank-questions-list');
    if (!listEl) return;
    const escId = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(qid) : String(qid).replace(/"/g, '');
    const oldCard = listEl.querySelector(`.pqb-card[data-pqb-card="${escId}"]`);
    if (!oldCard) return;
    const idx = ui.filtered.findIndex((x) => x.id === qid);
    const raw = idx >= 0 ? ui.filtered[idx] : ui.allItems.find((x) => x.id === qid);
    if (!raw) return;
    // Lock exact scroll anchor relative to viewport top (0px jump regardless of scroll position!)
    const prevTop = oldCard.getBoundingClientRect().top;
    const tpl = document.createElement('div');
    tpl.innerHTML = buildCardHtml(raw, Math.max(0, idx), getSelectedIds()).trim();
    const newCard = tpl.firstElementChild;
    if (!newCard) return;
    oldCard.replaceWith(newCard);
    bindCardEvents(newCard);
    const nextTop = newCard.getBoundingClientRect().top;
    if (Math.abs(nextTop - prevTop) > 0.5) {
      window.scrollBy({ top: nextTop - prevTop, behavior: 'auto' });
    }
  }

  /* ---- Render Clean Cards (Strict Primary Color Accent + Option Images + Anti-Spoiler!) ---- */
  function buildCardHtml(raw, idxGlobal, selIds) {
    const q = getNorm(raw);
    const isSel = selIds.has(raw.id);
    const topics = getNormTopics(q);
    const t0 = topics[0] || null;
    const accent = (t0 && SUBJ_ACCENT[t0.subject]) || '#be123c';
    const numStr = q.number ? bn(String(q.number).padStart(2, '0')) : bn(String(idxGlobal + 1).padStart(2, '0'));
    const examLbl = q.exams && q.exams[0]
      ? ((E && E.formatCompactExamLabel) ? E.formatCompactExamLabel(q.exams[0]) : (q.exams[0].label || `${q.exams[0].institution} ${q.exams[0].year}`.trim()))
      : (q.reference || '');
    const topicShort = t0 ? [t0.subject, t0.chapter, t0.subtopic].filter(Boolean).slice(0, 3).join(' › ') : '';
    const qMedia = q.questionMedia || { svg: null, imageUrl: null };
    const eMedia = q.explanationMedia || { svg: null, imageUrl: null };
    const hasQMedia = Boolean(qMedia.svg || qMedia.imageUrl);
    const hasEMedia = Boolean(eMedia.svg || eMedia.imageUrl);
    const hasOptImg = (q.options || []).some((o) => o && o.media && (o.media.svg || o.media.imageUrl));
    const tapped = ui.revealedOpts.has(raw.id) ? ui.revealedOpts.get(raw.id) : null;
    const showAns = ui.showAnswers || tapped !== null;
    const footOpen = ui.openFooters.has(raw.id) || ui.showExplanations;
    const isBookmarked = ui.bookmarks.has(raw.id);
    const cvLinks = window.PallaCrossVault?.getLinksForQuestion?.(q) || { graphIds: [], flowchartIds: [], formulaIds: [] };
    const hasStudy = Boolean(hasEMedia || cvLinks.graphIds.length || cvLinks.flowchartIds.length || (q.explanation && (q.explanation.mainFormula || q.explanation.warning || q.explanation.fullText)) || (q.alternatives && q.alternatives.length) || (q.twists && q.twists.length) || (q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) || q.note);

    return `
      <article class="pqb-card ${isSel ? 'is-selected' : ''} ${q.status === 'needsReview' ? 'is-review' : ''}" style="--pqb-accent:${accent};" data-pqb-card="${esc(raw.id)}">
        <div class="pqb-card-hdr">
          <div class="pqb-meta-line">
            <input type="checkbox" class="qbank-select-chk" data-qbank-sel="${esc(raw.id)}" ${isSel ? 'checked' : ''} style="accent-color:#be123c;margin:0;cursor:pointer;" />
            <span class="pqb-num">#${numStr}</span>
            ${examLbl ? `<span class="pqb-pill pqb-pill-exam">${esc(examLbl)}</span>` : ''}
            ${q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">⚠ রিভিউ</span>` : (q.status === 'draft' ? `<span class="pqb-pill">ড্রাফট</span>` : '')}
          </div>
          <div class="pqb-card-acts">
            ${tapped !== null ? `<button type="button" class="pqb-ico-btn pqb-ico-reset" data-pqb-reset="${esc(raw.id)}" title="উত্তর রিসেট করো" aria-label="উত্তর রিসেট করো"><span class="palla-ico palla-ico-spin-tap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5"/></svg></span></button>` : ''}
            <button type="button" class="pqb-ico-btn pqb-ico-bm ${isBookmarked ? 'is-saved' : ''}" data-pqb-bookmark="${esc(raw.id)}" title="${isBookmarked ? 'বুকমার্ক সরাও' : 'বুকমার্ক করো'}" aria-label="বুকমার্ক"><svg width="13" height="13" viewBox="0 0 24 24" fill="${isBookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg></button>
            <button type="button" class="pqb-ico-btn" data-pqb-edit="${esc(raw.id)}" title="এডিট / ছবি যোগ করো" aria-label="এডিট"><svg class="rw-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/></svg></button>
            <button type="button" class="pqb-ico-btn" data-pqb-draft="${esc(raw.id)}" title="ড্রাফটে" aria-label="ড্রাফটে পাঠাও"><svg class="rw-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v5h5M9 14h6m-3-3v6"/></svg></button>
            <button type="button" class="pqb-ico-btn pqb-ico-del" data-pqb-del="${esc(raw.id)}" title="মুছো" aria-label="মুছো"><svg class="rw-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16m-11 0V4h6v3m-9 0 1 13h10l1-13M10 10v6m4-6v6"/></svg></button>
          </div>
        </div>

        <details class="question-meta">
          <summary>প্রশ্নের তথ্য</summary>
          <div class="pqb-meta-line">
            ${q.timeSec ? `<span class="pqb-pill pqb-pill-time">${bn(q.timeSec)}s</span>` : ''}
            ${q.type === 'written' ? `<span class="pqb-pill" style="border-color:rgba(217,70,239,0.45);background:rgba(192,38,211,0.14);color:#f0abfc;">লিখিত${q.marks ? ` • ${bn(q.marks)}` : ''}</span>` : ((q.options || []).length === 5 ? `<span class="pqb-pill" style="border-color:rgba(56,189,248,0.45);background:rgba(14,165,233,0.14);color:#bae6fd;">৫ অপশন</span>` : '')}
            ${topicShort ? `<span class="pqb-pill pqb-pill-topic" title="${esc(t0.canonicalPath || topicShort)}">${esc(topicShort)}</span>` : ''}
            ${hasQMedia ? `<span class="pqb-pill pqb-pill-svg">প্রশ্নচিত্র</span>` : ''}
            ${hasOptImg ? `<span class="pqb-pill pqb-pill-svg">অপশন চিত্র</span>` : ''}
            ${hasEMedia ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা</span>` : ''}
          </div>
        </details>
        <div class="pqb-stem">${richMath(q.stem)}</div>

        ${hasQMedia && E ? (() => {
          const isDupTblSvg = Boolean(qMedia.svg && E.hasMarkdownPipeTable?.(q.stem) && E.isDuplicateTableSvg?.(qMedia.svg));
          const mediaHtml = E.renderQuestionMediaHtml(qMedia, { alt: 'প্রশ্ন চিত্র', zoomAttr: `data-pqb-zoom-media="q:${esc(raw.id)}"` });
          if (isDupTblSvg) {
            return `<details class="pqb-dup-svg-toggle"><summary>মূল চিত্র (SVG ছক) দেখো</summary>${mediaHtml}</details>`;
          }
          return mediaHtml;
        })() : ''}

        ${q.type === 'written' ? `
          <div class="pqb-study-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div class="pqb-study-lbl">লিখিত সমাধান${q.marks ? ` (পূর্ণমান: ${bn(q.marks)})` : ''}</div>
              ${!ui.showAnswers ? `<button type="button" class="pqb-btn" style="height:26px;font-size:10.5px;padding:0 8px;" data-pqb-opt-q="${esc(raw.id)}" data-pqb-opt-i="0">${tapped !== null ? 'লুকাও' : 'উত্তর দেখো'}</button>` : ''}
            </div>
            ${showAns ? `
              ${Array.isArray(q.solutionSteps) && q.solutionSteps.length ? `<div class="pqb-written-prose" style="display:flex;flex-direction:column;gap:5px;font-size:var(--pqb-opt-px,13px);line-height:var(--pqb-lh,1.62);">${q.solutionSteps.map((st) => stripStepPrefix(st)).filter(Boolean).map((st) => `<div>${richMathInline(st)}</div>`).join('')}</div>` : ''}
              <div class="pqb-written-ans-row">
                <span style="opacity:0.88;white-space:nowrap;">উত্তর:</span>
                <span style="min-width:0;overflow-x:auto;">${richMathInline(q.finalAnswer || q.writtenAnswer || '—')}</span>
              </div>
            ` : '<em style="color:#64748b;font-size:12px;">সমাধান দেখতে "উত্তর দেখো" বা উপরে "উত্তর" বাটন চাপো।</em>'}
          </div>
        ` : `
          <div class="pqb-opts-grid">
            ${(q.options || []).map((opt, oi) => {
              const isCorr = oi === q.correctIndex;
              const isWrong = Number.isInteger(q.correctIndex) && tapped === oi && !isCorr;
              const cls = showAns ? (isCorr ? 'is-correct' : (isWrong ? 'is-wrong-pick' : '')) : '';
              const om = opt.media || {};
              const omHtml = (om.svg || om.imageUrl) && E
                ? `<div class="pqb-opt-media" data-pqb-zoom-opt="${esc(raw.id)}:${oi}" title="অপশন চিত্র বড় করো">${om.svg ? E.sanitizeSvg(om.svg) : `<img src="${esc(om.imageUrl)}" alt="অপশন ${esc(opt.label || OPT_LBL[oi])}" loading="lazy" decoding="async" onerror="this.parentElement.remove()" />`}</div>`
                : '';
              return `
                <button type="button" class="pqb-opt ${cls}" data-shape="${oi}" data-pqb-opt-q="${esc(raw.id)}" data-pqb-opt-i="${oi}">
                  <div class="pqb-opt-head">
                    <span class="pqb-opt-key">${esc(opt.label || OPT_LBL[oi] || String(oi + 1))}</span>
                    <span class="pqb-opt-txt">${opt.text ? richMathInline(opt.text) : (omHtml ? '' : '—')}</span>
                  </div>
                  ${omHtml}
                  ${showAns && opt.rationale ? `<div class="pqb-opt-rat">${richMath(opt.rationale)}</div>` : ''}
                </button>`;
            }).join('')}
          </div>
        `}

        ${hasStudy ? `
          <div class="pqb-card-foot">
            <div class="pqb-foot-bar">
              <button type="button" class="pqb-btn" style="height:28px;font-size:10.5px;" data-pqb-foot-toggle="${esc(raw.id)}" aria-expanded="${footOpen ? 'true' : 'false'}">
                ${footOpen ? '▾ ব্যাখ্যা লুকাও' : '▸ ব্যাখ্যা'}
              </button>
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                ${(() => {
                  const altCnt = (q.alternatives && q.alternatives.length) || (window.PallaQuickPeek?.extractAltText?.(raw)?.length || 0);
                  return altCnt ? `<button type="button" class="pqb-pill pqp-btn-chip pqp-chip-alt" data-qp-kind="alt" data-qp-qid="${esc(raw.id)}" aria-label="বিকল্প কৌশল দেখো">✦ ${bn(altCnt)} বিকল্প</button>` : '';
                })()}
                ${q.twists && q.twists.length ? `<button type="button" class="pqb-pill pqp-btn-chip pqp-chip-twist" data-qp-kind="twist" data-qp-qid="${esc(raw.id)}" aria-label="টুইস্ট দেখো">⚡ ${bn(q.twists.length)} টুইস্ট</button>` : ''}
                ${cvLinks.graphIds.length ? `<button type="button" class="palla-link-chip is-graph pqp-btn-chip" data-qp-kind="graph" data-qp-id="${esc(cvLinks.graphIds[0])}" data-qp-qid="${esc(raw.id)}" data-cv-open="graph" data-cv-id="${esc(cvLinks.graphIds[0])}" data-cv-from-q="${esc(raw.id)}" aria-label="গ্রাফ দেখো">∿ গ্রাফ (${bn(cvLinks.graphIds.length)})</button>` : `<button type="button" class="palla-link-chip is-graph" data-pqb-extract-graph="${esc(raw.id)}" title="এই প্রশ্ন থেকে গ্রাফ ভান্ডারে এক্সট্রাক্ট/তৈরি করো">∿ গ্রাফ +</button>`}
                ${cvLinks.flowchartIds.length ? `<button type="button" class="palla-link-chip is-flow pqp-btn-chip" data-qp-kind="flow" data-qp-id="${esc(cvLinks.flowchartIds[0])}" data-qp-qid="${esc(raw.id)}" data-cv-open="flow" data-cv-id="${esc(cvLinks.flowchartIds[0])}" data-cv-from-q="${esc(raw.id)}" aria-label="ভিজ্যুয়াল ফ্লোচার্ট দেখো">ফ্লোচার্ট</button>` : ''}
                ${(q.formulas && q.formulas.length) || (q.topics && q.topics.length) ? `<button type="button" class="palla-link-chip is-formula" data-pqb-goto-formula="${esc(raw.id)}" aria-label="সংশ্লিষ্ট সূত্র দেখো">∑ সূত্র</button>` : ''}
              </div>
            </div>
            <div class="pqb-study-wrap${footOpen ? ' is-open' : ''}" aria-hidden="${footOpen ? 'false' : 'true'}">
              <div class="pqb-study-inner"${footOpen ? ' data-pqb-loaded="1"' : ''}>
                ${footOpen ? buildStudyBoxInnerHtml(raw, q, eMedia, hasEMedia, E) : ''}
              </div>
            </div>
          </div>` : ''}
      </article>`;
  }

  function renderCardsAndPager(filtered) {
    const listEl = document.getElementById('qbank-questions-list');
    const pagerEl = document.getElementById('palla-qb-pagination');
    if (!listEl) return;
    listEl.className = `pqb-cards-grid ${ui.cols === 2 ? 'pqb-cols-2' : ''}`;
    const pSize = ui.pageSize > 0 ? ui.pageSize : Math.max(1, filtered.length);
    const totalPages = ui.pageSize > 0 ? Math.max(1, Math.ceil(filtered.length / pSize)) : 1;
    if (ui.page > totalPages) ui.page = totalPages;

    if (!filtered.length) {
      listEl.innerHTML = `<div style="grid-column:1/-1;border-radius:14px;border:1px dashed #253349;padding:34px 18px;text-align:center;color:#94a3b8;font-size:13px;"><div style="font-weight:800;margin-bottom:6px;">এই ফিল্টারে কোনো প্রশ্ন নেই</div>${hasActiveFilters() || ui.quickQueue !== 'all' ? `<button type="button" class="pqb-btn pqb-btn-sky" id="pqb-empty-reset">ফিল্টার রিসেট করো</button>` : `<button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-empty-add">+ প্রশ্ন যোগ করো</button>`}</div>`;
      if (pagerEl) pagerEl.innerHTML = '';
      document.getElementById('pqb-empty-reset')?.addEventListener('click', () => { ui.quickQueue = 'all'; resetFilters(); });
      document.getElementById('pqb-empty-add')?.addEventListener('click', () => openDrawer('paste'));
      return;
    }

    const start = (ui.page - 1) * pSize;
    const slice = filtered.slice(start, start + pSize);
    listEl.innerHTML = slice.map((q, i) => buildCardHtml(q, start + i, getSelectedIds())).join('');
    bindCardEvents(listEl);

    if (pagerEl) {
      if (totalPages <= 1) {
        pagerEl.innerHTML = `<span>মোট ${bn(filtered.length)}টি প্রশ্ন প্রদর্শিত</span>`;
      } else {
        pagerEl.innerHTML = `
          <button type="button" class="pqb-btn" id="pqb-pg-prev" ${ui.page <= 1 ? 'disabled style="opacity:0.4;"' : ''}>‹ পূর্ববর্তী</button>
          <span style="font-weight:700;padding:0 6px;">পেজ ${bn(ui.page)} / ${bn(totalPages)} (${bn(filtered.length)}টি)</span>
          <button type="button" class="pqb-btn" id="pqb-pg-next" ${ui.page >= totalPages ? 'disabled style="opacity:0.4;"' : ''}>পরবর্তী ›</button>
          <button type="button" class="pqb-btn pqb-btn-sky" id="pqb-pg-show-all">সব দেখাও (${bn(filtered.length)})</button>`;
        document.getElementById('pqb-pg-prev')?.addEventListener('click', () => { if (ui.page > 1) { ui.page--; refreshView(); document.getElementById('view-qbank')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
        document.getElementById('pqb-pg-next')?.addEventListener('click', () => { if (ui.page < totalPages) { ui.page++; refreshView(); document.getElementById('view-qbank')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
        document.getElementById('pqb-pg-show-all')?.addEventListener('click', () => { ui.pageSize = 0; ui.page = 1; refreshView(); });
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
    updateLiveAccuracyUI();
    if (opts && opts.keepFocusSearch) {
      const sEl = document.getElementById('pqb-ui-search');
      if (sEl) { sEl.focus(); if (typeof opts.caret === 'number') try { sEl.setSelectionRange(opts.caret, opts.caret); } catch (e) {} }
    }
  }

  /* ---- Lightboxes & Key Modal (delegates zoom/pan to PallaLightbox when available!) ---- */
  function openLightboxSvg(svgMarkup) {
    const clean = E ? E.sanitizeSvg(svgMarkup) : svgMarkup;
    if (!clean) return;
    if (window.PallaLightbox?.open) { window.PallaLightbox.open({ svg: clean, title: 'চিত্র / SVG প্রিভিউ' }); return; }
    const bd = document.createElement('div'); bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal" style="max-width:760px;"><div class="pqb-dhdr"><strong style="font-size:13px;">চিত্র / SVG প্রিভিউ</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div><div class="pqb-dbody" style="background:#080d18;align-items:center;justify-content:center;min-height:220px;"><div style="width:100%;max-width:680px;">${clean.replace(/max-height:\s*\d+px;?/gi, '')}</div></div></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }
  function openLightboxImg(src) {
    if (window.PallaLightbox?.open) { window.PallaLightbox.open({ imageUrl: src, title: 'চিত্র প্রিভিউ' }); return; }
    const bd = document.createElement('div'); bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal" style="max-width:760px;"><div class="pqb-dhdr"><strong style="font-size:13px;">চিত্র প্রিভিউ</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div><div class="pqb-dbody" style="background:#080d18;align-items:center;"><img src="${esc(src)}" style="max-width:100%;max-height:72vh;border-radius:10px;" /></div></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }
  function openKeyModal() {
    document.getElementById('pqb-key-modal-bd')?.remove();
    const cur = (typeof window.getSavedGeminiApiKey === 'function' ? window.getSavedGeminiApiKey() : (document.getElementById('qbank-gemini-key-input')?.value || '')) || '';
    const bd = document.createElement('div'); bd.id = 'pqb-key-modal-bd'; bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal pqb-modal-sm"><div class="pqb-dhdr"><strong style="font-size:13.5px;">Gemini API Key সেটিংস</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div><div class="pqb-dbody"><div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">API Key কেবল আপনার ব্রাউজারের <code>localStorage</code>-এ থাকে।</div><input id="pqb-modal-key-inp" type="password" autocomplete="new-password" class="pqb-inp" style="width:100%;" placeholder="AIza..." value="${esc(cur)}" /><div style="display:flex;justify-content:space-between;gap:8px;"><button type="button" class="pqb-btn pqb-btn-danger" id="pqb-modal-key-clear">কী মুছো</button><button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-modal-key-save">সেভ করো</button></div></div></div>`;
    const saveKey = (v) => {
      const inp = document.getElementById('qbank-gemini-key-input'), btn = document.getElementById('qbank-save-gemini-key-btn');
      if (inp) inp.value = v; if (btn) btn.click(); else if (typeof window.saveGeminiApiKey === 'function') window.saveGeminiApiKey(v);
      bd.remove();
    };
    bd.querySelector('#pqb-modal-key-save').addEventListener('click', () => saveKey(bd.querySelector('#pqb-modal-key-inp').value.trim()));
    bd.querySelector('#pqb-modal-key-clear').addEventListener('click', () => saveKey(''));
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  /* ---- 4-Tab Slide-Over Drawer (Paste | AI Generate | JSON | Manual/Edit w/ OPTION IMAGES!) ---- */
  function parkLegacyGeneratePanel() {
    const gen = document.getElementById('qbank-panel-generate'), mount = document.getElementById('palla-qb-legacy-mount');
    if (gen && mount && gen.parentNode !== mount) mount.appendChild(gen);
  }
  const editorPaths = {
    paste:'M9 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 12h8m-8 4h5',
    generate:'M10 4q1 9 8 10-7 1-8 8-1-7-8-8 7-1 8-10Zm8-2v6m-3-3h6',
    json:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    manual:'M4 20h4L21 7l-4-4L4 16zm10-14 4 4',
    close:'m6 6 12 12M6 18 18 6',
    guide:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    copy:'M9 8h11v13H9zM5 16H4V3h11v1',
    plus:'M12 5v14M5 12h14',
    next:'M4 12h16m-7-7 7 7-7 7',
    expand:'m6 9 6 6 6-6',
    upload:'M4 16v4h16v-4M12 15V3m-5 5 5-5 5 5',
    download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5'
  };
  const editorIcon = name => `<svg class="qe-icon" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${editorPaths[name]}"/></svg>`;
  function closeDrawer() {
    const bd = document.getElementById('pqb-drawer-bd');
    parkLegacyGeneratePanel();
    bd?.remove();
    document.documentElement.removeAttribute('data-editing-bank');
    ui.editId = null;
    bd?.returnTo?.focus?.({preventScroll:true});
  }

  function openDrawer(tab, editRecord) {
    closePopovers(); closeDrawer();
    ui.drawerTab = tab || 'paste'; ui.editId = editRecord ? editRecord.id : null;
    const bd = document.createElement('div'); bd.id = 'pqb-drawer-bd'; bd.className = 'pqb-backdrop';
    bd.returnTo = document.activeElement;
    const tabs = [['paste','পেস্ট'],['generate','AI তৈরি'],['json','JSON'],['manual',editRecord ? 'এডিট' : 'নিজে লিখি']];
    bd.innerHTML = `<div class="pqb-drawer" role="dialog" aria-modal="true" aria-labelledby="qe-title">
      <div class="pqb-dhdr"><h2 id="qe-title">${editRecord ? 'প্রশ্ন ও ছবি সম্পাদনা' : 'প্রশ্ন যোগ করো'}</h2>
      <button type="button" aria-label="বন্ধ করো" class="pqb-ico-btn" data-close="1">${editorIcon('close')}</button></div>
      <div class="pqb-tabs" role="tablist" aria-label="প্রশ্ন যোগের পদ্ধতি">${tabs.map(([key,label]) =>
        `<button type="button" role="tab" aria-controls="pqb-drawer-body" id="qe-tab-${key}" class="pqb-tab" data-tab="${key}">${editorIcon(key)}${label}</button>`).join('')}</div>
      <div class="pqb-dbody" role="tabpanel" id="pqb-drawer-body"></div></div>`;
    bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('[data-close]')) closeDrawer(); });
    // Keep live input nodes (including selected files) for this drawer session only.
    const drafts = new Map();
    const buttons = [...bd.querySelectorAll('.pqb-tab')];
    function selectTab(key) {
      if (key === ui.drawerTab) return;
      const body = bd.querySelector('#pqb-drawer-body');
      if (ui.drawerTab === 'generate') parkLegacyGeneratePanel();
      else drafts.set(ui.drawerTab, {body, scroll:body.scrollTop});
      const saved = drafts.get(key);
      ui.drawerTab = key;
      body.replaceWith(saved?.body || body.cloneNode(false));
      if (saved) {
        syncEditorTabs(bd);
        saved.body.scrollTop = saved.scroll;
      } else renderDrawerContent(bd, editRecord);
    }
    buttons.forEach(b => b.addEventListener('click', () => selectTab(b.dataset.tab)));
    bd.addEventListener('keydown', e => {
      const idx = buttons.indexOf(e.target);
      if (idx !== -1 && ['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) {
        e.preventDefault(); e.stopPropagation();
        const next = buttons[{Home:0, End:3, ArrowLeft:(idx+3)%4, ArrowRight:(idx+1)%4}[e.key]];
        next.focus(); selectTab(next.dataset.tab);
      }
      if (e.key === 'Tab') {
        const focusable = [...bd.querySelectorAll('button,input,textarea,select,a[href],[tabindex]')].filter(el => el.tabIndex>=0 && !el.disabled && el.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (e.target === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      }
    });
    document.body.appendChild(bd);
    document.documentElement.setAttribute('data-editing-bank', '');
    renderDrawerContent(bd, editRecord);
    bd.querySelector('.pqb-tab.is-active').focus({preventScroll:true});
  }
  function syncEditorTabs(bd) {
    bd.querySelectorAll('.pqb-tab').forEach(t => {
      const selected = t.dataset.tab === ui.drawerTab;
      t.classList.toggle('is-active',selected);
      t.setAttribute('aria-selected',String(selected));
      t.tabIndex = selected ? 0 : -1;
    });
    bd.querySelector('#pqb-drawer-body').setAttribute('aria-labelledby','qe-tab-'+ui.drawerTab);
  }
  function renderDrawerContent(bd, editRecord) {
    syncEditorTabs(bd);
    const body = bd.querySelector('#pqb-drawer-body'); body.innerHTML = '';

    if (ui.drawerTab === 'paste') {

      const getSampleText = () => {
        if (!E) return '';
        if (ui.sampleTab === 'mcq5') return E.CANONICAL_SAMPLE_5OPT_TEXT || E.CANONICAL_SAMPLE_TEXT;
        if (ui.sampleTab === 'written') return E.CANONICAL_SAMPLE_WRITTEN_TEXT || E.CANONICAL_SAMPLE_TEXT;
        return E.CANONICAL_SAMPLE_TEXT || '';
      };
      const rulesHtml = (E?.FORMAT_RULES_BN || []).map((r) => `<li>${esc(r).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</li>`).join('');
      body.innerHTML = `
        <section class="qe-compose">
          <div class="qe-line"><label for="pqb-d-paste-ta">প্রশ্ন পেস্ট করো</label><span id="pqb-d-paste-count" aria-live="polite"></span></div>
          <textarea id="pqb-d-paste-ta" rows="8" class="pqb-ta" spellcheck="false" placeholder="১. [পরীক্ষা: বুয়েট ২৪–২৫ | সময়: 30s]&#10;প্রশ্ন: …&#10;ক) …   খ) …   গ) …   ঘ) …&#10;উত্তর: গ"></textarea>
          <div class="qe-actions">
            <button type="button" id="pqb-d-preview-btn" class="pqb-btn pqb-btn-exam">প্রিভিউ ও যাচাই ${editorIcon('next')}</button>
            <button type="button" id="pqb-d-quick-save-btn" class="pqb-btn" title="যাচাই করে সেভ করো">দ্রুত সেভ</button>
          </div>
        </section>
        <section class="pqb-box qe-samples">
          <h3>নমুনা প্রশ্ন</h3>
          <div class="qe-types">${[['mcq4','৪ অপশন'],['mcq5','৫ অপশন'],['written','লিখিত']].map(([k,label])=>
              `<button type="button" class="pqb-btn" aria-pressed="${ui.sampleTab===k}" data-pqb-stab="${k}">${label}</button>`).join('')}</div>
          <div class="qe-tools">
            <button type="button" id="pqb-d-insert-sample" class="pqb-btn">${editorIcon('plus')}নমুনা বসাও</button>
            <button type="button" id="pqb-d-copy-sample" class="pqb-btn">${editorIcon('copy')}কপি</button>
            <button type="button" id="pqb-d-toggle-sample" class="pqb-btn" aria-controls="pqb-d-sample-wrap" aria-expanded="${ui.sampleOpen}">দেখো ${editorIcon('expand')}</button>
          </div>
          <div id="pqb-d-sample-wrap" class="${ui.sampleOpen ? '' : 'hidden'}">
            <pre id="pqb-d-sample-pre" class="pqb-sample-pre">${esc(getSampleText())}</pre>
            <div class="pqb-svg-frame ${ui.sampleTab === 'written' ? 'hidden' : ''}" style="margin:0 auto;max-width:340px;">${E ? E.sanitizeSvg(E.SAMPLE_SVG) : ''}</div>
          </div>
        </section>
        <section class="pqb-box qe-guide">
          <button type="button" id="pqb-d-toggle-guide" class="pqb-btn" aria-controls="pqb-d-guide-body" aria-expanded="${ui.formatGuideOpen}">${editorIcon('guide')}ফরম্যাট গাইড ও AI প্রম্পট ${editorIcon('expand')}</button>
          <div id="pqb-d-guide-body" class="${ui.formatGuideOpen ? '' : 'hidden'}">
            <button type="button" id="pqb-d-copy-prompt" class="pqb-btn">${editorIcon('generate')}AI ট্যাগিং প্রম্পট কপি</button>
            <ol class="pqb-rule-list">${rulesHtml}</ol>
          </div>
        </section>`;
      const ta = body.querySelector('#pqb-d-paste-ta');
      function expand(id,open) {
        const button=body.querySelector('#pqb-d-toggle-'+id);
        button.setAttribute('aria-expanded',String(open));
        body.querySelector('#'+button.getAttribute('aria-controls')).classList.toggle('hidden',!open);
        if (open) button.scrollIntoView({block:'nearest'});
      }
      body.querySelector('#pqb-d-toggle-guide').onclick = e => {
        expand('guide',ui.formatGuideOpen = !ui.formatGuideOpen);
        if (ui.formatGuideOpen) e.currentTarget.scrollIntoView({block:'start'});
      };
      body.querySelector('#pqb-d-toggle-sample').onclick = () => expand('sample',ui.sampleOpen = !ui.sampleOpen);
      body.querySelectorAll('[data-pqb-stab]').forEach(sb => sb.addEventListener('click', () => {
        ui.sampleTab = sb.dataset.pqbStab;
        body.querySelectorAll('[data-pqb-stab]').forEach(b=>b.setAttribute('aria-pressed',String(b===sb)));
        body.querySelector('#pqb-d-sample-pre').textContent = getSampleText();
        body.querySelector('.pqb-svg-frame').classList.toggle('hidden',ui.sampleTab==='written');
        expand('sample',ui.sampleOpen=true);
      }));
      body.querySelector('#pqb-d-insert-sample').addEventListener('click', () => { ta.value = getSampleText(); ta.dispatchEvent(new Event('input')); toast('নমুনা বসানো হয়েছে!', 'success'); });
      body.querySelector('#pqb-d-copy-sample').addEventListener('click', () => copyText(getSampleText(), 'নমুনা কপি হয়েছে!'));
      body.querySelector('#pqb-d-copy-prompt').addEventListener('click', () => {
        const frms = (window.PallaStore && window.PallaStore.getAllFormulas && window.PallaStore.getAllFormulas()) || [];
        copyText(E ? E.buildAiPrompt(getFormulaTaxonomy(), frms) : '', 'AI ট্যাগিং প্রম্পট কপি হয়েছে!');
      });
      ta.addEventListener('input', () => { const h = (ta.value.match(/^[ \t]*(?:[০-৯0-9]+\.\s*\[|(?:Q|প্রশ্ন)\s*[০-৯0-9]+[\.\:\-])/gim) || []).length; body.querySelector('#pqb-d-paste-count').textContent = h ? `~${bn(h)}টি প্রশ্ন শনাক্ত` : ''; });
      const parseWithAutoTopic = (raw) => {
        const parsed = E ? E.parseQuestionsOffline(raw) : [];
        return C ? C.classifyBatch(parsed, { overwrite: false }).questions : parsed;
      };
      // Both import paths must pass staging before the bank is modified.
      const review = event => {
        const quick = event.currentTarget.id === 'pqb-d-quick-save-btn';
        const raw = ta.value.trim();
        if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); ta.focus(); return; }
        if (body.hasAttribute('aria-busy')) return;
        body.setAttribute('aria-busy','true');
        requestAnimationFrame(() => setTimeout(() => {
          body.removeAttribute('aria-busy');
          if (!body.isConnected || ta.value.trim() !== raw) return;
          const parsed = parseWithAutoTopic(raw);
          if (!parsed.length) { toast('বৈধ প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
          openStagingModal(parsed, { sourceLabel: 'পেস্ট ও পার্স', onSaved: () => { ta.value = ''; closeDrawer(); } });
          if (quick && !parsed.some(q=>q.status==='needsReview')) {
            document.querySelector('#pqb-st-commit:not(:disabled)')?.focus({preventScroll:true});
          }
        },0));
      };
      body.querySelector('#pqb-d-preview-btn').onclick = review;
      body.querySelector('#pqb-d-quick-save-btn').onclick = review;
    }
    else if (ui.drawerTab === 'generate') {
      const box = document.createElement('div'); box.className = 'pqb-box';
      const gen = document.getElementById('qbank-panel-generate');
      if (gen) { gen.classList.remove('hidden'); box.appendChild(gen); }
      body.appendChild(box);
    }
    else if (ui.drawerTab === 'json') {
      body.innerHTML = `<div class="pqb-box space-y-2.5"><strong style="font-size:12.5px;">JSON ইমপোর্ট বা এক্সপোর্ট</strong><label for="qbank-import-json-input" class="pqb-btn pqb-btn-sky" style="height:36px;justify-content:center;cursor:pointer;">${editorIcon('upload')} JSON ফাইল বাছাই</label><textarea id="pqb-d-json-ta" rows="8" class="pqb-ta" placeholder='[{"question":"...","options":["..."],"correctIndex":0}]'></textarea><div style="display:flex;gap:6px;"><button type="button" id="pqb-d-json-preview" class="pqb-btn pqb-btn-exam" style="flex:1;height:36px;justify-content:center;">${editorIcon('next')} প্রিভিউ</button><button type="button" id="pqb-d-json-export" class="pqb-btn pqb-btn-sky" style="height:36px;">${editorIcon('download')} এক্সপোর্ট</button></div></div>`;
      body.querySelector('#pqb-d-json-preview').addEventListener('click', async () => {
        if (body.hasAttribute('aria-busy')) return;
        body.setAttribute('aria-busy','true');
        await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
        body.removeAttribute('aria-busy');
        if (!body.isConnected) return;
        try {
          const rawJson = body.querySelector('#pqb-d-json-ta').value.trim();
          const parsed = (window.PallaQBEngine && window.PallaQBEngine.safeJsonParse) ? window.PallaQBEngine.safeJsonParse(rawJson) : JSON.parse(rawJson);
          const arr = Array.isArray(parsed) ? parsed : (parsed.questions || []);
          if (!arr.length) { toast('প্রশ্ন অ্যারে নেই!', 'error'); return; }
          openStagingModal(arr.map((x) => getNorm(x)), { sourceLabel: 'JSON পেস্ট', onSaved: closeDrawer });
        } catch (e) { toast('অবৈধ JSON!', 'error'); }
      });
      body.querySelector('#pqb-d-json-export').addEventListener('click', () => document.getElementById('qbank-export-json-btn')?.click());
    }
    else if (ui.drawerTab === 'manual') {
      const q = editRecord ? getNorm(editRecord) : null;
      if (q && !bd.__modeInit) {
        ui.manualMode = q.type === 'written' ? 'written' : 'mcq';
        bd.__modeInit = true;
      }
      let isWrittenMode = ui.manualMode === 'written';
      let hasOpt5 = Boolean(q && q.options && q.options.length >= 5);
      const t0 = q && q.topics && q.topics[0] ? q.topics[0] : { subject: 'উচ্চতর গণিত', paper: '১ম পত্র', chapter: '', subtopic: '' };
      const e0 = q && q.exams && q.exams[0] ? q.exams[0] : { institution: 'BUET', year: '24-25' };
      const optMedias = [0, 1, 2, 3, 4].map((i) => ({
        svg: (q && q.options[i]?.media?.svg) || '',
        imageUrl: (q && q.options[i]?.media?.imageUrl) || ''
      }));
      let stemMedia = { svg: (q && q.questionMedia?.svg) || '', imageUrl: (q && q.questionMedia?.imageUrl) || '' };
      let expMedia = { svg: (q && q.explanationMedia?.svg) || '', imageUrl: (q && q.explanationMedia?.imageUrl) || '' };

      body.innerHTML = `
        <div class="pqb-box space-y-2.5">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="pqb-btn ${!isWrittenMode ? 'is-on' : ''}" id="pqb-m-mode-mcq" style="height:32px;justify-content:center;font-weight:800;">MCQ প্রশ্ন যোগ</button>
            <button type="button" class="pqb-btn ${isWrittenMode ? 'is-on' : ''}" id="pqb-m-mode-written" style="height:32px;justify-content:center;font-weight:800;">লিখিত প্রশ্ন যোগ</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">
            <input id="pqb-m-inst" class="pqb-inp" placeholder="পরীক্ষা (BUET)" value="${esc(e0.institution)}" />
            <input id="pqb-m-year" class="pqb-inp" placeholder="সাল" value="${esc(e0.year)}" />
            <input id="pqb-m-time" type="number" min="5" max="600" class="pqb-inp" placeholder="সময় (s)" value="${esc(q ? q.timeSec : (isWrittenMode ? 180 : 30))}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <select id="pqb-m-subj" class="pqb-sel" style="max-width:none;">
              ${['পদার্থবিজ্ঞান', 'রসায়ন', 'উচ্চতর গণিত', 'জীববিজ্ঞান', 'আইসিটি', 'ইংরেজি'].map((s) => `<option value="${s}" ${normSubj(t0.subject) === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <select id="pqb-m-paper" class="pqb-sel" style="max-width:none;">
              <option value="১ম পত্র" ${normPaper(t0.paper) !== '২য় পত্র' ? 'selected' : ''}>১ম পত্র</option>
              <option value="২য় পত্র" ${normPaper(t0.paper) === '২য় পত্র' ? 'selected' : ''}>২য় পত্র</option>
            </select>
            <input id="pqb-m-ch" class="pqb-inp" placeholder="অধ্যায়" value="${esc(t0.chapter)}" />
            <input id="pqb-m-sub" class="pqb-inp" placeholder="সাব-টপিক" value="${esc(t0.subtopic)}" />
          </div>
          <div>
            <div style="font-size:10.5px;color:#94a3b8;font-weight:700;margin-bottom:3px;">প্রশ্ন (ইনলাইনে <code>$...$</code>)</div>
            <textarea id="pqb-m-stem" rows="2" class="pqb-ta">${esc(q ? q.stem : '')}</textarea>
          </div>

          <!-- Stem Pre-Answer Image / SVG Upload -->
          <div class="pqb-opt-edit-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:11px;font-weight:700;color:#7dd3fc;">প্রশ্নচিত্র (উত্তরের আগে দেখাবে)</span>
              <label class="pqb-btn pqb-btn-sky" style="height:25px;font-size:10.5px;cursor:pointer;">আপলোড<input type="file" accept="image/*,.svg" id="pqb-m-qfile" class="hidden" /></label>
            </div>
            <div style="display:flex;gap:5px;"><input id="pqb-m-qimg-inp" class="pqb-inp" style="flex:1;height:29px;font-size:11px;" placeholder="ছবি URL বা <svg>...</svg> পেস্ট করো" value="${esc(stemMedia.svg || stemMedia.imageUrl || '')}" /><button type="button" class="pqb-ico-btn" id="pqb-m-qimg-clr" title="সরাও">${editorIcon('close')}</button></div>
            <div id="pqb-m-qimg-prev"></div>
          </div>

          <div id="qe-written" class="pqb-opt-edit-card space-y-2 ${isWrittenMode ? '' : 'hidden'}" style="border-color:rgba(217,70,239,0.4);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span style="font-size:11px;font-weight:800;color:#f0abfc;">লিখিত উত্তর ও সমাধান</span>
              <label style="font-size:11px;display:inline-flex;align-items:center;gap:5px;">পূর্ণমান <input id="pqb-m-marks" type="number" step="0.5" min="0.5" max="100" class="pqb-inp" style="width:68px;height:26px;" value="${esc(q && q.marks ? q.marks : 10)}" /></label>
            </div>
            <textarea id="pqb-m-wsteps" rows="4" class="pqb-ta" placeholder="ধাপে ধাপে সমাধান (প্রতি লাইনে ১টি ধাপ, LaTeX: $...$)">${esc(q ? (Array.isArray(q.solutionSteps) && q.solutionSteps.length ? q.solutionSteps.join('\n') : (q.writtenSteps || '')) : '')}</textarea>
            <input id="pqb-m-wans" class="pqb-inp" style="width:100%;" placeholder="চূড়ান্ত উত্তর (যেমন: 14 m/s²)" value="${esc(q ? (q.finalAnswer || q.writtenAnswer || '') : '')}" />
          </div>
          <div id="qe-choice" class="space-y-2 ${isWrittenMode ? 'hidden' : ''}">
          <!-- 4 Options DEFAULT (ক–ঘ) + OPTIONAL 5th Option (ঙ) Per Question! -->
          <div style="font-size:11px;font-weight:800;color:#5eead4;">অপশনসমূহ (ডিফল্ট ৪টি • প্রয়োজনে ৫ম অপশন ঙ যোগ করো)</div>
          <div class="space-y-2" id="pqb-m-opts-list">
            ${[0, 1, 2, 3, 4].map((i) => `
              <div class="pqb-opt-edit-card ${i === 4 && !hasOpt5 ? 'hidden' : ''}" id="pqb-m-opt-card-${i}">
                <div style="display:grid;grid-template-columns:${i === 4 ? '38px 1fr 1fr 44px' : '34px 1fr 1fr'};gap:5px;align-items:center;">
                  <label style="display:flex;align-items:center;gap:3px;font-size:11.5px;font-weight:800;cursor:pointer;">
                    <input type="radio" name="pqb-m-ans" value="${i}" ${(q && q.correctIndex === i) ? 'checked' : ''} style="accent-color:#10b981;" />${OPT_LBL[i]}
                  </label>
                  <input id="pqb-m-opt-${i}" class="pqb-inp" style="height:30px;" placeholder="অপশন ${OPT_LBL[i]} টেক্সট/LaTeX" value="${esc(q && q.options[i] ? q.options[i].text : '')}" />
                  <input id="pqb-m-rat-${i}" class="pqb-inp" style="height:30px;" placeholder="সঠিক/ভুল কারণ" value="${esc(q && q.options[i] ? q.options[i].rationale : '')}" />
                  ${i === 4 ? `<button type="button" id="pqb-m-rm-opt5" class="pqb-ico-btn pqb-ico-del" style="width:24px;height:24px;" title="৫ম অপশন (ঙ) সরাও">${editorIcon('close')}</button>` : ''}
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                  <label class="pqb-btn" style="height:24px;font-size:10px;padding:0 8px;cursor:pointer;">${editorIcon('upload')} ছবি আপলোড<input type="file" accept="image/*,.svg" data-pqb-opt-file="${i}" class="hidden" /></label>
                  <input id="pqb-m-opt-img-${i}" class="pqb-inp" style="flex:1;min-width:130px;height:26px;font-size:10.5px;" placeholder="অপশন ${OPT_LBL[i]} ছবি URL বা <svg>..." value="${esc(optMedias[i].svg || optMedias[i].imageUrl || '')}" />
                  <button type="button" class="pqb-ico-btn" style="width:24px;height:24px;" data-pqb-opt-clr="${i}" title="ছবি সরাও">${editorIcon('close')}</button>
                </div>
                <div id="pqb-m-opt-prev-${i}"></div>
              </div>`).join('')}
          </div>
          <button type="button" id="pqb-m-add-opt5" class="pqb-btn ${hasOpt5 ? 'hidden' : ''}" style="height:28px;font-size:11px;border-style:dashed;color:#7dd3fc;">+ ৫ম অপশন (ঙ) যোগ করো</button>
          </div>

          <!-- Post-Answer Explanation & Media -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <textarea id="pqb-m-mf" rows="2" class="pqb-ta" placeholder="মূল সূত্র / ব্যাখ্যা">${esc(q?.explanation?.mainFormula || '')}</textarea>
            <textarea id="pqb-m-warn" rows="2" class="pqb-ta" placeholder="সতর্কতা">${esc(q?.explanation?.warning || '')}</textarea>
          </div>
          <div class="pqb-opt-edit-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:#f0abfc;">ব্যাখ্যার চিত্র/SVG (উত্তরের পরে দেখাবে)</span>
              <label class="pqb-btn" style="height:25px;font-size:10.5px;cursor:pointer;">আপলোড<input type="file" accept="image/*,.svg" id="pqb-m-efile" class="hidden" /></label>
            </div>
            <div style="display:flex;gap:5px;"><input id="pqb-m-eimg-inp" class="pqb-inp" style="flex:1;height:29px;font-size:11px;" placeholder="ব্যাখ্যার ছবি URL বা <svg>..." value="${esc(expMedia.svg || expMedia.imageUrl || '')}" /><button type="button" class="pqb-ico-btn" id="pqb-m-eimg-clr" aria-label="ব্যাখ্যার ছবি সরাও">${editorIcon('close')}</button></div>
            <div id="pqb-m-eimg-prev"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="pqb-m-status" class="pqb-sel"><option value="published" ${(!q || q.status === 'published') ? 'selected' : ''}>প্রকাশিত</option><option value="draft" ${q && q.status === 'draft' ? 'selected' : ''}>ড্রাফট</option><option value="needsReview" ${q && q.status === 'needsReview' ? 'selected' : ''}>রিভিউ</option></select>
            <button type="button" id="pqb-m-save" class="pqb-btn pqb-btn-exam" style="height:36px;padding:0 18px;">${q ? 'আপডেট করো' : 'সেভ করো'}</button>
          </div>
        </div>`;

      const drawPrev = (el, mObj) => {
        if (!el) return;
        if (mObj.svg && E) el.innerHTML = `<div class="pqb-opt-media" style="margin:0;max-width:200px;">${E.sanitizeSvg(mObj.svg)}</div>`;
        else if (mObj.imageUrl) el.innerHTML = `<div class="pqb-opt-media" style="margin:0;max-width:200px;"><img src="${esc(mObj.imageUrl)}" onerror="this.parentElement.remove()" /></div>`;
        else el.innerHTML = '';
      };
      const parseValToMedia = (val) => {
        const s = String(val || '').trim();
        if (!s) return { svg: '', imageUrl: '' };
        if (/<svg\b/i.test(s)) return { svg: E ? E.sanitizeSvg(s) : s, imageUrl: '' };
        return { svg: '', imageUrl: s };
      };

      // Stem media bindings
      const qInp = body.querySelector('#pqb-m-qimg-inp'), qPrev = body.querySelector('#pqb-m-qimg-prev');
      drawPrev(qPrev, stemMedia);
      qInp.addEventListener('input', () => { stemMedia = parseValToMedia(qInp.value); drawPrev(qPrev, stemMedia); });
      body.querySelector('#pqb-m-qimg-clr').addEventListener('click', () => { stemMedia = { svg: '', imageUrl: '' }; qInp.value = ''; drawPrev(qPrev, stemMedia); });
      body.querySelector('#pqb-m-qfile').addEventListener('change', async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const m = await compressImageFile(f, 520, 0.8);
        stemMedia = { svg: m.svg || '', imageUrl: m.imageUrl || '' };
        qInp.value = m.svg ? '<svg...>' : m.imageUrl; drawPrev(qPrev, stemMedia);
      });

      // Explanation media bindings
      const eInp = body.querySelector('#pqb-m-eimg-inp'), ePrev = body.querySelector('#pqb-m-eimg-prev');
      drawPrev(ePrev, expMedia);
      eInp.addEventListener('input', () => { expMedia = parseValToMedia(eInp.value); drawPrev(ePrev, expMedia); });
      body.querySelector('#pqb-m-eimg-clr').addEventListener('click', () => { expMedia = { svg: '', imageUrl: '' }; eInp.value = ''; drawPrev(ePrev, expMedia); });
      body.querySelector('#pqb-m-efile').addEventListener('change', async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const m = await compressImageFile(f, 520, 0.8);
        expMedia = { svg: m.svg || '', imageUrl: m.imageUrl || '' };
        eInp.value = m.svg ? '<svg...>' : m.imageUrl; drawPrev(ePrev, expMedia);
      });

      // Switch in place so the common fields, files and both answer drafts survive.
      function selectMode(mode) {
        const time = body.querySelector('#pqb-m-time');
        if (!q && !time.dataset.modified) time.value = mode === 'written' ? 180 : 30;
        ui.manualMode = mode;
        isWrittenMode = mode === 'written';
        body.querySelector('#qe-written').classList.toggle('hidden',!isWrittenMode);
        body.querySelector('#qe-choice').classList.toggle('hidden',isWrittenMode);
        for (const key of ['mcq','written']) {
          const b=body.querySelector('#pqb-m-mode-'+key);
          b.classList.toggle('is-on',mode===key);
          b.setAttribute('aria-pressed',String(mode===key));
        }
      }
      body.querySelector('#pqb-m-time').addEventListener('input', e => { e.target.dataset.modified='1'; });
      body.querySelector('#pqb-m-mode-mcq').onclick = () => selectMode('mcq');
      body.querySelector('#pqb-m-mode-written').onclick = () => selectMode('written');
      selectMode(ui.manualMode);

      // Optional 5th option (ঙ) toggle + safe answer reset
      const opt5Card = body.querySelector('#pqb-m-opt-card-4');
      const addOpt5Btn = body.querySelector('#pqb-m-add-opt5');
      addOpt5Btn?.addEventListener('click', () => {
        hasOpt5 = true;
        opt5Card?.classList.remove('hidden');
        addOpt5Btn.classList.add('hidden');
        body.querySelector('#pqb-m-opt-4')?.focus();
      });
      body.querySelector('#pqb-m-rm-opt5')?.addEventListener('click', () => {
        hasOpt5 = false;
        opt5Card?.classList.add('hidden');
        addOpt5Btn?.classList.remove('hidden');
        const o5 = body.querySelector('#pqb-m-opt-4'); if (o5) o5.value = '';
        const r5 = body.querySelector('#pqb-m-rat-4'); if (r5) r5.value = '';
        const i5 = body.querySelector('#pqb-m-opt-img-4'); if (i5) i5.value = '';
        optMedias[4] = { svg: '', imageUrl: '' };
        const ans5 = body.querySelector('input[name="pqb-m-ans"][value="4"]');
        if (ans5 && ans5.checked) {
          ans5.checked = false;
          toast('ঙ সরানো হয়েছে। সঠিক উত্তর আবার বেছে নাও।', 'info');
        }
      });

      // All Option media bindings (0..3 default, 4 optional)
      [0, 1, 2, 3, 4].forEach((i) => {
        const inp = body.querySelector(`#pqb-m-opt-img-${i}`), prv = body.querySelector(`#pqb-m-opt-prev-${i}`);
        if (!inp) return;
        drawPrev(prv, optMedias[i]);
        inp.addEventListener('input', () => { optMedias[i] = parseValToMedia(inp.value); drawPrev(prv, optMedias[i]); });
        body.querySelector(`[data-pqb-opt-clr="${i}"]`)?.addEventListener('click', () => { optMedias[i] = { svg: '', imageUrl: '' }; inp.value = ''; drawPrev(prv, optMedias[i]); });
        body.querySelector(`[data-pqb-opt-file="${i}"]`)?.addEventListener('change', async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          const m = await compressImageFile(f, 360, 0.78);
          optMedias[i] = { svg: m.svg || '', imageUrl: m.imageUrl || '' };
          inp.value = m.svg ? '<svg...>' : m.imageUrl; drawPrev(prv, optMedias[i]);
          toast(`অপশন ${OPT_LBL[i]}-এর ছবি যুক্ত হয়েছে!`, 'success');
        });
      });

      body.querySelector('#pqb-m-save').addEventListener('click', () => {
        const stem = body.querySelector('#pqb-m-stem').value.trim();
        if (!stem) { toast('প্রশ্ন লিখো!', 'error'); return; }
        const subj = body.querySelector('#pqb-m-subj').value, paper = body.querySelector('#pqb-m-paper').value;
        const ch = body.querySelector('#pqb-m-ch').value.trim(), sub = body.querySelector('#pqb-m-sub').value.trim();
        const inst = body.querySelector('#pqb-m-inst').value.trim(), yr = body.querySelector('#pqb-m-year').value.trim();
        const mf = body.querySelector('#pqb-m-mf').value.trim(), warn = body.querySelector('#pqb-m-warn').value.trim();
        const basePayload = {
          stem,
          explanation: { mainFormula: mf, warning: warn, fullText: [mf, warn].filter(Boolean).join('\n') },
          topics: [{ subject: subj, paper, chapter: ch, subtopic: sub, canonicalPath: [subj, paper, ch, sub].filter(Boolean).join(' > ') }],
          exams: inst ? [{ institution: inst, year: yr, label: `${inst} ${yr}`.trim() }] : [],
          timeSec: Number(body.querySelector('#pqb-m-time').value || (isWrittenMode ? 180 : 30)),
          questionMedia: { svg: stemMedia.svg || null, imageUrl: stemMedia.imageUrl || null, alt: 'প্রশ্ন চিত্র' },
          explanationMedia: { svg: expMedia.svg || null, imageUrl: expMedia.imageUrl || null, alt: 'ব্যাখ্যার চিত্র' },
          isQuestionDiagram: Boolean(stemMedia.svg || stemMedia.imageUrl),
          status: body.querySelector('#pqb-m-status').value
        };
        let payload = null;
        if (isWrittenMode) {
          const stepsRaw = (body.querySelector('#pqb-m-wsteps')?.value || '').trim();
          const finalAns = (body.querySelector('#pqb-m-wans')?.value || '').trim();
          const marks = Number(body.querySelector('#pqb-m-marks')?.value || 10);
          if (!stepsRaw && !finalAns) { toast('সমাধানের ধাপ বা চূড়ান্ত উত্তর লিখো!', 'error'); return; }
          payload = {
            ...basePayload,
            type: 'written',
            marks: Number.isFinite(marks) && marks > 0 ? marks : 10,
            solutionSteps: stepsRaw ? stepsRaw.split('\n').map((s) => s.trim()).filter(Boolean) : [],
            finalAnswer: finalAns,
            writtenAnswer: finalAns,
            writtenSteps: stepsRaw,
            options: []
          };
        } else {
          const maxOpt = hasOpt5 ? 5 : 4;
          const ansRaw = Number(body.querySelector('input[name="pqb-m-ans"]:checked')?.value);
          if (!Number.isInteger(ansRaw) || ansRaw<0 || ansRaw>=maxOpt) { toast('সঠিক উত্তর বেছে নাও।','error'); return; }
          const options = [];
          for (let i = 0; i < maxOpt; i++) {
            const text = (body.querySelector(`#pqb-m-opt-${i}`)?.value || '').trim();
            const rationale = (body.querySelector(`#pqb-m-rat-${i}`)?.value || '').trim();
            const m = { svg: optMedias[i].svg || null, imageUrl: optMedias[i].imageUrl || null, alt: `অপশন ${OPT_LBL[i]} চিত্র` };
            if (text || m.svg || m.imageUrl) {
              options.push({ key: OPT_KEYS[i], label: OPT_LBL[i], text, rationale, media: m });
            }
          }
          if (options.length !== maxOpt) { toast('প্রতিটি অপশনে লেখা বা ছবি দাও।','error'); return; }
          payload = { ...basePayload, type: 'mcq', options, correctIndex: ansRaw };
        }
        if (ui.editId && getApi()?.updateById) { getApi().updateById(ui.editId, payload); toast('প্রশ্ন আপডেট হয়েছে!', 'success'); }
        else { getApi()?.addItem?.(payload); toast('নতুন প্রশ্ন সেভ হয়েছে!', 'success'); }
        closeDrawer();
      });
    }
  }

  /* ---- Import Breakdown Summary Report Modal ---- */
  function openImportReportModal(report) {
    document.getElementById('pqb-import-report-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'pqb-import-report-bd';
    bd.className = 'pqb-backdrop is-center';
    const rej = Array.isArray(report.rejected) ? report.rejected.slice(0, 5) : [];
    bd.innerHTML = `<div class="pqb-modal pqb-modal-sm" style="max-width:520px;">
      <div class="pqb-dhdr"><strong style="font-size:14px;">ইমপোর্ট ফলাফল রিপোর্ট</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
      <div class="pqb-dbody" style="gap:10px;">
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:12px;">
          <div class="pqb-opt-edit-card"><span>মোট পড়া হয়েছে</span><strong style="font-size:18px;color:#38bdf8;">${bn(report.totalRead || 0)}</strong></div>
          <div class="pqb-opt-edit-card"><span>MCQ যুক্ত হয়েছে</span><strong style="font-size:18px;color:#34d399;">${bn(report.mcqAdded || 0)}</strong></div>
          <div class="pqb-opt-edit-card"><span>লিখিত যুক্ত হয়েছে</span><strong style="font-size:18px;color:#a78bfa;">${bn(report.writtenAdded || 0)}</strong></div>
          <div class="pqb-opt-edit-card"><span>গ্রাফ যুক্ত হয়েছে</span><strong style="font-size:18px;color:#e879f9;">${bn(report.graphsAdded || 0)}</strong></div>
          <div class="pqb-opt-edit-card"><span>ডুপ্লিকেট বাদ</span><strong style="font-size:16px;color:#fbbf24;">${bn(report.dupSkipped || 0)}</strong></div>
          <div class="pqb-opt-edit-card"><span>ত্রুটিপূর্ণ বাদ</span><strong style="font-size:16px;color:#fb7185;">${bn(report.invalidSkipped || 0)}</strong></div>
        </div>
        ${(report.formulasAdded || report.flowsAdded) ? `<div style="font-size:11.5px;color:#94a3b8;">ভল্ট সিঙ্ক: +${bn(report.formulasAdded || 0)} সূত্র, +${bn(report.flowsAdded || 0)} ফ্লোচার্ট</div>` : ''}
        ${rej.length ? `<div style="border-radius:10px;border:1px solid rgba(244,63,94,0.35);background:rgba(244,63,94,0.08);padding:9px;font-size:11.5px;display:flex;flex-direction:column;gap:4px;">
          <strong style="color:#fda4af;">বাদ পড়া প্রথম ${bn(rej.length)}টি আইটেম:</strong>
          ${rej.map((r) => `<div>• <code>${esc(r.id)}</code> — ${esc(r.reason)}</div>`).join('')}
        </div>` : '<div style="font-size:12px;color:#34d399;font-weight:700;">✓ কোনো প্রশ্ন বাদ পড়েনি বা ত্রুটি নেই!</div>'}
      </div>
      <div class="pqb-dfoot"><button type="button" class="pqb-btn pqb-btn-exam" data-close="1" style="padding:0 18px;height:34px;">ঠিক আছে</button></div>
    </div>`;
    bd.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => bd.remove()));
    bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
    document.body.appendChild(bd);
  }

  /* ---- Staging Preview Modal ---- */
  function openStagingModal(items, opts) {
    document.getElementById('pqb-staging-bd')?.remove();
    const bundleAssets = (opts && opts.bundleAssets) || { graphs: [], formulas: [], flowcharts: [] };
    ui.stagingItems = (items || []).map((raw) => {
      const rawOpts = Array.isArray(raw?.options) ? raw.options : [];
      const hasW = raw?.type === 'written' || (rawOpts.length === 0 && Boolean(raw?.finalAnswer || raw?.writtenAnswer || raw?.writtenSteps || raw?.solutionSteps));
      const n = E ? E.normalizeQuestion(hasW ? { ...raw, type: 'written' } : raw) : raw;
      return { q: hasW ? { ...n, type: 'written', options: [], correctIndex: null, optionCount: 0 } : n };
    });
    ui.stagingSource = (opts && opts.sourceLabel) || 'ইমপোর্ট';
    ui.stagingFilter = 'all'; ui.stagingOverwrite = false; ui.stagingCrossYear = false;
    const bd = document.createElement('div'); bd.id = 'pqb-staging-bd'; bd.className = 'pqb-backdrop is-center';
    document.body.appendChild(bd);

    const makeKey = (q, crossYr) => {
      const h = q.stemHash || (E ? E.computeStemHash(q.stem || q.question) : '');
      if (!h) return '';
      if (crossYr) return h;
      const ex = String(q.examSource || q.reference || (Array.isArray(q.exams) && q.exams[0]?.label) || '').toLowerCase().replace(/\s+/g, ' ').trim();
      return ex ? `${h}||${ex}` : h;
    };

    const draw = () => {
      const existingAll = getApi()?.getAll?.() || [];
      const existingIds = new Set(existingAll.map((q) => String(q.id || '')).filter(Boolean));
      const existingKeys = new Set(existingAll.map((q) => makeKey(q, ui.stagingCrossYear)).filter(Boolean));
      const annotated = ui.stagingItems.map((x) => {
        const k = makeKey(x.q, ui.stagingCrossYear);
        const isDupe = Boolean((x.q.id && existingIds.has(String(x.q.id))) || (k && existingKeys.has(k)));
        return { q: x.q, isDupe };
      });
      const total = annotated.length;
      const mcqCnt = annotated.filter((x) => x.q.type !== 'written').length;
      const wrtCnt = annotated.filter((x) => x.q.type === 'written').length;
      const reviewCnt = annotated.filter((x) => x.q.status === 'needsReview').length;
      const dupeCnt = annotated.filter((x) => x.isDupe).length;
      const visible = annotated.filter((x) => ui.stagingFilter === 'review' ? x.q.status === 'needsReview' : (ui.stagingFilter === 'dupe' ? x.isDupe : true));
      const willSave = annotated.filter((x) => ui.stagingOverwrite || !x.isDupe).length;
      const det = window.PallaCrossVault?.detectAssetsInQuestions?.(annotated.map((x) => x.q)) || { newFormulas: 0, newGraphs: 0, newFlowcharts: 0 };
      const bGCnt = (bundleAssets.graphs?.length || 0) + (det.newGraphs || 0);
      const bFCnt = (bundleAssets.formulas?.length || 0) + (det.newFormulas || 0);
      const bFcCnt = (bundleAssets.flowcharts?.length || 0) + (det.newFlowcharts || 0);
      bd.innerHTML = `<div class="pqb-modal" role="dialog" aria-modal="true" aria-label="প্রিভিউ ও যাচাই"><div class="pqb-dhdr"><strong style="font-size:14px;">প্রিভিউ ও যাচাই — ${esc(ui.stagingSource)}</strong><button type="button" class="pqb-ico-btn" aria-label="বন্ধ করো" data-close="1">${editorIcon('close')}</button></div>
        <div style="padding:9px 16px;border-bottom:1px solid #1e293b;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            <button type="button" class="pqb-btn ${ui.stagingFilter === 'all' ? 'is-on' : ''}" data-sf="all">মোট: ${bn(total)}</button>
            <span class="pqb-pill pqb-pill-exam">MCQ: ${bn(mcqCnt)}</span>
            <span class="pqb-pill" style="border-color:rgba(167,139,250,0.45);color:#ddd6fe;background:rgba(139,92,246,0.16);">লিখিত: ${bn(wrtCnt)}</span>
            <button type="button" class="pqb-btn ${reviewCnt ? 'pqb-btn-amber' : ''} ${ui.stagingFilter === 'review' ? 'is-on' : ''}" data-sf="review">রিভিউ: ${bn(reviewCnt)}</button>
            <button type="button" class="pqb-btn ${ui.stagingFilter === 'dupe' ? 'is-on' : ''}" data-sf="dupe">ডুপ্লিকেট: ${bn(dupeCnt)}</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <label style="font-size:11px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="pqb-st-crossyr" ${ui.stagingCrossYear ? 'checked' : ''} style="accent-color:#38bdf8;" />আন্তঃবর্ষ ডুপ্লিকেট বাদ</label>
            <label style="font-size:11px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="pqb-st-overwrite" ${ui.stagingOverwrite ? 'checked' : ''} style="accent-color:#10b981;" />ডুপ্লিকেট ওভাররাইট</label>
          </div>
        </div>
        ${(bFCnt || bGCnt || bFcCnt) ? `
        <div style="padding:8px 16px;border-bottom:1px solid #1e293b;display:flex;flex-wrap:wrap;gap:10px;font-size:11px;background:rgba(14,165,233,0.06);">
          <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="pqb-sync-f" checked />সূত্র ভাণ্ডারে যোগ (${bn(bFCnt)})</label>
          <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="pqb-sync-g" checked />গ্রাফ ভাণ্ডারে যোগ (${bn(bGCnt)})</label>
          <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="pqb-sync-fc" checked />ফ্লোচার্ট ভাণ্ডারে যোগ (${bn(bFcCnt)})</label>
        </div>` : ''}
        <div class="pqb-dbody" style="gap:8px;">
          ${visible.slice(0, 40).map((it, i) => `<div class="pqb-card ${it.q.status === 'needsReview' ? 'is-review' : ''}" style="padding:9px;content-visibility:visible;">
            <div class="pqb-meta-line"><span class="pqb-num">#${it.q.number ? bn(it.q.number) : bn(i + 1)}</span>
              ${it.q.topics?.[0]?.subject ? `<span class="pqb-pill pqb-pill-topic">${esc(it.q.topics[0].subject)}</span>` : ''}
              ${it.q.type === 'written' ? `<span class="pqb-pill" style="border-color:rgba(167,139,250,0.45);color:#ddd6fe;">লিখিত</span>` : ''}
              ${it.q.explanationMedia?.svg ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা</span>` : ''}
              ${it.isDupe ? `<span class="pqb-pill">ডুপ্লিকেট</span>` : ''}
              ${it.q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">রিভিউ</span>` : (it.q.type === 'written' ? `<span class="pqb-pill pqb-pill-exam">সমাধানসহ</span>` : `<span class="pqb-pill pqb-pill-exam">উত্তর: ${esc(OPT_LBL[it.q.correctIndex] || 'ক')}</span>`)}
            </div>
            <div class="pqb-stem" style="font-size:13px;">${richMath(it.q.stem)}</div>
            ${it.q.explanationMedia?.svg && E ? E.renderQuestionMediaHtml(it.q.explanationMedia, { alt: 'ব্যাখ্যার চিত্র' }) : ''}
          </div>`).join('')}
          ${visible.length > 40 ? `<div style="text-align:center;font-size:11.5px;color:#94a3b8;">আরও ${bn(visible.length - 40)}টি প্রশ্ন প্রস্তুত...</div>` : ''}
        </div>
        <div class="pqb-dfoot"><button type="button" class="pqb-btn" data-close="1">বাতিল</button><button type="button" id="pqb-st-commit" class="pqb-btn pqb-btn-exam" style="height:36px;padding:0 18px;" ${(willSave === 0 && bGCnt === 0) ? 'disabled style="opacity:0.45;"' : ''}>সব সেভ করো (${bn(willSave)} প্রশ্ন${bundleAssets.graphs?.length ? ` + ${bn(bundleAssets.graphs.length)} গ্রাফ` : ''})</button></div>
      </div>`;
      bd.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => bd.remove()));
      bd.querySelectorAll('[data-sf]').forEach((el) => el.addEventListener('click', () => { ui.stagingFilter = el.dataset.sf; draw(); }));
      bd.querySelector('#pqb-st-overwrite')?.addEventListener('change', (e) => { ui.stagingOverwrite = e.target.checked; draw(); });
      bd.querySelector('#pqb-st-crossyr')?.addEventListener('change', (e) => { ui.stagingCrossYear = e.target.checked; draw(); });
      bd.querySelector('#pqb-st-commit')?.addEventListener('click', () => {
        const qs = ui.stagingItems.map((x) => x.q);
        const res = getApi()?.addItems?.(qs, {}, { overwrite: ui.stagingOverwrite, crossYearDedupe: ui.stagingCrossYear, logLabel: ui.stagingSource || 'ইমপোর্ট' }) || { totalRead: qs.length, added: 0, mcqAdded: 0, writtenAdded: 0, dupSkipped: 0, invalidSkipped: 0, rejected: [] };
        let gAdd = 0, fAdd = 0, fcAdd = 0;
        if (bd.querySelector('#pqb-sync-g')?.checked && bundleAssets.graphs?.length && window.PallaGraphsAPI?.addGraphs) {
          gAdd += window.PallaGraphsAPI.addGraphs(bundleAssets.graphs);
        }
        if (bd.querySelector('#pqb-sync-f')?.checked && bundleAssets.formulas?.length && window.PallaFormulaAPI?.addFormulas) {
          fAdd += window.PallaFormulaAPI.addFormulas(bundleAssets.formulas);
        }
        if (bd.querySelector('#pqb-sync-fc')?.checked && bundleAssets.flowcharts?.length && window.PallaFlowAPI?.addFlows) {
          fcAdd += window.PallaFlowAPI.addFlows(bundleAssets.flowcharts);
        }
        if (window.PallaCrossVault?.ingestFromQuestions && (bd.querySelector('#pqb-sync-f')?.checked || bd.querySelector('#pqb-sync-g')?.checked || bd.querySelector('#pqb-sync-fc')?.checked)) {
          const auto = window.PallaCrossVault.ingestFromQuestions(qs, {
            syncFormulas: Boolean(bd.querySelector('#pqb-sync-f')?.checked),
            syncGraphs: Boolean(bd.querySelector('#pqb-sync-g')?.checked),
            syncFlowcharts: Boolean(bd.querySelector('#pqb-sync-fc')?.checked)
          });
          fAdd += auto.addedF || 0; gAdd += auto.addedG || 0; fcAdd += auto.addedFc || 0;
        }
        bd.remove();
        openImportReportModal({ ...res, graphsAdded: gAdd, formulasAdded: fAdd, flowsAdded: fcAdd });
        if (opts && opts.onSaved) opts.onSaved();
      });
    };
    bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
    draw();
  }

  /* ---- Topic Analysis Dry-Run Diff Preview Modal & Diagnostic Modals ---- */
  function runTopicAnalysis(overwrite) {
    const api = getApi(); if (!api || !C) return;
    const all = api.getAll(); if (!all.length) return;
    const res = C.classifyBatch(all, { overwrite: Boolean(overwrite) });
    api.replaceAll(res.questions);
    toast(`টপিক অ্যানালাইসিস সম্পন্ন! ${bn(res.classified)}টি প্রশ্ন আপডেট${res.untagged ? ` (${bn(res.untagged)}টি অনির্ধারিত)` : ''}।`, 'success');
  }

  function openTopicAutofixModal() {
    document.getElementById('pqb-autofix-bd')?.remove();
    const api = getApi(); if (!api || !C) return;
    const all = api.getAll(); if (!all.length) { toast('কোনো প্রশ্ন নেই!', 'info'); return; }
    const res = C.classifyBatch(all, { overwrite: true });
    const diffs = [];
    for (let i = 0; i < all.length; i++) {
      const oldT = (getNormTopics(all[i])[0]?.canonicalPath) || 'টপিক নেই';
      const newT = (getNormTopics(res.questions[i])[0]?.canonicalPath) || 'টপিক নেই';
      if (oldT !== newT) diffs.push({ num: all[i].number || (i + 1), stem: String(all[i].stem || all[i].question || '').slice(0, 56), oldT, newT });
    }
    const bd = document.createElement('div'); bd.id = 'pqb-autofix-bd'; bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal" style="max-width:740px;">
      <div class="pqb-dhdr"><strong style="font-size:14px;">🧭 টপিক অটো-ফিক্স প্রিভিউ (কনটেক্সট পড়ে — ${bn(diffs.length)}টি পরিবর্তন)</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
      <div class="pqb-dbody" style="max-height:58vh;overflow-y:auto;">
        ${diffs.length === 0 ? `<div class="pqb-box" style="text-align:center;">সব প্রশ্নের টপিক আগেই সঠিক আছে!</div>` : `
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
          <thead><tr style="text-align:left;border-bottom:1px solid #26344a;color:#94a3b8;"><th style="padding:5px;">#</th><th style="padding:5px;">প্রশ্ন</th><th style="padding:5px;">বর্তমান → প্রস্তাবিত</th></tr></thead>
          <tbody>${diffs.slice(0, 60).map((d) => `<tr style="border-bottom:1px solid #1b2638;"><td style="padding:5px;white-space:nowrap;">#${bn(d.num)}</td><td style="padding:5px;color:#cbd5e1;">${esc(d.stem)}</td><td style="padding:5px;"><span style="color:#fb7185;">${esc(d.oldT)}</span> → <strong style="color:#34d399;">${esc(d.newT)}</strong></td></tr>`).join('')}</tbody>
        </table>`}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:7px;padding:10px 14px;border-top:1px solid #223047;">
        <button type="button" class="pqb-btn pqb-btn-sky" id="pqb-af-backup">📥 ব্যাকআপ</button>
        <button type="button" class="pqb-btn" data-close="1">বাতিল</button>
        ${diffs.length ? `<button type="button" class="pqb-btn pqb-btn-exam" id="pqb-af-apply">প্রয়োগ করো (${bn(diffs.length)})</button>` : ''}
      </div>
    </div>`;
    bd.querySelector('#pqb-af-backup')?.addEventListener('click', () => document.getElementById('qbank-export-json-btn')?.click());
    bd.querySelector('#pqb-af-apply')?.addEventListener('click', () => {
      api.replaceAll(res.questions);
      toast(`${bn(diffs.length)}টি প্রশ্নের টপিক কনটেক্সট অনুযায়ী আপডেট হয়েছে!`, 'success');
      bd.remove();
    });
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  function openDiagnosticModal() {
    document.getElementById('pqb-diag-bd')?.remove();
    const api = getApi(); if (!api || !E) return;
    const diag = E.diagnoseCorruptedQuestions(api.getAll());
    const bd = document.createElement('div'); bd.id = 'pqb-diag-bd'; bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal pqb-modal-sm"><div class="pqb-dhdr"><strong style="font-size:14px;">🩺 ডায়াগনস্টিক ও নিরাপদ মেরামত</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
      <div class="pqb-dbody" style="gap:9px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;font-size:12px;">
          <div class="pqb-box">মোট: <strong>${bn(diag.total)}</strong></div>
          <div class="pqb-box">উত্তর অমিল: <strong style="color:${diag.ansMismatchCount ? '#fb7185' : '#34d399'};">${bn(diag.ansMismatchCount || 0)}</strong></div>
          <div class="pqb-box">Bleed: <strong style="color:${diag.bleedCount ? '#fb7185' : '#34d399'};">${bn(diag.bleedCount)}</strong></div>
          <div class="pqb-box">কাঁচা হেডার: <strong style="color:${diag.rawHeaderCount ? '#fbbf24' : '#34d399'};">${bn(diag.rawHeaderCount)}</strong></div>
          <div class="pqb-box">স্পয়লার SVG: <strong style="color:${diag.spoilerMediaCount ? '#fbbf24' : '#34d399'};">${bn(diag.spoilerMediaCount)}</strong></div>
          <div class="pqb-box">রিভিউ দরকার: <strong style="color:${diag.needsReviewCount ? '#fbbf24' : '#34d399'};">${bn(diag.needsReviewCount || 0)}</strong></div>
        </div>
        <button type="button" class="pqb-btn pqb-btn-sky" style="height:36px;justify-content:center;" id="pqb-diag-backup">📥 ১) JSON ব্যাকআপ ডাউনলোড করো</button>
        <button type="button" class="pqb-btn pqb-btn-violet" style="height:36px;justify-content:center;" id="pqb-diag-classify">🧠 সব প্রশ্নে টপিক অ্যানালাইসিস চালাও</button>
        <button type="button" class="pqb-btn pqb-btn-emerald" style="height:36px;justify-content:center;" id="pqb-diag-repair">✨ ২) নিরাপদ মেরামত করো</button>
        <button type="button" class="pqb-btn pqb-btn-danger" style="height:36px;justify-content:center;" id="pqb-diag-purge">🗑 ৩) ব্যাকআপ রেখে খালি ও রি-ইমপোর্ট করো</button>
      </div></div>`;
    bd.querySelector('#pqb-diag-backup').addEventListener('click', () => document.getElementById('qbank-export-json-btn')?.click());
    bd.querySelector('#pqb-diag-classify').addEventListener('click', () => { runTopicAnalysis(true); bd.remove(); });
    bd.querySelector('#pqb-diag-repair').addEventListener('click', () => { const r = E.cleanupLegacyPollutedQuestions(api.getAll()); api.replaceAll(r.questions); toast(`${bn(r.cleanedCount)}টি প্রশ্ন মেরামত হয়েছে!`, 'success'); bd.remove(); });
    bd.querySelector('#pqb-diag-purge').addEventListener('click', () => { document.getElementById('qbank-export-json-btn')?.click(); api.replaceAll([]); bd.remove(); openDrawer('paste'); });
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }

  function fmtUpdateTime(ts) {
    if (!ts) return '—';
    try {
      const d = new Date(Number(ts));
      return d.toLocaleString('bn-BD', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return new Date(Number(ts)).toISOString().slice(0, 16).replace('T', ' '); }
  }
  const UPDATE_ACTION_META = {
    'auto-seed':       { txt: 'অটো-ডিফল্ট',  col: '#38bdf8' },
    'set-default':     { txt: 'ডিফল্ট সেট',  col: '#fbbf24' },
    'builtin-restore': { txt: 'বিল্ট-ইন',    col: '#34d399' },
    'default-restore': { txt: 'রিস্টোর',      col: '#34d399' },
    'reset-default':   { txt: 'রিসেট',       col: '#a78bfa' },
    'json-import':     { txt: 'JSON ইমপোর্ট', col: '#5eead4' },
    'batch-add':       { txt: 'ব্যাচ যোগ',    col: '#5eead4' },
    'clear':           { txt: 'খালি করা',     col: '#fb7185' }
  };

  function openUpdatesModal() {
    document.getElementById('pqb-updates-bd')?.remove();
    const api = getApi();
    if (!api || !api.getDefaultInfo) { toast('আপডেট হিস্টোরি এখনই প্রস্তুত নয়', 'info'); return; }
    const bd = document.createElement('div');
    bd.id = 'pqb-updates-bd';
    bd.className = 'pqb-backdrop is-center';
    document.body.appendChild(bd);

    const draw = () => {
      const info = api.getDefaultInfo();
      const act = info.active || {};
      const bi = info.builtin || {};
      const updates = (api.getUpdates && api.getUpdates()) || [];
      const curTotal = (api.getAll && api.getAll().length) || 0;
      const cntChips = Object.entries(act.counts || {}).map(([k, v]) => `<span class="pqb-pill" style="border-color:${SUBJ_ACCENT[k] || '#334155'}55;color:${SUBJ_ACCENT[k] || '#cbd5e1'};">${esc(k)}: ${bn(v)}</span>`).join('');
      bd.innerHTML = `<div class="pqb-modal" style="max-width:660px;">
        <div class="pqb-dhdr">
          <strong style="font-size:14px;">🕒 ডিফল্ট প্রশ্ন ব্যাংক ও আপডেট হিস্টোরি</strong>
          <button type="button" class="pqb-ico-btn" data-close="1">×</button>
        </div>
        <div class="pqb-dbody" style="gap:10px;max-height:70vh;overflow-y:auto;">
          <div class="pqb-box" style="display:flex;flex-direction:column;gap:7px;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:12px;font-weight:800;color:${info.hasAdminCustom ? '#fbbf24' : '#34d399'};">
                ${info.hasAdminCustom ? '⭐ সক্রিয়: অ্যাডমিন কাস্টম ডিফল্ট' : '✓ সক্রিয়: বিল্ট-ইন যাচাইকৃত ডিফল্ট'}
              </span>
              <span class="pqb-pill">${esc(act.version || 'v56')}</span>
            </div>
            <div style="font-size:13px;font-weight:700;">${esc(act.label || '')} — ${bn(act.total || 0)}টি প্রশ্ন</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">${cntChips || '<span style="font-size:11px;color:#94a3b8;">বিষয়ভিত্তিক হিসাব নেই</span>'}</div>
            <div style="font-size:11px;color:#94a3b8;">বর্তমান ব্যাংকে: <strong>${bn(curTotal)}টি</strong> • বিল্ট-ইন ভার্সন: ${esc(bi.version || 'v56')} (${bn(bi.total || 0)}টি)</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;">
              <input id="pqb-def-label-inp" class="pqb-inp" style="flex:1;min-width:170px;" placeholder="নতুন ডিফল্টের নাম (যেমন: BUET+DU 24-25 ফাইনাল)" value="${info.hasAdminCustom ? esc(act.label) : ''}" />
              <button type="button" id="pqb-def-save-btn" class="pqb-btn pqb-btn-amber" style="height:30px;">⭐ বর্তমান ব্যাংক ডিফল্ট করো (${bn(curTotal)})</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" id="pqb-def-apply-builtin" class="pqb-btn pqb-btn-emerald">🔄 বিল্ট-ইন ${bn(bi.total || 100)} প্রশ্ন লোড করো</button>
              <button type="button" id="pqb-def-download" class="pqb-btn pqb-btn-sky">📥 ডিফল্ট JSON ডাউনলোড</button>
              ${info.hasAdminCustom ? '<button type="button" id="pqb-def-reset-admin" class="pqb-btn pqb-btn-violet">↩ অ্যাডমিন ডিফল্ট রিসেট</button>' : ''}
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:12.5px;">আপডেট হিস্টোরি (${bn(updates.length)}টি লগ)</strong>
            <span style="font-size:10.5px;color:#94a3b8;">সর্বশেষ ৩০টি আপডেট</span>
          </div>
          ${updates.length === 0 ? '<div class="pqb-box" style="text-align:center;color:#94a3b8;font-size:12px;">এখনো কোনো আপডেট লগ নেই। JSON ইমপোর্ট বা ডিফল্ট সেট করলে এখানে দেখা যাবে।</div>' : `
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${updates.map((u) => {
              const am = UPDATE_ACTION_META[u.action] || { txt: u.action || 'আপডেট', col: '#cbd5e1' };
              const subStats = [
                u.added ? `+${bn(u.added)}` : '',
                u.updated ? `~${bn(u.updated)}` : '',
                u.skipped ? `-${bn(u.skipped)}` : ''
              ].filter(Boolean).join(' ');
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:9px;border:1px solid #1f2b3f;background:rgba(15,23,42,0.55);font-size:11.5px;">
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="padding:1px 6px;border-radius:999px;font-size:10px;font-weight:800;border:1px solid ${am.col}55;color:${am.col};">${esc(am.txt)}</span>
                    <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:300px;">${esc(u.label)}</strong>
                  </div>
                  <div style="font-size:10.5px;color:#94a3b8;margin-top:2px;">${esc(fmtUpdateTime(u.at))}${subStats ? ` • ${subStats}` : ''}${u.version ? ` • ${esc(u.version)}` : ''}</div>
                </div>
                <span class="pqb-pill" style="flex-shrink:0;">মোট ${bn(u.total || 0)}</span>
              </div>`;
            }).join('')}
          </div>`}
        </div>
        <div class="pqb-dfoot" style="justify-content:space-between;">
          <span style="font-size:10.5px;color:#94a3b8;">টিপস: সবার জন্য গ্লোবাল ডিফল্ট বদলাতে ডাউনলোড করা JSON রিপোর src/default-qbank.json-এ দাও।</span>
          <button type="button" class="pqb-btn" data-close="1">বন্ধ</button>
        </div>
      </div>`;
      bd.querySelector('#pqb-def-save-btn')?.addEventListener('click', () => {
        const lbl = bd.querySelector('#pqb-def-label-inp')?.value || '';
        if (api.setAdminDefault(lbl)) draw();
      });
      bd.querySelector('#pqb-def-apply-builtin')?.addEventListener('click', async () => {
        const ok = await api.applyDefaultBank({ forceBuiltin: true });
        if (ok) draw();
      });
      bd.querySelector('#pqb-def-download')?.addEventListener('click', () => { api.exportDefaultJson?.(); });
      bd.querySelector('#pqb-def-reset-admin')?.addEventListener('click', () => { api.clearAdminDefault?.(); draw(); });
    };
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    draw();
  }

  /* ---- Global Event Wiring ---- */
  function wireHeader() {
    document.getElementById('qbank-font-btn')?.addEventListener('click', (e) => openFontPopover(e.currentTarget));
    const hdrResetBtn = document.getElementById('qbank-reset-marks-btn');
    if (hdrResetBtn && !hdrResetBtn.dataset.pallaResetBound) {
      hdrResetBtn.dataset.pallaResetBound = '1';
      hdrResetBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openResetMarksPopover(hdrResetBtn);
      });
    }
    document.getElementById('formula-fs-font-btn')?.addEventListener('click', (e) => openFontPopover(e.currentTarget));
    document.getElementById('formula-hero-font-btn')?.addEventListener('click', (e) => openFontPopover(e.currentTarget));
    document.getElementById('formula-font-quick-select')?.addEventListener('change', (e) => {
      const val = e.target.value;
      if (FONT_META[val]) { fontPrefs.family = val; applyFontPrefs(); }
    });
    document.getElementById('qbank-key-modal-btn')?.addEventListener('click', openKeyModal);
    document.getElementById('qbank-open-add-drawer-btn')?.addEventListener('click', () => openDrawer('paste'));
    document.getElementById('qbank-set-default-btn')?.addEventListener('click', () => {
      const api = getApi();
      if (api && api.setAdminDefault) api.setAdminDefault('');
      openUpdatesModal();
    });
    document.getElementById('qbank-updates-btn')?.addEventListener('click', openUpdatesModal);
    document.getElementById('qbank-cursor-toggle-btn')?.addEventListener('click', () => window.PallaCursor?.openSettings?.());
    document.getElementById('qbank-bundle-import-btn')?.addEventListener('click', () => window.PallaCrossVault?.openAdminBundleStudio?.());
    document.getElementById('sidebar-cursor-studio-btn')?.addEventListener('click', () => window.PallaCursor?.openSettings?.());
    document.getElementById('qbank-topic-autofix-btn')?.addEventListener('click', openTopicAutofixModal);
    document.getElementById('qbank-topic-analyze-btn')?.addEventListener('click', () => runTopicAnalysis(false));
    document.getElementById('qbank-diag-btn')?.addEventListener('click', openDiagnosticModal);
    document.getElementById('qbank-clean-legacy-btn')?.addEventListener('click', () => {
      const a = getApi(); if (!a || !E) return;
      const r = E.cleanupLegacyPollutedQuestions(a.getAll()); a.replaceAll(r.questions);
      toast(`${bn(r.cleanedCount)}টি ভাঙা/দূষিত প্রশ্ন মেরামত হয়েছে।`, 'success');
    });
    document.getElementById('qbank-dedupe-btn')?.addEventListener('click', () => {
      const a = getApi(); if (!a || !E) return;
      const seen = new Set(), kept = []; let d = 0;
      a.getAll().forEach((q) => {
        const h = q.stemHash || E.computeStemHash(q.stem || q.question);
        const ex = String(q.examSource || q.reference || (Array.isArray(q.exams) && q.exams[0]?.label) || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const k = h ? (ex ? `${h}||${ex}` : h) : '';
        if (k && seen.has(k)) { d++; return; }
        if (k) seen.add(k);
        kept.push(q);
      });
      if (!d) { toast('কোনো ডুপ্লিকেট নেই! (আন্তঃবর্ষ পুনরাবৃত্তি সংরক্ষিত)', 'info'); return; }
      a.replaceAll(kept); toast(`${bn(d)}টি ডুপ্লিকেট সরানো হয়েছে!`, 'success');
    });
    document.addEventListener('click', (e) => {
      const gSvg = e.target?.closest?.('.graph-svg-inline[data-zoom-svg]');
      if (gSvg && gSvg.querySelector('svg')) {
        e.stopPropagation();
        openLightboxSvg(gSvg.innerHTML);
      }
    });
    const moreBtn = document.getElementById('palla-qb-more-btn'), moreMenu = document.getElementById('palla-qb-more-menu');
    if (moreBtn && moreMenu) {
      moreBtn.addEventListener('click', (e) => { e.stopPropagation(); moreMenu.classList.toggle('hidden'); });
      moreMenu.addEventListener('click', (e) => { if (e.target.closest('button, label')) setTimeout(() => moreMenu.classList.add('hidden'), 10); });
    }
    document.addEventListener('click', (e) => {
      const bm = e.target.closest('.pqb-battle-q-media, .pqb-exp-media-box, .pqb-battle-opt-zoom');
      if (bm) {
        const svg = bm.querySelector('svg'), img = bm.querySelector('img');
        if (svg) { openLightboxSvg(svg.outerHTML); return; }
        if (img && img.src) { openLightboxImg(img.src); return; }
      }
      if (moreMenu && !moreMenu.classList.contains('hidden') && !e.target.closest('#palla-qb-more-wrap')) moreMenu.classList.add('hidden');
      if (!e.target.closest('.pqb-popover') && !e.target.closest('.pqb-ms-pop') && !e.target.closest('[data-pqb-ms-btn]') && !e.target.closest('#pqb-queue-menu-btn') && !e.target.closest('#pqb-more-filter-btn') && !e.target.closest('#pqb-exam-settings-btn') && !e.target.closest('#qbank-font-btn') && !e.target.closest('#qbank-reset-marks-btn') && !e.target.closest('#formula-fs-font-btn') && !e.target.closest('#formula-hero-font-btn')) closePopovers();
      if (!e.target.closest('#pqb-formula-peek') && !e.target.closest('[data-pqb-goto-formula]')) closeFormulaPeek();
    });
    // Switching editors can detach the focused node. Resolve the top sheet
    // before the global Escape handler blurs it or closes underlying UI.
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return;
      const staging = document.getElementById('pqb-staging-bd');
      const drawer = document.getElementById('pqb-drawer-bd');
      if (!staging && !drawer) return;
      const top = staging || drawer;
      if (!top.contains(e.target) && e.target.closest?.('[role=dialog],dialog,.modal-pop-in')) return;
      e.preventDefault();
      e.stopPropagation();
      if (staging) staging.querySelector('[data-close]')?.click();
      else closeDrawer();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closePopovers(); closeFilterSheet(); closeFormulaPeek(); if (moreMenu) moreMenu.classList.add('hidden'); return; }
      // Linear-style "/" hotkey focuses Question Bank search when viewing #view-qbank!
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select' && !(e.target && e.target.isContentEditable)) {
        const vb = document.getElementById('view-qbank');
        if (vb && !vb.classList.contains('hidden')) {
          const sInp = document.getElementById('pqb-ui-search');
          if (sInp) { e.preventDefault(); sInp.focus(); sInp.select?.(); }
        }
      }
    });
  }

  function openMediaLightboxFromEl(el) {
    if (!el) return;
    const svgEl = el.querySelector('svg');
    if (svgEl) { openLightboxSvg(svgEl.outerHTML); return; }
    const imgEl = el.querySelector('img');
    if (imgEl && imgEl.getAttribute('src')) { openLightboxImg(imgEl.getAttribute('src')); }
  }

  window.PallaFontPrefs = {
    get: () => Object.assign({}, fontPrefs),
    set: (patch) => { Object.assign(fontPrefs, patch || {}); applyFontPrefs(); },
    open: openFontPopover,
    fonts: FONT_META
  };

  window.PallaQBankUI = {
    render: (allItems) => {
      injectStyles();
      applyFontPrefs();
      ui.allItems = Array.isArray(allItems) ? allItems : [];
      const facets = computeFacets(ui.allItems);
      ui.filtered = applyFilters(ui.allItems);
      renderStickyBar(facets, ui.filtered);
      renderCardsAndPager(ui.filtered);
    },
    getFiltered: () => ui.filtered,
    openDrawer, openStaging: openStagingModal, openKeyModal, openDiagnosticModal, openTopicAutofixModal, openFontPopover, openUpdatesModal, openFilterSheet, openMultiFacetPopover, runTopicAnalysis, resetFilters, applyPreset: applyPresetObject,
    highlightCard: (qId) => {
      if (!qId) return false;
      const card = document.querySelector(`.pqb-card [data-pqb-sel="${CSS && CSS.escape ? CSS.escape(qId) : qId}"]`)?.closest('.pqb-card')
        || document.querySelector(`.pqb-card [data-pqb-goto-formula="${CSS && CSS.escape ? CSS.escape(qId) : qId}"]`)?.closest('.pqb-card');
      if (!card) return false;
      card.scrollIntoView({ behavior: 'auto', block: 'center' });
      document.querySelectorAll('.pqb-card.is-return-flash').forEach((n) => n.classList.remove('is-return-flash'));
      card.classList.add('is-return-flash');
      setTimeout(() => card.classList.remove('is-return-flash'), 2400);
      return true;
    },
    openMediaLightbox: openMediaLightboxFromEl,
    filterByFormula: (title, qIds, returnCtx) => {
      ui.formulaFilterIds = new Set(qIds || []);
      ui.formulaFilterLabel = String(title || 'সূত্র');
      ui.formulaReturnCtx = returnCtx || { fromView: 'formulas', scrollTop: 0 };
      ui.page = 1;
      refreshView();
    },
    setFont: (family) => { if (FONT_META[family]) { fontPrefs.family = family; applyFontPrefs(); } },
    setBold: (on) => { fontPrefs.weight = on ? 700 : 400; applyFontPrefs(); },
    setItalic: (on) => { fontPrefs.italic = Boolean(on); applyFontPrefs(); }
  };

  /* ---- Formula Quick-Preview Card (Hover on PC, Tap Card on Mobile -> "বিস্তারিত" jumps to সূত্র ভান্ডার!) ---- */
  let fpShowTimer = 0;
  let fpHideTimer = 0;
  const SUBJ_BN_MAP = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত' };
  const PAPER_BN_MAP = { '1': '১ম পত্র', '2': '২য় পত্র' };

  function closeFormulaPeek() {
    clearTimeout(fpShowTimer);
    clearTimeout(fpHideTimer);
    document.getElementById('pqb-formula-peek')?.remove();
    document.getElementById('pqb-formula-peek-scrim')?.remove();
  }
  function scheduleHideFormulaPeek(ms) {
    clearTimeout(fpHideTimer);
    fpHideTimer = setTimeout(() => {
      const card = document.getElementById('pqb-formula-peek');
      if (card && card.dataset.pinned === '1') return;
      closeFormulaPeek();
    }, ms || 200);
  }
  function showFormulaPeekCard(anchorEl, rec, norm, qForMatch, opts) {
    const pinned = Boolean(opts && opts.pinned);
    const isMobileModal = window.innerWidth <= 640 && pinned;
    const bridge = window.PallaFormulaBridge;
    const resolved = (bridge && typeof bridge.resolveFormulasForQuestion === 'function')
      ? bridge.resolveFormulasForQuestion(qForMatch, 3)
      : { mode: 'none', formulas: [] };
    const list = resolved.formulas || [];
    if (!list.length) {
      if (pinned) {
        const lbl = norm.number ? `প্রশ্ন #${bn(norm.number)}` : 'প্রশ্ন ব্যাংক';
        bridge?.openForQuestion?.(qForMatch, { label: lbl, qId: rec.id, fromView: 'qbank', scrollTop: window.scrollY || 0 });
      }
      return;
    }

    closeFormulaPeek();
    window.PallaQuickPeek?.close?.(); // never overlap Formula Peek with Quick-Peek card!
    let activeIdx = 0;
    const card = document.createElement('div');
    card.id = 'pqb-formula-peek';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'সংশ্লিষ্ট সূত্র প্রিভিউ');
    card.dataset.pinned = pinned ? '1' : '0';
    if (isMobileModal) {
      const scrim = document.createElement('div');
      scrim.id = 'pqb-formula-peek-scrim';
      scrim.addEventListener('click', closeFormulaPeek);
      document.body.appendChild(scrim);
      card.classList.add('is-mobile-modal');
    }

    const drawCard = () => {
      const f = list[activeIdx] || list[0];
      const crumb = [SUBJ_BN_MAP[f.subject] || f.subject, PAPER_BN_MAP[String(f.paper || '1')] || '', String(f.topic || '').replace(/\(T-[^)]*\)/gi, '').trim()].filter(Boolean).join(' • ');
      const eqHtml = f.rLatex ? f.rLatex : richMath(`$$${String(f.latex || '').replace(/^\$\$|\$\$$/g, '')}$$`);
      const varsArr = Array.isArray(f.vars) ? f.vars.filter((v) => v && (v[0] || v[1])).slice(0, 3) : [];
      const fmtVarInline = (val) => {
        let s = String(val || '').trim();
        if (!s) return '';
        // Unwrap \text{...} or \mathrm{...} containing Bengali so it never leaks raw \text{...} into the peek card!
        s = s.replace(/\\(?:text|mathrm)\{([^{}]*[\u0980-\u09FF][^{}]*)\}/g, '$1');
        if (s.includes('$')) return richMathInline(s);
        if (/\\[a-zA-Z]+|[\^_{}]/.test(s) && !/[\u0980-\u09FF]/.test(s)) return richMathInline(`$${s}$`);
        return richMathInline(s);
      };
      const varsHtml = varsArr.length
        ? `<div class="pqb-fp-vars">${varsArr.map((v) => `<div>• <strong>${fmtVarInline(v[0])}</strong>${v[1] ? ` = ${fmtVarInline(v[1])}` : ''}${v[2] && v[2] !== '—' ? ` <span style="opacity:0.7;">(${fmtVarInline(v[2])})</span>` : ''}</div>`).join('')}</div>`
        : '';
      const tipClean = f.tip ? String(f.tip).trim().slice(0, 220) : '';
      const relBtns = list.length > 1
        ? `<div style="display:flex;gap:4px;flex-wrap:wrap;">${list.map((rf, i) => `<button type="button" class="pqb-btn ${i === activeIdx ? 'is-on' : ''}" data-fp-pick="${i}" style="height:22px;padding:0 7px;font-size:10px;">সূত্র ${bn(i + 1)}</button>`).join('')}</div>`
        : '';
      card.innerHTML = `
        <div class="pqb-fp-hdr">
          <div style="min-width:0;">
            <span class="pqb-fp-crumb">∑ ${esc(crumb || 'সূত্র ভান্ডার')}</span>
            <div class="pqb-fp-title">${richMathInline(f.title || 'সংশ্লিষ্ট সূত্র')}</div>
          </div>
          <button type="button" class="pqb-ico-btn" data-fp-close="1" style="width:24px;height:24px;flex-shrink:0;" aria-label="বন্ধ করো"><svg></svg></button>
        </div>
        ${relBtns}
        <div class="pqb-fp-eq">${eqHtml}</div>
        ${varsHtml}
        ${tipClean ? `<div class="pqb-fp-tip">💡 ${richMathInline(tipClean)}</div>` : ''}
        <div class="pqb-fp-foot">
          <button type="button" class="pqb-fp-open-btn" id="pqb-fp-detail-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            <span>বিস্তারিত • সূত্র ভান্ডারে খোলো</span>
          </button>
        </div>
      `;
      window.PallaDrawIcon?.(card.querySelector('[data-fp-close] svg'),'close');
      window.PallaDrawIcon?.(card.querySelector('#pqb-fp-detail-btn svg'),'arrow');
      card.querySelector('[data-fp-close]')?.addEventListener('click', (e) => { e.stopPropagation(); closeFormulaPeek(); });
      card.querySelectorAll('[data-fp-pick]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        activeIdx = Number(b.dataset.fpPick || 0);
        drawCard();
      }));
      card.querySelector('#pqb-fp-detail-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const chKey = `${f.subject || 'physics'}__${f.paper || '1'}__${String(f.topic || '').replace(/\(T-[^)]*\)/gi, '').trim()}`;
        const lbl = norm.number ? `প্রশ্ন #${bn(norm.number)}` : 'প্রশ্ন ব্যাংক';
        const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
        closeFormulaPeek();
        if (bridge && typeof bridge.deepLinkToFormula === 'function') {
          bridge.deepLinkToFormula(f.id, chKey, { label: lbl, qId: rec.id, fromView: 'qbank', scrollTop: scrollY });
        } else {
          getApi()?.openFormulaView?.({ returnLabel: lbl, returnQId: rec.id, returnScrollTop: scrollY });
        }
      });
    };

    card.addEventListener('pointerenter', () => clearTimeout(fpHideTimer));
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && card.dataset.pinned !== '1') scheduleHideFormulaPeek(200); });
    card.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(card);
    drawCard();

    if (!isMobileModal && anchorEl) {
      const ar = anchorEl.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      let left = Math.min(window.innerWidth - cr.width - 12, Math.max(12, ar.right - cr.width));
      let top = ar.top - cr.height - 10;
      if (top < 12) top = Math.min(window.innerHeight - cr.height - 12, ar.bottom + 10);
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(top)}px`;
    }
  }

  /* ---- Legacy glowing cursor removed — owned cleanly by src/glass-cursor.js ---- */
  function initDesktopCursorWave() {
    // No-op: 3D Optical Rounded Glass Cursor Studio runs via glass-cursor.js (zero glow, zero blob!)
  }

  function boot() {
    injectStyles();
    applyFontPrefs();
    warmupAllFonts();
    mountOfflineStatusPill();
    wireHeader();
    initDesktopCursorWave();
    if (window.PallaQBankAPI && typeof window.PallaQBankAPI.render === 'function') window.PallaQBankAPI.render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
