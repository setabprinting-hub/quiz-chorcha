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

  const OPT_LBL = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
  const OPT_KEYS = ['A', 'B', 'C', 'D', 'E'];
  const UNI_PRESETS = ['BUET', 'KUET', 'RUET', 'CUET', 'CKRUET', 'BUTEX', 'IUT', 'MIST', 'DU', 'JU', 'RU', 'CU', 'SUST', 'GST', 'MAT', 'DAT', 'HSC', 'BCS'];
  const SUBJ_ACCENT = {
    'পদার্থবিজ্ঞান': '#38bdf8',
    'রসায়ন': '#34d399',
    'উচ্চতর গণিত': '#a78bfa',
    'জীববিজ্ঞান': '#fbbf24',
    'আইসিটি': '#f472b6'
  };
  const FONT_PREF_KEY = 'palla_font_prefs';
  const LEGACY_FONT_KEY = 'palla_qb_font_prefs';
  const FONT_META = {
    hind:      { label: 'Hind Siliguri',       sub: 'ক্লিন ডিফল্ট',     family: 'Hind Siliguri',       stack: "'Hind Siliguri','Noto Sans Bengali',sans-serif",          nativeItalic: false },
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
    kindFilter: 'all', // 'all' | 'mcq4' | 'mcq5' | 'written'
    hasSvg: false,
    hasOptImg: false,
    hasAlt: false,
    hasTwist: false,
    status: 'all',
    showAnswers: true,
    showExplanations: false,
    cols: 2,
    pageSize: 50, // 20 | 50 | 0 (all) — lets all 34 Higher Math Qs show at once!
    page: 1,
    filtered: [],
    allItems: [],
    revealedOpts: new Map(),
    openFooters: new Set(),
    drawerTab: 'paste',
    manualMode: 'mcq', // 'mcq' | 'written'
    sampleTab: 'mcq4', // 'mcq4' | 'mcq5' | 'written'
    editId: null,
    stagingItems: [],
    stagingSource: '',
    stagingFilter: 'all',
    stagingOverwrite: false,
    formatGuideOpen: true,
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

      /* Strictly 2-Line Unified Sticky Chrome (<= 104px on desktop >= 1024px) */
      .pqb-top-chrome { position:sticky; top:0; z-index:32; border-radius:14px; border:1px solid #223047; background:rgba(13,20,36,0.96); padding:6px 10px; display:flex; flex-direction:column; gap:6px; transition:border-color 180ms cubic-bezier(0.22,1,0.36,1), box-shadow 180ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-top-chrome { background:rgba(255,255,255,0.97); border-color:#cbd5e1; }
      .pqb-line1 { display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:36px; flex-wrap:nowrap; }
      .pqb-line1-left { display:flex; align-items:center; gap:7px; flex-shrink:0; min-width:0; }
      .pqb-brand-ico { width:28px; height:28px; border-radius:9px; background:linear-gradient(135deg,#14b8a6,#059669); color:#fff; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
      .pqb-title { font-size:15px; font-weight:800; color:#f8fafc; line-height:1.2; white-space:nowrap; margin:0; }
      .pqb-total-badge { padding:2px 8px; border-radius:999px; background:rgba(20,184,166,0.14); border:1px solid rgba(45,212,191,0.35); color:#5eead4; font-size:11px; font-weight:700; white-space:nowrap; }
      html.light-mode .pqb-title { color:#0f172a; }
      html.light-mode .pqb-total-badge { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }
      .pqb-subj-mount { flex:1 1 auto; min-width:0; display:flex; align-items:center; justify-content:center; overflow-x:auto; scrollbar-width:none; }
      .pqb-subj-mount::-webkit-scrollbar { display:none; }
      .pqb-line1-right { display:flex; align-items:center; gap:5px; flex-shrink:0; }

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

      /* Line 2: Single Horizontal Unified Filter + View + Launch Row (ZERO overlap at 1280px & 1440px!) */
      .pqb-line2-row { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:nowrap; min-height:32px; overflow:hidden; }
      .pqb-line2-left { display:flex; align-items:center; gap:5px; flex:1 1 auto; min-width:0; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; }
      .pqb-line2-left::-webkit-scrollbar { display:none; }
      .pqb-line2-right { display:flex; align-items:center; gap:4px; flex-shrink:0; flex-wrap:nowrap; }
      .pqb-search-wrap { position:relative; flex:1 1 130px; min-width:110px; max-width:220px; }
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
        .pqb-search-wrap { flex:1 1 110px; min-width:95px; }
        #pqb-pagesize-sel, #pqb-toggle-exp-btn, #pqb-launch-room-btn { display:none; }
        .pqb-cards-grid { padding-bottom:92px; }
      }

      .hidden { display:none !important; }
      .pqb-opt-edit-card.hidden, #pqb-m-add-opt5.hidden { display:none !important; }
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

      .pqb-chip { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; line-height:1.45; border:1px solid rgba(45,212,191,0.4); background:rgba(20,184,166,0.12); color:#5eead4; }
      .pqb-chip-ex { border-color:rgba(251,191,36,0.4); background:rgba(245,158,11,0.12); color:#fde68a; }
      .pqb-chip button { background:none; border:0; color:inherit; cursor:pointer; font-weight:800; padding:0 1px; line-height:1; }
      html.light-mode .pqb-chip { background:#ccfbf1; border-color:#14b8a6; color:#0f766e; }

      .pqb-popover { position:fixed; z-index:9100; border-radius:14px; border:1px solid #26344a; background:#0f172a; padding:12px; box-shadow:0 20px 50px rgba(0,0,0,0.58); width:min(320px,calc(100vw - 24px)); animation:pqbPopIn 150ms cubic-bezier(0.22,1,0.36,1); }
      html.light-mode .pqb-popover { background:#fff; border-color:#cbd5e1; color:#0f172a; box-shadow:0 16px 36px rgba(15,23,42,0.16); }

      /* Buttery-Smooth Question Cards with content-visibility Windowing */
      .pqb-cards-grid { display:grid; grid-template-columns:1fr; gap:12px; }
      @media (min-width:960px) {
        .pqb-cards-grid.pqb-cols-2 { grid-template-columns:repeat(2, minmax(0, 1fr)); }
      }
      .pqb-card {
        border-radius:14px;
        border:1px solid #1f2b3f;
        border-left:3px solid var(--pqb-accent, #2dd4bf);
        background:#0f172a;
        padding:13px 14px;
        display:flex;
        flex-direction:column;
        gap:10px;
        min-width:0;
        scroll-margin-top:112px;
        content-visibility:auto;
        contain-intrinsic-size:0 290px;
        transition:border-color 140ms ease;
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
      html.light-mode .pqb-ico-btn { background:#f1f5f9; border-color:#cbd5e1; color:#475569; }

      /* Typography: KaTeX_Main (PallaLatin) + Global User Bangla Font, Weight & Italic! */
      .pqb-stem { font-family:PallaLatin,var(--bn-font-family,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif)); font-size:var(--pqb-stem-px,15px); font-weight:var(--bn-font-weight,500); font-style:var(--bn-font-style,normal); font-synthesis:weight style; color:#f8fafc; line-height:var(--pqb-lh,1.62); word-break:break-word; overflow-x:auto; }
      html.light-mode .pqb-stem { color:#0f172a; }
      .pqb-stem .katex, .pqb-opt-txt .katex, .pqb-opt-rat .katex, .pqb-study-box .katex { font-family:KaTeX_Main,'Times New Roman',serif; font-size:1.07em; font-weight:400; font-style:normal; vertical-align:-0.04em; }
      .pqb-math-block { margin:6px 0; overflow-x:auto; padding:4px 0; }
      .pqb-math-block .katex-display { margin:0.25em 0 !important; }

      .pqb-svg-frame { border-radius:11px; border:1px solid #1e2d44; background:#090f1c; padding:8px; max-width:420px; cursor:zoom-in; overflow:hidden; }
      .pqb-svg-frame:hover { border-color:#0891b2; }
      .pqb-svg-frame svg { width:100%; height:auto; max-height:190px; display:block; }
      .pqb-svg-frame img { width:100%; height:auto; max-height:190px; object-fit:contain; display:block; border-radius:6px; }

      /* 2x2 Option Grid (supports Option Images / SVGs + Zoom!) */
      .pqb-opts-grid { display:grid; grid-template-columns:1fr; gap:7px; }
      @media (min-width:540px) { .pqb-opts-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
      .pqb-opt { font-family:PallaLatin,var(--bn-font-family,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif)) !important; font-weight:var(--bn-font-weight,400) !important; font-style:var(--bn-font-style,normal); font-synthesis:weight style; text-align:left; border-radius:10px; border:1px solid #223047; background:#111927; padding:9px 11px; color:#e2e8f0; font-size:var(--pqb-opt-px,13.5px); line-height:var(--pqb-lh,1.55); cursor:pointer; display:flex; flex-direction:column; gap:5px; transition:border-color 130ms ease, background 130ms ease; min-width:0; }
      .pqb-opt:hover { border-color:#38bdf8; }
      .pqb-opt.is-correct { border-color:rgba(16,185,129,0.72); background:rgba(16,185,129,0.12); color:#ecfdf5; }
      .pqb-opt.is-wrong-pick { border-color:rgba(244,63,94,0.72); background:rgba(244,63,94,0.12); color:#ffe4e6; }
      html.light-mode .pqb-opt { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .pqb-opt.is-correct { background:#ecfdf5; border-color:#10b981; color:#064e3b; }
      .pqb-opt-head { display:flex; align-items:flex-start; gap:7px; min-width:0; }
      .pqb-opt-key { width:22px; height:22px; border-radius:6px; background:#1e293b; color:#cbd5e1; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
      .pqb-opt.is-correct .pqb-opt-key { background:#10b981; color:#052e16; }
      .pqb-opt.is-wrong-pick .pqb-opt-key { background:#f43f5e; color:#fff; }
      html.light-mode .pqb-opt-key { background:#e2e8f0; color:#334155; }
      .pqb-opt-txt { flex:1; min-width:0; font-size:var(--pqb-opt-px,13.5px); font-weight:500; line-height:var(--pqb-lh,1.52); overflow-x:auto; overflow-y:hidden; padding:2px 0; scrollbar-width:none; }
      .pqb-opt-txt::-webkit-scrollbar { display:none; }
      .pqb-opt-media { margin-left:29px; max-width:220px; border-radius:8px; border:1px solid #26344a; background:#090f1c; padding:4px; overflow:hidden; cursor:zoom-in; flex-shrink:0; }
      .pqb-opt-media svg { width:100%; height:auto; max-height:110px; display:block; }
      .pqb-opt-media img { width:100%; height:auto; max-height:110px; object-fit:contain; display:block; border-radius:5px; }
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

      .pqb-card-foot { border-top:1px solid #1b2638; padding-top:7px; display:flex; flex-direction:column; gap:6px; }
      html.light-mode .pqb-card-foot { border-top-color:#e2e8f0; }
      .pqb-foot-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; }
      .pqb-study-box { font-family:PallaLatin,var(--pqb-bn-font,'Hind Siliguri','Noto Sans Bengali',sans-serif); border-radius:10px; border:1px solid #1e293b; background:#0b1120; padding:10px 12px; font-size:var(--pqb-rat-px,12.8px); font-weight:400; color:#cbd5e1; line-height:var(--pqb-lh,1.62); display:flex; flex-direction:column; gap:7px; }
      html.light-mode .pqb-study-box { background:#f8fafc; border-color:#cbd5e1; color:#1e293b; }
      .pqb-study-lbl { font-size:11px; font-weight:700; color:#7dd3fc; margin-bottom:2px; }
      html.light-mode .pqb-study-lbl { color:#0369a1; }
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
    btn.type = 'button'; btn.title = 'ক্যাশ রিফ্রেশ';
    btn.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer;font-size:12px;padding:0 2px;line-height:1;';
    btn.textContent = '↻';
    btn.addEventListener('click', () => { if (window.PallaStore?.refreshCache) window.PallaStore.refreshCache(); });
    pill.appendChild(txt); pill.appendChild(btn);
    footer.insertBefore(pill, footer.firstChild);
  }

  /* ---- STRICT Primary-Subject Matching (ZERO Physics/Chem leaks inside Higher Math!) ---- */
  function topicMatchSubject(topics, targetSubj) {
    if (targetSubj === 'all') return true;
    if (targetSubj === '__untagged__') return topics.length === 0;
    if (!topics.length) return false;
    if (ui.includeCrossTopic) return topics.some((t) => t.subject === targetSubj);
    return topics[0].subject === targetSubj;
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

    for (let i = 0; i < items.length; i++) {
      const q = getNorm(items[i]);
      const topics = getNormTopics(q);
      if (!topics.length) untaggedCount++;
      else {
        const list = ui.includeCrossTopic ? Array.from(new Set(topics.map((t) => t.subject).filter(Boolean))) : (topics[0].subject ? [topics[0].subject] : []);
        list.forEach((s) => subjCounts.set(s, (subjCounts.get(s) || 0) + 1));
      }

      if (topicMatchSubject(topics, ui.subject)) {
        const scopeTopics = (ui.subject === 'all' || ui.subject === '__untagged__') ? topics : (ui.includeCrossTopic ? topics.filter((t) => t.subject === ui.subject) : [topics[0]]);
        const sp = new Set(), sc = new Set(), ss = new Set();
        scopeTopics.forEach((t) => {
          if (t && t.paper && !sp.has(t.paper)) { sp.add(t.paper); paperCounts.set(t.paper, (paperCounts.get(t.paper) || 0) + 1); }
          if (t && (ui.paper === 'all' || t.paper === ui.paper) && t.chapter && !sc.has(t.chapter)) { sc.add(t.chapter); chapterCounts.set(t.chapter, (chapterCounts.get(t.chapter) || 0) + 1); }
          if (t && (ui.paper === 'all' || t.paper === ui.paper) && (ui.chapter === 'all' || t.chapter === ui.chapter) && t.subtopic && !ss.has(t.subtopic)) { ss.add(t.subtopic); subtopicCounts.set(t.subtopic, (subtopicCounts.get(t.subtopic) || 0) + 1); }
        });
      }

      (q.exams || []).forEach((ex) => { if (ex.institution) exams.set(ex.institution, (exams.get(ex.institution) || 0) + 1); if (ex.year) years.add(ex.year); });
      (q.questionTypes || []).forEach((tp) => { if (tp) types.add(tp); });
    }

    const byCnt = (m) => Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return {
      subjEntries: byCnt(subjCounts),
      paperEntries: Array.from(paperCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      chapterEntries: byCnt(chapterCounts),
      subtopicEntries: byCnt(subtopicCounts),
      examEntries: byCnt(exams),
      years: Array.from(years).sort().reverse(),
      types: Array.from(types).sort(),
      untaggedCount
    };
  }

  function applyFilters(allItems) {
    const term = ui.search.trim().toLowerCase();
    return allItems.filter((raw) => {
      const q = getNorm(raw);
      const topics = getNormTopics(q);
      if (!topicMatchSubject(topics, ui.subject)) return false;
      const scope = (ui.subject === 'all' || ui.subject === '__untagged__') ? topics : (ui.includeCrossTopic ? topics.filter((t) => t.subject === ui.subject) : (topics[0] ? [topics[0]] : []));
      if (ui.paper !== 'all' && !scope.some((t) => t.paper === ui.paper)) return false;
      if (ui.chapter !== 'all' && !scope.some((t) => (ui.paper === 'all' || t.paper === ui.paper) && t.chapter === ui.chapter)) return false;
      if (ui.subtopic !== 'all' && !scope.some((t) => (ui.paper === 'all' || t.paper === ui.paper) && (ui.chapter === 'all' || t.chapter === ui.chapter) && t.subtopic === ui.subtopic)) return false;
      if (ui.exam !== 'all' && !(q.exams || []).some((ex) => ex.institution === ui.exam)) return false;
      if (ui.year !== 'all' && !(q.exams || []).some((ex) => ex.year === ui.year)) return false;
      if (ui.qType !== 'all' && !(q.questionTypes || []).includes(ui.qType)) return false;
      if (ui.kindFilter === 'written' && q.type !== 'written') return false;
      if (ui.kindFilter === 'mcq4' && (q.type === 'written' || (q.options || []).length !== 4)) return false;
      if (ui.kindFilter === 'mcq5' && (q.type === 'written' || (q.options || []).length !== 5)) return false;
      if (ui.hasSvg && !((q.questionMedia && (q.questionMedia.svg || q.questionMedia.imageUrl)) || (q.explanationMedia && (q.explanationMedia.svg || q.explanationMedia.imageUrl)))) return false;
      if (ui.hasOptImg && !(q.options || []).some((o) => o && o.media && (o.media.svg || o.media.imageUrl))) return false;
      if (ui.hasAlt && !(q.alternatives && q.alternatives.length)) return false;
      if (ui.hasTwist && !(q.twists && q.twists.length)) return false;
      if (ui.status !== 'all' && q.status !== ui.status) return false;
      if (term) {
        const hay = [q.stem || '', q.reference || '', topics.map((t) => t.canonicalPath).join(' '), (q.exams || []).map((e) => `${e.institution} ${e.year} ${e.label}`).join(' '), (q.concepts || []).join(' '), (q.formulas || []).join(' '), (q.options || []).map((o) => o.text || '').join(' ')].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function hasActiveFilters() {
    return Boolean(ui.search.trim() || ui.subject !== 'all' || ui.paper !== 'all' || ui.chapter !== 'all' || ui.subtopic !== 'all' || ui.exam !== 'all' || ui.year !== 'all' || ui.qType !== 'all' || ui.kindFilter !== 'all' || ui.hasSvg || ui.hasOptImg || ui.hasAlt || ui.hasTwist || ui.status !== 'all');
  }
  function resetFilters() {
    ui.search = ''; ui.subject = 'all'; ui.paper = 'all'; ui.chapter = 'all'; ui.subtopic = 'all';
    ui.exam = 'all'; ui.year = 'all'; ui.qType = 'all'; ui.kindFilter = 'all'; ui.hasSvg = false; ui.hasOptImg = false;
    ui.hasAlt = false; ui.hasTwist = false; ui.status = 'all'; ui.page = 1;
    refreshView();
  }

  /* ---- Render Sticky Filter Bar ---- */
  function renderStickyBar(facets, filtered) {
    const bar = document.getElementById('palla-qb-sticky-bar');
    if (!bar) return;
    const selIds = getSelectedIds();
    const selCount = selIds.size;
    const chips = [];
    if (ui.subject !== 'all') chips.push({ k: 'subject', l: ui.subject === '__untagged__' ? 'টপিক নেই' : ui.subject });
    if (ui.paper !== 'all') chips.push({ k: 'paper', l: ui.paper });
    if (ui.chapter !== 'all') chips.push({ k: 'chapter', l: ui.chapter });
    if (ui.subtopic !== 'all') chips.push({ k: 'subtopic', l: ui.subtopic });
    if (ui.exam !== 'all') chips.push({ k: 'exam', l: ui.exam, ex: true });
    if (ui.year !== 'all') chips.push({ k: 'year', l: ui.year, ex: true });
    if (ui.qType !== 'all') chips.push({ k: 'qType', l: ui.qType });
    if (ui.hasSvg) chips.push({ k: 'hasSvg', l: 'SVG আছে' });
    if (ui.hasOptImg) chips.push({ k: 'hasOptImg', l: 'অপশন চিত্র' });
    if (ui.hasAlt) chips.push({ k: 'hasAlt', l: 'বিকল্প' });
    if (ui.hasTwist) chips.push({ k: 'hasTwist', l: 'টুইস্ট' });
    if (ui.status !== 'all') chips.push({ k: 'status', l: ui.status === 'needsReview' ? 'রিভিউ' : (ui.status === 'draft' ? 'ড্রাফট' : 'প্রকাশিত') });

    const diag = E ? E.diagnoseCorruptedQuestions(ui.allItems) : { bleedCount: 0, rawHeaderCount: 0, spoilerMediaCount: 0, ansMismatchCount: 0 };
    const warnTotal = diag.bleedCount + diag.rawHeaderCount + diag.spoilerMediaCount + (diag.ansMismatchCount || 0);
    const extraCount = (ui.includeCrossTopic ? 1 : 0) + (ui.qType !== 'all' ? 1 : 0) + (ui.kindFilter !== 'all' ? 1 : 0) + (ui.hasSvg ? 1 : 0) + (ui.hasOptImg ? 1 : 0) + (ui.hasAlt ? 1 : 0) + (ui.hasTwist ? 1 : 0) + (ui.status !== 'all' ? 1 : 0);
    const pSize = ui.pageSize > 0 ? ui.pageSize : Math.max(1, filtered.length);
    const pageSlice = filtered.slice((ui.page - 1) * pSize, ui.page * pSize);
    const allPageSelected = pageSlice.length > 0 && pageSlice.every((q) => selIds.has(q.id));

    bar.innerHTML = `
      ${warnTotal > 0 ? `
      <div class="pqb-health-banner">
        <span>⚠ পুরোনো ফরম্যাটের <strong>${bn(warnTotal)}</strong>টি অসঙ্গতি (bleed/স্পয়লার) শনাক্ত হয়েছে।</span>
        <button type="button" id="pqb-open-diag-inline" class="pqb-btn pqb-btn-amber">ডায়াগনস্টিক ও ব্যাকআপ মেরামত</button>
      </div>` : ''}

      <div class="pqb-line2-row">
        <div class="pqb-line2-left">
          <div class="pqb-search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="pqb-ui-search" type="search" class="pqb-inp pqb-search-inp" placeholder="খুঁজো... প্রশ্ন, টপিক, সূত্র" value="${esc(ui.search)}" />
          </div>
          <select id="pqb-f-paper" class="pqb-sel pqb-desk-only" aria-label="পত্র">
            <option value="all">সব পত্র</option>
            ${facets.paperEntries.map(([p, c]) => `<option value="${esc(p)}" ${ui.paper === p ? 'selected' : ''}>${esc(p)} (${bn(c)})</option>`).join('')}
          </select>
          <select id="pqb-f-chapter" class="pqb-sel pqb-desk-only" aria-label="অধ্যায়" style="max-width:155px;">
            <option value="all">সব অধ্যায় (${bn(facets.chapterEntries.length)})</option>
            ${facets.chapterEntries.map(([c, n]) => `<option value="${esc(c)}" ${ui.chapter === c ? 'selected' : ''}>${esc(c)} (${bn(n)})</option>`).join('')}
          </select>
          <select id="pqb-f-exam" class="pqb-sel pqb-desk-only pqb-xl-only" aria-label="পরীক্ষা" style="max-width:108px;">
            <option value="all">সব পরীক্ষা</option>
            ${facets.examEntries.map(([k, v]) => `<option value="${esc(k)}" ${ui.exam === k ? 'selected' : ''}>${esc(k)} (${bn(v)})</option>`).join('')}
          </select>
          <select id="pqb-f-year" class="pqb-sel pqb-desk-only pqb-xl-only" aria-label="সাল" style="max-width:82px;">
            <option value="all">সব সাল</option>
            ${facets.years.map((y) => `<option value="${esc(y)}" ${ui.year === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}
          </select>
          <button id="pqb-more-filter-btn" type="button" class="pqb-btn ${extraCount ? 'is-on' : ''}">ফিল্টার +${extraCount ? ` (${bn(extraCount)})` : ''}</button>
          ${hasActiveFilters() ? `<button id="pqb-reset-filter-btn" type="button" class="pqb-btn" title="সব রিসেট">↺</button>` : ''}
          <label class="pqb-btn" style="cursor:pointer;" title="এই পেজের সব নির্বাচন">
            <input id="pqb-select-page-chk" type="checkbox" ${allPageSelected ? 'checked' : ''} style="accent-color:#10b981;margin:0;" />
            <span>সব</span>
          </label>
        </div>
        <div class="pqb-line2-right">
          <button id="pqb-toggle-ans-btn" type="button" class="pqb-btn ${ui.showAnswers ? 'is-on' : ''}">${ui.showAnswers ? 'উত্তর' : 'লুকানো'}</button>
          <button id="pqb-toggle-exp-btn" type="button" class="pqb-btn ${ui.showExplanations ? 'is-on' : ''}">ব্যাখ্যা</button>
          <select id="pqb-pagesize-sel" class="pqb-sel" style="height:29px;font-size:11px;padding:0 5px;max-width:86px;" title="প্রতি পেজে প্রশ্ন">
            <option value="20" ${ui.pageSize === 20 ? 'selected' : ''}>20/পেজ</option>
            <option value="50" ${ui.pageSize === 50 ? 'selected' : ''}>50/পেজ</option>
            <option value="0" ${ui.pageSize === 0 ? 'selected' : ''}>সব (${bn(filtered.length)})</option>
          </select>
          <button id="pqb-toggle-cols-btn" type="button" class="pqb-btn" title="১/২ কলাম">${ui.cols === 2 ? '⊞ ২' : '☰ ১'}</button>
          <button id="pqb-exam-settings-btn" type="button" class="pqb-btn" title="পরীক্ষার সেটিংস">⚙</button>
          <button id="pqb-launch-self-btn" type="button" class="pqb-btn pqb-btn-exam">▶ সেলফ পরীক্ষা</button>
          <button id="pqb-launch-room-btn" type="button" class="pqb-btn pqb-btn-room">লাইভ রুম</button>
        </div>
      </div>

      ${selCount > 0 ? `
      <div class="pqb-bulk-bar">
        <strong>${bn(selCount)}টি নির্বাচিত</strong>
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
          <button type="button" class="pqb-subj-pill ${ui.subject === 'all' ? 'is-active' : ''}" data-pqb-subj-pill="all" style="--pill-accent:#2dd4bf;">
            সব <span class="pqb-cnt">(${bn(ui.allItems.length)})</span>
          </button>
          ${facets.subjEntries.map(([s, c]) => `
            <button type="button" class="pqb-subj-pill ${ui.subject === s ? 'is-active' : ''}" data-pqb-subj-pill="${esc(s)}" style="--pill-accent:${SUBJ_ACCENT[s] || '#38bdf8'};">
              <span class="pqb-subj-dot"></span>${esc(s)} <span class="pqb-cnt">(${bn(c)})</span>
            </button>`).join('')}
          ${facets.untaggedCount > 0 ? `<button type="button" class="pqb-subj-pill ${ui.subject === '__untagged__' ? 'is-active' : ''}" data-pqb-subj-pill="__untagged__" style="--pill-accent:#94a3b8;">টপিক নেই <span class="pqb-cnt">(${bn(facets.untaggedCount)})</span></button>` : ''}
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
        b.addEventListener('click', () => {
          ui.subject = b.dataset.pqbSubjPill || 'all';
          ui.paper = 'all'; ui.chapter = 'all'; ui.subtopic = 'all'; ui.page = 1;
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

    document.getElementById('pqb-pagesize-sel')?.addEventListener('change', (e) => {
      ui.pageSize = Number(e.target.value || 0); ui.page = 1; refreshView();
    });
    document.getElementById('pqb-reset-filter-btn')?.addEventListener('click', resetFilters);
    document.getElementById('pqb-more-filter-btn')?.addEventListener('click', (e) => openExtraFilterPopover(e.currentTarget, facets));
    document.getElementById('pqb-exam-settings-btn')?.addEventListener('click', (e) => openExamSettingsPopover(e.currentTarget));
    document.getElementById('pqb-toggle-ans-btn')?.addEventListener('click', () => { ui.showAnswers = !ui.showAnswers; refreshView(); });
    document.getElementById('pqb-toggle-exp-btn')?.addEventListener('click', () => {
      ui.showExplanations = !ui.showExplanations;
      if (ui.showExplanations) pageSlice.forEach((q) => ui.openFooters.add(q.id));
      else ui.openFooters.clear();
      refreshView();
    });
    document.getElementById('pqb-toggle-cols-btn')?.addEventListener('click', () => { ui.cols = ui.cols === 2 ? 1 : 2; refreshView(); });
    document.getElementById('pqb-select-page-chk')?.addEventListener('change', (e) => {
      const ids = getSelectedIds();
      pageSlice.forEach((q) => { if (e.target.checked) ids.add(q.id); else ids.delete(q.id); });
      refreshView();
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
    document.getElementById('pqb-launch-self-btn')?.addEventListener('click', () => getApi()?.launchFilteredExam?.(false, filtered));
    document.getElementById('pqb-launch-room-btn')?.addEventListener('click', () => getApi()?.launchFilteredExam?.(true, filtered));
    bar.querySelectorAll('[data-pqb-rmchip]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.pqbRmchip;
        if (['hasSvg', 'hasOptImg', 'hasAlt', 'hasTwist'].includes(k)) ui[k] = false;
        else ui[k] = 'all';
        ui.page = 1; refreshView();
      });
    });
  }

  /* ---- Popovers: Extra Filters, Exam Settings & Real Self-Hosted Bengali Font Picker ---- */
  function closePopovers() { document.querySelectorAll('.pqb-popover').forEach((el) => el.remove()); }
  function placePopover(pop, anchor) {
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
    let left = Math.min(window.innerWidth - pr.width - 12, Math.max(12, r.right - pr.width));
    let top = r.bottom + 6;
    if (top + pr.height > window.innerHeight - 12) top = Math.max(12, r.top - pr.height - 6);
    pop.style.left = `${Math.round(left)}px`; pop.style.top = `${Math.round(top)}px`;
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

  /* ---- Render Clean Cards (Strict Primary Color Accent + Option Images + Anti-Spoiler!) ---- */
  function buildCardHtml(raw, idxGlobal, selIds) {
    const q = getNorm(raw);
    const isSel = selIds.has(raw.id);
    const topics = getNormTopics(q);
    const t0 = topics[0] || null;
    const accent = (t0 && SUBJ_ACCENT[t0.subject]) || '#2dd4bf';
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
    const hasStudy = Boolean(hasEMedia || (q.explanation && (q.explanation.mainFormula || q.explanation.warning || q.explanation.fullText)) || (q.alternatives && q.alternatives.length) || (q.twists && q.twists.length) || (q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) || q.note);

    return `
      <article class="pqb-card ${isSel ? 'is-selected' : ''} ${q.status === 'needsReview' ? 'is-review' : ''}" style="--pqb-accent:${accent};" data-pqb-card="${esc(raw.id)}">
        <div class="pqb-card-hdr">
          <div class="pqb-meta-line">
            <input type="checkbox" class="qbank-select-chk" data-qbank-sel="${esc(raw.id)}" ${isSel ? 'checked' : ''} style="accent-color:#10b981;margin:0;cursor:pointer;" />
            <span class="pqb-num">#${numStr}</span>
            ${examLbl ? `<span class="pqb-pill pqb-pill-exam">${esc(examLbl)}</span>` : ''}
            ${q.timeSec ? `<span class="pqb-pill pqb-pill-time">${bn(q.timeSec)}s</span>` : ''}
            ${q.type === 'written' ? `<span class="pqb-pill" style="border-color:rgba(217,70,239,0.45);background:rgba(192,38,211,0.14);color:#f0abfc;">লিখিত${q.marks ? ` • ${bn(q.marks)}` : ''}</span>` : ((q.options || []).length === 5 ? `<span class="pqb-pill" style="border-color:rgba(56,189,248,0.45);background:rgba(14,165,233,0.14);color:#bae6fd;">৫ অপশন</span>` : '')}
            ${topicShort ? `<span class="pqb-pill pqb-pill-topic" title="${esc(t0.canonicalPath || topicShort)}">${esc(topicShort)}</span>` : ''}
            ${hasQMedia ? `<span class="pqb-pill pqb-pill-svg">প্রশ্নচিত্র</span>` : ''}
            ${hasOptImg ? `<span class="pqb-pill pqb-pill-svg">অপশন চিত্র</span>` : ''}
            ${hasEMedia ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা</span>` : ''}
            ${q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">⚠ রিভিউ</span>` : (q.status === 'draft' ? `<span class="pqb-pill">ড্রাফট</span>` : '')}
          </div>
          <div class="pqb-card-acts">
            <button type="button" class="pqb-ico-btn" data-pqb-edit="${esc(raw.id)}" title="এডিট / ছবি যোগ করো">✎</button>
            <button type="button" class="pqb-ico-btn" data-pqb-draft="${esc(raw.id)}" title="ড্রাফটে">＋</button>
            <button type="button" class="pqb-ico-btn pqb-ico-del" data-pqb-del="${esc(raw.id)}" title="মুছো">×</button>
          </div>
        </div>

        <div class="pqb-stem">${richMath(q.stem)}</div>

        ${hasQMedia && E ? E.renderQuestionMediaHtml(qMedia, { alt: 'প্রশ্ন চিত্র', zoomAttr: `data-pqb-zoom-media="q:${esc(raw.id)}"` }) : ''}

        ${q.type === 'written' ? `
          <div class="pqb-study-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div class="pqb-study-lbl">লিখিত সমাধান${q.marks ? ` (পূর্ণমান: ${bn(q.marks)})` : ''}</div>
              ${!ui.showAnswers ? `<button type="button" class="pqb-btn" style="height:22px;font-size:10px;padding:0 7px;" data-pqb-opt-q="${esc(raw.id)}" data-pqb-opt-i="0">${tapped !== null ? 'লুকাও' : 'উত্তর দেখো'}</button>` : ''}
            </div>
            ${showAns ? `
              ${Array.isArray(q.solutionSteps) && q.solutionSteps.length ? `<div style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;">${q.solutionSteps.map((st, si) => `<div><strong>${bn(si + 1)}.</strong> ${richMath(st)}</div>`).join('')}</div>` : ''}
              <div style="padding:6px 9px;border-radius:8px;border:1px solid rgba(52,211,153,0.38);background:rgba(16,185,129,0.1);color:#a7f3d0;font-weight:700;font-size:12.5px;">উত্তর: ${richMath(q.finalAnswer || q.writtenAnswer || '—')}</div>
            ` : '<em style="color:#64748b;font-size:12px;">সমাধান দেখতে "উত্তর দেখো" বা উপরে "উত্তর" বাটন চাপো।</em>'}
          </div>
        ` : `
          <div class="pqb-opts-grid">
            ${(q.options || []).map((opt, oi) => {
              const isCorr = oi === q.correctIndex;
              const isWrong = tapped === oi && !isCorr;
              const cls = showAns ? (isCorr ? 'is-correct' : (isWrong ? 'is-wrong-pick' : '')) : '';
              const om = opt.media || {};
              const omHtml = (om.svg || om.imageUrl) && E
                ? `<div class="pqb-opt-media" data-pqb-zoom-opt="${esc(raw.id)}:${oi}" title="অপশন চিত্র বড় করো">${om.svg ? E.sanitizeSvg(om.svg) : `<img src="${esc(om.imageUrl)}" alt="অপশন ${esc(opt.label || OPT_LBL[oi])}" loading="lazy" decoding="async" onerror="this.parentElement.remove()" />`}</div>`
                : '';
              return `
                <button type="button" class="pqb-opt ${cls}" data-pqb-opt-q="${esc(raw.id)}" data-pqb-opt-i="${oi}">
                  <div class="pqb-opt-head">
                    <span class="pqb-opt-key">${esc(opt.label || OPT_LBL[oi] || String(oi + 1))}</span>
                    <span class="pqb-opt-txt">${opt.text ? richMath(opt.text) : (omHtml ? '' : '—')}</span>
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
              <button type="button" class="pqb-btn" style="height:26px;font-size:10.5px;" data-pqb-foot-toggle="${esc(raw.id)}">
                ${footOpen ? '▾ ব্যাখ্যা লুকাও' : '▸ ব্যাখ্যা, শর্টকাট ও টুইস্ট'}
              </button>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${q.alternatives && q.alternatives.length ? `<span class="pqb-pill">${bn(q.alternatives.length)} বিকল্প</span>` : ''}
                ${q.twists && q.twists.length ? `<span class="pqb-pill">${bn(q.twists.length)} টুইস্ট</span>` : ''}
                ${(q.formulas && q.formulas.length) || (q.topics && q.topics.length) ? `<button type="button" class="pqb-pill pqb-pill-topic" style="cursor:pointer;" data-pqb-goto-formula="${esc(raw.id)}" title="সংশ্লিষ্ট ঠিক সূত্রটিতে যাও">∑ সূত্র দেখো</button>` : ''}
              </div>
            </div>
            ${footOpen ? `
              <div class="pqb-study-box">
                ${q.explanation && q.explanation.mainFormula ? `<div><div class="pqb-study-lbl">মূল সূত্র ও ব্যাখ্যা</div>${richMath(q.explanation.mainFormula)}</div>` : (q.explanation && q.explanation.fullText ? `<div><div class="pqb-study-lbl">ব্যাখ্যা</div>${richMath(q.explanation.fullText)}</div>` : '')}
                ${q.explanation && q.explanation.warning ? `<div class="pqb-warn-box"><strong>⚠ সতর্কতা:</strong> ${richMath(q.explanation.warning)}</div>` : ''}
                ${hasEMedia && E ? `<div><div class="pqb-study-lbl">ভিজ্যুয়াল ব্যাখ্যা (SVG)</div>${E.renderQuestionMediaHtml(eMedia, { alt: 'ব্যাখ্যার চিত্র', zoomAttr: `data-pqb-zoom-media="e:${esc(raw.id)}"` })}</div>` : ''}
                ${q.alternatives && q.alternatives.length ? `<div><div class="pqb-study-lbl">বিকল্প শর্টকাট</div>${q.alternatives.map((a) => `<div>• ${richMath(a)}</div>`).join('')}</div>` : ''}
                ${q.twists && q.twists.length ? `<div><div class="pqb-study-lbl">ঘোরানো / ভ্যারিয়েশন</div>${q.twists.map((t) => `<div>• ${richMath(t)}</div>`).join('')}</div>` : ''}
                ${(q.concepts && q.concepts.length) || (q.formulas && q.formulas.length) ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">${(q.concepts || []).map((c) => `<span class="pqb-pill">${esc(c)}</span>`).join('')}${(q.formulas || []).map((f) => `<button type="button" class="pqb-pill pqb-pill-topic" style="cursor:pointer;" data-pqb-goto-formula="${esc(raw.id)}" data-pqb-goto-expr="${esc(f)}" title="এই সূত্রটি ভান্ডারে খোলো">∑ ${esc(f)}</button>`).join('')}</div>` : ''}
                ${q.note ? `<div style="font-size:10.5px;color:#fbbf24;">নোট: ${esc(q.note)}</div>` : ''}
              </div>` : ''}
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
      listEl.innerHTML = `<div style="grid-column:1/-1;border-radius:14px;border:1px dashed #253349;padding:34px 18px;text-align:center;color:#94a3b8;font-size:13px;"><div style="font-weight:800;margin-bottom:6px;">এই ফিল্টারে কোনো প্রশ্ন নেই</div>${hasActiveFilters() ? `<button type="button" class="pqb-btn pqb-btn-sky" id="pqb-empty-reset">ফিল্টার রিসেট করো</button>` : `<button type="button" class="pqb-btn pqb-btn-emerald" id="pqb-empty-add">+ প্রশ্ন যোগ করো</button>`}</div>`;
      if (pagerEl) pagerEl.innerHTML = '';
      document.getElementById('pqb-empty-reset')?.addEventListener('click', resetFilters);
      document.getElementById('pqb-empty-add')?.addEventListener('click', () => openDrawer('paste'));
      return;
    }

    const start = (ui.page - 1) * pSize;
    const slice = filtered.slice(start, start + pSize);
    listEl.innerHTML = slice.map((q, i) => buildCardHtml(q, start + i, getSelectedIds())).join('');

    listEl.querySelectorAll('[data-pqb-zoom-opt]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const [qid, ois] = String(el.dataset.pqbZoomOpt || '').split(':');
        const rec = ui.allItems.find((x) => x.id === qid);
        const opt = rec ? getNorm(rec).options[Number(ois)] : null;
        if (opt && opt.media?.svg) openLightboxSvg(opt.media.svg);
        else if (opt && opt.media?.imageUrl) openLightboxImg(opt.media.imageUrl);
      });
    });
    listEl.querySelectorAll('[data-pqb-opt-q]').forEach((b) => {
      b.addEventListener('click', () => { ui.revealedOpts.set(b.dataset.pqbOptQ, Number(b.dataset.pqbOptI)); refreshView(); });
    });
    listEl.querySelectorAll('[data-pqb-foot-toggle]').forEach((b) => {
      b.addEventListener('click', () => { const id = b.dataset.pqbFootToggle; if (ui.openFooters.has(id)) ui.openFooters.delete(id); else ui.openFooters.add(id); refreshView(); });
    });
    listEl.querySelectorAll('[data-pqb-edit]').forEach((b) => {
      b.addEventListener('click', () => { const rec = ui.allItems.find((x) => x.id === b.dataset.pqbEdit); if (rec) openDrawer('manual', rec); });
    });
    listEl.querySelectorAll('[data-pqb-draft]').forEach((b) => {
      b.addEventListener('click', () => { if (getApi()?.toDraftById?.(b.dataset.pqbDraft)) toast('ড্রাফটে যোগ হয়েছে!', 'success'); });
    });
    listEl.querySelectorAll('[data-pqb-del]').forEach((b) => {
      b.addEventListener('click', () => { getApi()?.deleteById?.(b.dataset.pqbDel); toast('প্রশ্ন মুছে ফেলা হয়েছে।', 'info'); });
    });
    listEl.querySelectorAll('[data-pqb-zoom-media]').forEach((el) => {
      el.addEventListener('click', () => {
        const spec = String(el.dataset.pqbZoomMedia || ''), isExp = spec.startsWith('e:'), id = spec.slice(2);
        const rec = ui.allItems.find((x) => x.id === id);
        const m = rec ? (isExp ? getNorm(rec).explanationMedia : getNorm(rec).questionMedia) : null;
        if (m && m.svg) openLightboxSvg(m.svg);
        else if (m && m.imageUrl) openLightboxImg(m.imageUrl);
        else if (el.querySelector('svg')) openLightboxSvg(el.innerHTML);
      });
    });
    listEl.querySelectorAll('[data-pqb-goto-formula]').forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      const qid = el.dataset.pqbGotoFormula;
      const expr = el.dataset.pqbGotoExpr || '';
      const rec = ui.allItems.find((x) => x.id === qid);
      if (rec && window.PallaFormulaBridge && typeof window.PallaFormulaBridge.openForQuestion === 'function') {
        const norm = getNorm(rec);
        const qForMatch = expr ? { ...norm, formulas: [expr, ...(norm.formulas || [])] } : norm;
        const lbl = norm.number ? `প্রশ্ন #${bn(norm.number)}` : 'প্রশ্ন ব্যাংক';
        window.PallaFormulaBridge.openForQuestion(qForMatch, { label: lbl, qId: rec.id, fromView: 'qbank', scrollTop: window.scrollY || document.documentElement.scrollTop || 0 });
      } else {
        getApi()?.openFormulaView?.({ returnLabel: 'প্রশ্ন ব্যাংক', returnQId: qid, returnScrollTop: window.scrollY || 0 });
      }
    }));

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
    if (opts && opts.keepFocusSearch) {
      const sEl = document.getElementById('pqb-ui-search');
      if (sEl) { sEl.focus(); if (typeof opts.caret === 'number') try { sEl.setSelectionRange(opts.caret, opts.caret); } catch (e) {} }
    }
  }

  /* ---- Lightboxes & Key Modal ---- */
  function openLightboxSvg(svgMarkup) {
    const clean = E ? E.sanitizeSvg(svgMarkup) : svgMarkup;
    if (!clean) return;
    const bd = document.createElement('div'); bd.className = 'pqb-backdrop is-center';
    bd.innerHTML = `<div class="pqb-modal" style="max-width:760px;"><div class="pqb-dhdr"><strong style="font-size:13px;">চিত্র / SVG প্রিভিউ</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div><div class="pqb-dbody" style="background:#080d18;align-items:center;justify-content:center;min-height:220px;"><div style="width:100%;max-width:680px;">${clean.replace(/max-height:\s*\d+px;?/gi, '')}</div></div></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) bd.remove(); });
    document.body.appendChild(bd);
  }
  function openLightboxImg(src) {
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
  function closeDrawer() { parkLegacyGeneratePanel(); document.getElementById('pqb-drawer-bd')?.remove(); ui.editId = null; }

  function openDrawer(tab, editRecord) {
    closePopovers(); closeDrawer();
    ui.drawerTab = tab || 'paste'; ui.editId = editRecord ? editRecord.id : null;
    const bd = document.createElement('div'); bd.id = 'pqb-drawer-bd'; bd.className = 'pqb-backdrop';
    bd.innerHTML = `<div class="pqb-drawer" role="dialog" aria-modal="true"><div class="pqb-dhdr"><strong style="font-size:14.5px;">${editRecord ? 'প্রশ্ন ও ছবি এডিট করো' : 'প্রশ্ন যোগ করো'}</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div><div class="pqb-tabs"><button type="button" class="pqb-tab" data-tab="paste">📋 পেস্ট ও গাইড</button><button type="button" class="pqb-tab" data-tab="generate">✨ AI তৈরি</button><button type="button" class="pqb-tab" data-tab="json">{ } JSON</button><button type="button" class="pqb-tab" data-tab="manual">🖼 ${editRecord ? 'এডিট / ছবি' : 'ম্যানুয়াল / ছবি'}</button></div><div class="pqb-dbody" id="pqb-drawer-body"></div></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.closest('[data-close]')) closeDrawer(); });
    bd.querySelectorAll('.pqb-tab').forEach((t) => t.addEventListener('click', () => { parkLegacyGeneratePanel(); ui.drawerTab = t.dataset.tab; renderDrawerContent(bd, editRecord); }));
    document.body.appendChild(bd);
    renderDrawerContent(bd, editRecord);
  }

  function renderDrawerContent(bd, editRecord) {
    bd.querySelectorAll('.pqb-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.tab === ui.drawerTab));
    const body = bd.querySelector('#pqb-drawer-body'); body.innerHTML = '';

    if (ui.drawerTab === 'paste') {
      const tax = getFormulaTaxonomy();
      const getSampleText = () => {
        if (!E) return '';
        if (ui.sampleTab === 'mcq5') return E.CANONICAL_SAMPLE_5OPT_TEXT || E.CANONICAL_SAMPLE_TEXT;
        if (ui.sampleTab === 'written') return E.CANONICAL_SAMPLE_WRITTEN_TEXT || E.CANONICAL_SAMPLE_TEXT;
        return E.CANONICAL_SAMPLE_TEXT || '';
      };
      const rulesHtml = (E?.FORMAT_RULES_BN || []).map((r) => `<li>${esc(r).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</li>`).join('');
      body.innerHTML = `
        <div class="pqb-box space-y-2" style="border-color:rgba(20,184,166,0.38);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
            <button type="button" id="pqb-d-toggle-guide" class="pqb-btn pqb-btn-sky">${ui.formatGuideOpen ? '▾' : '▸'} ফরম্যাট গাইড ও AI প্রম্পট</button>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" id="pqb-d-insert-sample" class="pqb-btn pqb-btn-emerald">নমুনা বসাও</button>
              <button type="button" id="pqb-d-copy-sample" class="pqb-btn">নমুনা কপি</button>
              <button type="button" id="pqb-d-copy-prompt" class="pqb-btn pqb-btn-violet">✨ AI ট্যাগিং প্রম্পট কপি</button>
            </div>
          </div>
          <div id="pqb-d-guide-body" class="${ui.formatGuideOpen ? '' : 'hidden'} space-y-2">
            <ul class="pqb-rule-list">${rulesHtml}</ul>
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
              <button type="button" class="pqb-btn ${ui.sampleTab === 'mcq4' ? 'is-on' : ''}" data-pqb-stab="mcq4" style="height:26px;font-size:10.5px;">MCQ (৪ অপশন • ডিফল্ট)</button>
              <button type="button" class="pqb-btn ${ui.sampleTab === 'mcq5' ? 'is-on' : ''}" data-pqb-stab="mcq5" style="height:26px;font-size:10.5px;">MCQ (৫ অপশন • ঐচ্ছিক)</button>
              <button type="button" class="pqb-btn ${ui.sampleTab === 'written' ? 'is-on' : ''}" data-pqb-stab="written" style="height:26px;font-size:10.5px;">লিখিত প্রশ্ন</button>
              <button type="button" id="pqb-d-toggle-sample" class="pqb-btn" style="height:26px;font-size:10.5px;margin-left:auto;">${ui.sampleOpen ? '▾ লুকাও' : '▸ প্রিভিউ'}</button>
            </div>
            <div id="pqb-d-sample-wrap" class="${ui.sampleOpen ? '' : 'hidden'} space-y-2">
              <pre id="pqb-d-sample-pre" class="pqb-sample-pre">${esc(getSampleText())}</pre>
              ${ui.sampleTab !== 'written' ? `<div class="pqb-svg-frame" style="margin:0 auto;max-width:340px;">${E ? E.sanitizeSvg(E.SAMPLE_SVG) : ''}</div>` : ''}
            </div>
          </div>
        </div>
        <div class="pqb-box space-y-2">
          <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12px;">প্রশ্ন পেস্ট করো (৪/৫ অপশন MCQ ও লিখিত একসাথে!)</strong><span id="pqb-d-paste-count" style="font-size:10.5px;color:#5eead4;font-weight:700;"></span></div>
          <textarea id="pqb-d-paste-ta" rows="10" class="pqb-ta" placeholder="১. [পরীক্ষা: বুয়েট প্রিলি ২৪-২৫ | সময়: 30s | ধরন: কনসেপ্টচুয়াল]&#10;টপিক:&#10;  - উচ্চতর গণিত > ১ম পত্র > যোগজীকরণ&#10;প্রশ্ন: ...&#10;ক) ... খ) ... গ) ... ঘ) ... (ঐচ্ছিক ঙ) ...)&#10;উত্তর: গ&#10;&#10;অথবা লিখিত: ১. [পরীক্ষা: বুয়েট লিখিত ২৪-২৫ | ধরন: লিখিত | মার্কস: 10]"></textarea>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" id="pqb-d-preview-btn" class="pqb-btn pqb-btn-exam" style="flex:1;height:36px;justify-content:center;">👁 প্রিভিউ ও যাচাই করো</button>
            <button type="button" id="pqb-d-quick-save-btn" class="pqb-btn pqb-btn-emerald" style="height:36px;">দ্রুত সেভ</button>
          </div>
        </div>`;
      const ta = body.querySelector('#pqb-d-paste-ta');
      body.querySelector('#pqb-d-toggle-guide').addEventListener('click', (e) => { ui.formatGuideOpen = !ui.formatGuideOpen; body.querySelector('#pqb-d-guide-body').classList.toggle('hidden', !ui.formatGuideOpen); e.currentTarget.textContent = `${ui.formatGuideOpen ? '▾' : '▸'} ফরম্যাট গাইড ও AI প্রম্পট`; });
      body.querySelector('#pqb-d-toggle-sample').addEventListener('click', (e) => { ui.sampleOpen = !ui.sampleOpen; body.querySelector('#pqb-d-sample-wrap').classList.toggle('hidden', !ui.sampleOpen); e.currentTarget.textContent = `${ui.sampleOpen ? '▾ লুকাও' : '▸ প্রিভিউ'}`; });
      body.querySelectorAll('[data-pqb-stab]').forEach((sb) => sb.addEventListener('click', () => {
        ui.sampleTab = sb.dataset.pqbStab || 'mcq4';
        ui.sampleOpen = true;
        renderDrawerContent(bd, editRecord);
      }));
      body.querySelector('#pqb-d-insert-sample').addEventListener('click', () => { ta.value = getSampleText(); ta.dispatchEvent(new Event('input')); toast('নমুনা বসানো হয়েছে!', 'success'); });
      body.querySelector('#pqb-d-copy-sample').addEventListener('click', () => copyText(getSampleText(), 'নমুনা কপি হয়েছে!'));
      body.querySelector('#pqb-d-copy-prompt').addEventListener('click', () => {
        const frms = (window.PallaStore && window.PallaStore.getAllFormulas && window.PallaStore.getAllFormulas()) || [];
        copyText(E ? E.buildAiPrompt(tax, frms) : '', 'AI ট্যাগিং প্রম্পট কপি হয়েছে!');
      });
      ta.addEventListener('input', () => { const h = (ta.value.match(/^[ \t]*(?:[০-৯0-9]+\.\s*\[|(?:Q|প্রশ্ন)\s*[০-৯0-9]+[\.\:\-])/gim) || []).length; body.querySelector('#pqb-d-paste-count').textContent = h ? `~${bn(h)}টি প্রশ্ন শনাক্ত` : ''; });
      const parseWithAutoTopic = (raw) => {
        const parsed = E ? E.parseQuestionsOffline(raw) : [];
        return C ? C.classifyBatch(parsed, { overwrite: false }).questions : parsed;
      };
      body.querySelector('#pqb-d-preview-btn').addEventListener('click', () => {
        const raw = ta.value.trim(); if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); return; }
        const parsed = parseWithAutoTopic(raw);
        if (!parsed.length) { toast('বৈধ প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
        openStagingModal(parsed, { sourceLabel: 'পেস্ট ও পার্স', onSaved: () => { ta.value = ''; closeDrawer(); } });
      });
      body.querySelector('#pqb-d-quick-save-btn').addEventListener('click', () => {
        const raw = ta.value.trim(); if (!raw) { toast('প্রথমে প্রশ্ন পেস্ট করো!', 'error'); return; }
        const parsed = parseWithAutoTopic(raw);
        if (!parsed.length) { toast('বৈধ প্রশ্ন পাওয়া যায়নি!', 'error'); return; }
        const res = getApi()?.addItems?.(parsed, {}, { overwrite: false }) || { added: 0, skipped: 0 };
        toast(`${bn(res.added)}টি প্রশ্ন সেভ${res.skipped ? ` (${bn(res.skipped)}টি ডুপ্লিকেট বাদ)` : ''}!`, 'success');
        if (res.added > 0) closeDrawer();
      });
    }
    else if (ui.drawerTab === 'generate') {
      const box = document.createElement('div'); box.className = 'pqb-box';
      const gen = document.getElementById('qbank-panel-generate');
      if (gen) { gen.classList.remove('hidden'); box.appendChild(gen); }
      body.appendChild(box);
    }
    else if (ui.drawerTab === 'json') {
      body.innerHTML = `<div class="pqb-box space-y-2.5"><strong style="font-size:12.5px;">JSON ইমপোর্ট বা এক্সপোর্ট</strong><label for="qbank-import-json-input" class="pqb-btn pqb-btn-sky" style="height:36px;justify-content:center;cursor:pointer;">📥 JSON ফাইল নির্বাচন করো</label><textarea id="pqb-d-json-ta" rows="8" class="pqb-ta" placeholder='[{"question":"...","options":["..."],"correctIndex":0}]'></textarea><div style="display:flex;gap:6px;"><button type="button" id="pqb-d-json-preview" class="pqb-btn pqb-btn-exam" style="flex:1;height:36px;justify-content:center;">👁 প্রিভিউ</button><button type="button" id="pqb-d-json-export" class="pqb-btn pqb-btn-sky" style="height:36px;">📤 এক্সপোর্ট</button></div></div>`;
      body.querySelector('#pqb-d-json-preview').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(body.querySelector('#pqb-d-json-ta').value.trim());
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
      const isWrittenMode = ui.manualMode === 'written';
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
              ${['পদার্থবিজ্ঞান', 'রসায়ন', 'উচ্চতর গণিত', 'জীববিজ্ঞান', 'আইসিটি'].map((s) => `<option value="${s}" ${normSubj(t0.subject) === s ? 'selected' : ''}>${s}</option>`).join('')}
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
              <span style="font-size:11px;font-weight:700;color:#7dd3fc;">🖼 প্রশ্নচিত্র (উত্তরের আগে দেখাবে)</span>
              <label class="pqb-btn pqb-btn-sky" style="height:25px;font-size:10.5px;cursor:pointer;">আপলোড<input type="file" accept="image/*,.svg" id="pqb-m-qfile" class="hidden" /></label>
            </div>
            <div style="display:flex;gap:5px;"><input id="pqb-m-qimg-inp" class="pqb-inp" style="flex:1;height:29px;font-size:11px;" placeholder="ছবি URL বা <svg>...</svg> পেস্ট করো" value="${esc(stemMedia.svg || stemMedia.imageUrl || '')}" /><button type="button" class="pqb-ico-btn" id="pqb-m-qimg-clr" title="সরাও">×</button></div>
            <div id="pqb-m-qimg-prev"></div>
          </div>

          ${isWrittenMode ? `
          <div class="pqb-opt-edit-card space-y-2" style="border-color:rgba(217,70,239,0.4);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span style="font-size:11px;font-weight:800;color:#f0abfc;">লিখিত উত্তর ও সমাধান</span>
              <label style="font-size:11px;display:inline-flex;align-items:center;gap:5px;">পূর্ণমান <input id="pqb-m-marks" type="number" step="0.5" min="0.5" max="100" class="pqb-inp" style="width:68px;height:26px;" value="${esc(q && q.marks ? q.marks : 10)}" /></label>
            </div>
            <textarea id="pqb-m-wsteps" rows="4" class="pqb-ta" placeholder="ধাপে ধাপে সমাধান (প্রতি লাইনে ১টি ধাপ, LaTeX: $...$)">${esc(q ? (Array.isArray(q.solutionSteps) && q.solutionSteps.length ? q.solutionSteps.join('\n') : (q.writtenSteps || '')) : '')}</textarea>
            <input id="pqb-m-wans" class="pqb-inp" style="width:100%;" placeholder="চূড়ান্ত উত্তর (যেমন: 14 m/s²)" value="${esc(q ? (q.finalAnswer || q.writtenAnswer || '') : '')}" />
          </div>
          ` : `
          <!-- 4 Options DEFAULT (ক–ঘ) + OPTIONAL 5th Option (ঙ) Per Question! -->
          <div style="font-size:11px;font-weight:800;color:#5eead4;">অপশনসমূহ (ডিফল্ট ৪টি • প্রয়োজনে ৫ম অপশন ঙ যোগ করো)</div>
          <div class="space-y-2" id="pqb-m-opts-list">
            ${[0, 1, 2, 3, 4].map((i) => `
              <div class="pqb-opt-edit-card ${i === 4 && !hasOpt5 ? 'hidden' : ''}" id="pqb-m-opt-card-${i}">
                <div style="display:grid;grid-template-columns:${i === 4 ? '38px 1fr 1fr 24px' : '34px 1fr 1fr'};gap:5px;align-items:center;">
                  <label style="display:flex;align-items:center;gap:3px;font-size:11.5px;font-weight:800;cursor:pointer;">
                    <input type="radio" name="pqb-m-ans" value="${i}" ${(!q && i === 0) || (q && q.correctIndex === i) ? 'checked' : ''} style="accent-color:#10b981;" />${OPT_LBL[i]}
                  </label>
                  <input id="pqb-m-opt-${i}" class="pqb-inp" style="height:30px;" placeholder="অপশন ${OPT_LBL[i]} টেক্সট/LaTeX" value="${esc(q && q.options[i] ? q.options[i].text : '')}" />
                  <input id="pqb-m-rat-${i}" class="pqb-inp" style="height:30px;" placeholder="সঠিক/ভুল কারণ" value="${esc(q && q.options[i] ? q.options[i].rationale : '')}" />
                  ${i === 4 ? `<button type="button" id="pqb-m-rm-opt5" class="pqb-ico-btn pqb-ico-del" style="width:24px;height:24px;" title="৫ম অপশন (ঙ) সরাও">×</button>` : ''}
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                  <label class="pqb-btn" style="height:24px;font-size:10px;padding:0 8px;cursor:pointer;">🖼 ছবি আপলোড<input type="file" accept="image/*,.svg" data-pqb-opt-file="${i}" class="hidden" /></label>
                  <input id="pqb-m-opt-img-${i}" class="pqb-inp" style="flex:1;min-width:130px;height:26px;font-size:10.5px;" placeholder="অপশন ${OPT_LBL[i]} ছবি URL বা <svg>..." value="${esc(optMedias[i].svg || optMedias[i].imageUrl || '')}" />
                  <button type="button" class="pqb-ico-btn" style="width:24px;height:24px;" data-pqb-opt-clr="${i}" title="ছবি সরাও">×</button>
                </div>
                <div id="pqb-m-opt-prev-${i}"></div>
              </div>`).join('')}
          </div>
          <button type="button" id="pqb-m-add-opt5" class="pqb-btn ${hasOpt5 ? 'hidden' : ''}" style="height:28px;font-size:11px;border-style:dashed;color:#7dd3fc;">+ ৫ম অপশন (ঙ) যোগ করো</button>
          `}

          <!-- Post-Answer Explanation & Media -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <textarea id="pqb-m-mf" rows="2" class="pqb-ta" placeholder="মূল সূত্র / ব্যাখ্যা">${esc(q?.explanation?.mainFormula || '')}</textarea>
            <textarea id="pqb-m-warn" rows="2" class="pqb-ta" placeholder="সতর্কতা">${esc(q?.explanation?.warning || '')}</textarea>
          </div>
          <div class="pqb-opt-edit-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:#f0abfc;">🖼 ব্যাখ্যার চিত্র/SVG (উত্তরের পরে দেখাবে)</span>
              <label class="pqb-btn" style="height:25px;font-size:10.5px;cursor:pointer;">আপলোড<input type="file" accept="image/*,.svg" id="pqb-m-efile" class="hidden" /></label>
            </div>
            <div style="display:flex;gap:5px;"><input id="pqb-m-eimg-inp" class="pqb-inp" style="flex:1;height:29px;font-size:11px;" placeholder="ব্যাখ্যার ছবি URL বা <svg>..." value="${esc(expMedia.svg || expMedia.imageUrl || '')}" /><button type="button" class="pqb-ico-btn" id="pqb-m-eimg-clr">×</button></div>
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

      // Mode switcher (MCQ vs Written)
      body.querySelector('#pqb-m-mode-mcq')?.addEventListener('click', () => { ui.manualMode = 'mcq'; renderDrawerContent(bd, editRecord); });
      body.querySelector('#pqb-m-mode-written')?.addEventListener('click', () => { ui.manualMode = 'written'; renderDrawerContent(bd, editRecord); });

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
          const ans0 = body.querySelector('input[name="pqb-m-ans"][value="0"]');
          if (ans0) ans0.checked = true;
          toast('৫ম অপশন (ঙ) সরানো হয়েছে — সঠিক উত্তর ক-তে রিসেট হলো, দয়া করে আবার যাচাই করো!', 'info');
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
          const ansRaw = Number(body.querySelector('input[name="pqb-m-ans"]:checked')?.value || 0);
          const options = [];
          for (let i = 0; i < maxOpt; i++) {
            const text = (body.querySelector(`#pqb-m-opt-${i}`)?.value || '').trim();
            const rationale = (body.querySelector(`#pqb-m-rat-${i}`)?.value || '').trim();
            const m = { svg: optMedias[i].svg || null, imageUrl: optMedias[i].imageUrl || null, alt: `অপশন ${OPT_LBL[i]} চিত্র` };
            if (text || m.svg || m.imageUrl) {
              options.push({ key: OPT_KEYS[i], label: OPT_LBL[i], text, rationale, media: m });
            }
          }
          if (options.length < 2) { toast('কমপক্ষে ২টি অপশন লিখো বা ছবি দাও!', 'error'); return; }
          const safeAns = Math.min(options.length - 1, Math.max(0, ansRaw));
          payload = { ...basePayload, type: 'mcq', options, correctIndex: safeAns };
        }
        if (ui.editId && getApi()?.updateById) { getApi().updateById(ui.editId, payload); toast('প্রশ্ন আপডেট হয়েছে!', 'success'); }
        else { getApi()?.addItem?.(payload); toast('নতুন প্রশ্ন সেভ হয়েছে!', 'success'); }
        closeDrawer();
      });
    }
  }

  /* ---- Staging Preview Modal ---- */
  function openStagingModal(items, opts) {
    document.getElementById('pqb-staging-bd')?.remove();
    const existingHashes = new Set((getApi()?.getAll?.() || []).map((q) => q.stemHash || (E ? E.computeStemHash(q.stem || q.question) : '')).filter(Boolean));
    ui.stagingItems = (items || []).map((raw) => {
      const n = E ? E.normalizeQuestion(raw) : raw;
      return { q: n, isDupe: Boolean(n.stemHash && existingHashes.has(n.stemHash)) };
    });
    ui.stagingSource = (opts && opts.sourceLabel) || 'ইমপোর্ট';
    ui.stagingFilter = 'all'; ui.stagingOverwrite = false;
    const bd = document.createElement('div'); bd.id = 'pqb-staging-bd'; bd.className = 'pqb-backdrop is-center';
    document.body.appendChild(bd);

    const draw = () => {
      const total = ui.stagingItems.length;
      const reviewCnt = ui.stagingItems.filter((x) => x.q.status === 'needsReview').length;
      const dupeCnt = ui.stagingItems.filter((x) => x.isDupe).length;
      const visible = ui.stagingItems.filter((x) => ui.stagingFilter === 'review' ? x.q.status === 'needsReview' : (ui.stagingFilter === 'dupe' ? x.isDupe : true));
      const willSave = ui.stagingItems.filter((x) => ui.stagingOverwrite || !x.isDupe).length;
      bd.innerHTML = `<div class="pqb-modal"><div class="pqb-dhdr"><strong style="font-size:14px;">প্রিভিউ ও যাচাই — ${esc(ui.stagingSource)}</strong><button type="button" class="pqb-ico-btn" data-close="1">×</button></div>
        <div style="padding:9px 16px;border-bottom:1px solid #1e293b;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            <button type="button" class="pqb-btn ${ui.stagingFilter === 'all' ? 'is-on' : ''}" data-sf="all">মোট শনাক্ত: ${bn(total)}</button>
            <span class="pqb-pill pqb-pill-exam">সঠিক ও সম্পূর্ণ: ${bn(total - reviewCnt)}</span>
            <button type="button" class="pqb-btn ${reviewCnt ? 'pqb-btn-amber' : ''} ${ui.stagingFilter === 'review' ? 'is-on' : ''}" data-sf="review">রিভিউ দরকার: ${bn(reviewCnt)}</button>
            <button type="button" class="pqb-btn ${ui.stagingFilter === 'dupe' ? 'is-on' : ''}" data-sf="dupe">ডুপ্লিকেট: ${bn(dupeCnt)}</button>
          </div>
          <label style="font-size:11px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="pqb-st-overwrite" ${ui.stagingOverwrite ? 'checked' : ''} style="accent-color:#10b981;" />ডুপ্লিকেট ওভাররাইট</label>
        </div>
        <div class="pqb-dbody" style="gap:8px;">
          ${visible.slice(0, 40).map((it, i) => `<div class="pqb-card ${it.q.status === 'needsReview' ? 'is-review' : ''}" style="padding:9px;content-visibility:visible;">
            <div class="pqb-meta-line"><span class="pqb-num">#${it.q.number ? bn(it.q.number) : bn(i + 1)}</span>
              ${it.q.topics?.[0]?.subject ? `<span class="pqb-pill pqb-pill-topic">${esc(it.q.topics[0].subject)}</span>` : ''}
              ${it.q.explanationMedia?.svg ? `<span class="pqb-pill pqb-pill-svg">SVG ব্যাখ্যা</span>` : ''}
              ${it.isDupe ? `<span class="pqb-pill">ডুপ্লিকেট</span>` : ''}
              ${it.q.status === 'needsReview' ? `<span class="pqb-pill pqb-pill-warn">⚠ রিভিউ</span>` : `<span class="pqb-pill pqb-pill-exam">উত্তর: ${esc(OPT_LBL[it.q.correctIndex] || 'ক')}</span>`}
            </div>
            <div class="pqb-stem" style="font-size:13px;">${richMath(it.q.stem)}</div>
            ${it.q.explanationMedia?.svg && E ? E.renderQuestionMediaHtml(it.q.explanationMedia, { alt: 'ব্যাখ্যার চিত্র' }) : ''}
          </div>`).join('')}
          ${visible.length > 40 ? `<div style="text-align:center;font-size:11.5px;color:#94a3b8;">আরও ${bn(visible.length - 40)}টি প্রশ্ন প্রস্তুত...</div>` : ''}
        </div>
        <div class="pqb-dfoot"><button type="button" class="pqb-btn" data-close="1">বাতিল</button><button type="button" id="pqb-st-commit" class="pqb-btn pqb-btn-exam" style="height:36px;padding:0 18px;" ${willSave === 0 ? 'disabled style="opacity:0.45;"' : ''}>✓ সব সেভ করো (${bn(willSave)})</button></div>
      </div>`;
      bd.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => bd.remove()));
      bd.querySelectorAll('[data-sf]').forEach((el) => el.addEventListener('click', () => { ui.stagingFilter = el.dataset.sf; draw(); }));
      bd.querySelector('#pqb-st-overwrite')?.addEventListener('change', (e) => { ui.stagingOverwrite = e.target.checked; draw(); });
      bd.querySelector('#pqb-st-commit')?.addEventListener('click', () => {
        const res = getApi()?.addItems?.(ui.stagingItems.map((x) => x.q), {}, { overwrite: ui.stagingOverwrite, logLabel: ui.stagingSource || 'ইমপোর্ট' }) || { added: 0, skipped: 0, updated: 0 };
        toast(`${bn(res.added)}টি নতুন সেভ${res.updated ? `, ${bn(res.updated)}টি আপডেট` : ''}${res.skipped ? `, ${bn(res.skipped)}টি ডুপ্লিকেট বাদ` : ''}!`, 'success');
        bd.remove(); if (opts && opts.onSaved) opts.onSaved();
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
      a.getAll().forEach((q) => { const h = q.stemHash || E.computeStemHash(q.stem || q.question); if (h && seen.has(h)) { d++; return; } if (h) seen.add(h); kept.push(q); });
      if (!d) { toast('কোনো ডুপ্লিকেট নেই!', 'info'); return; }
      a.replaceAll(kept); toast(`${bn(d)}টি ডুপ্লিকেট সরানো হয়েছে!`, 'success');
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
      if (!e.target.closest('.pqb-popover') && !e.target.closest('#pqb-more-filter-btn') && !e.target.closest('#pqb-exam-settings-btn') && !e.target.closest('#qbank-font-btn') && !e.target.closest('#formula-fs-font-btn') && !e.target.closest('#formula-hero-font-btn')) closePopovers();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePopovers(); if (moreMenu) moreMenu.classList.add('hidden'); } });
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
    openDrawer, openStaging: openStagingModal, openKeyModal, openDiagnosticModal, openTopicAutofixModal, openFontPopover, openUpdatesModal, runTopicAnalysis, resetFilters,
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
    setFont: (family) => { if (FONT_META[family]) { fontPrefs.family = family; applyFontPrefs(); } },
    setBold: (on) => { fontPrefs.weight = on ? 700 : 400; applyFontPrefs(); },
    setItalic: (on) => { fontPrefs.italic = Boolean(on); applyFontPrefs(); }
  };

  function boot() {
    injectStyles();
    applyFontPrefs();
    warmupAllFonts();
    mountOfflineStatusPill();
    wireHeader();
    if (window.PallaQBankAPI && typeof window.PallaQBankAPI.render === 'function') window.PallaQBankAPI.render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
