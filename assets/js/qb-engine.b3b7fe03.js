/* Palla Canonical Question Bank Engine (Zero-DOM Core — Browser, Worker & JSC Safe)
 * Fixes:
 *  1. Strict state-machine question boundary parser (ZERO explanation bleed, সূত্র: ≠ পরীক্ষা:)
 *  2. Zero formula-fragment tag explosion (controlled exams[] / topics[] / questionTypes[])
 *  3. Unified renderRichMathText() (inline $...$ + auto-inline legacy $$...$$ + safe **bold**)
 *  4. Universal normalizeQuestion() schema adapter (kills [object Object] forever)
 *  5. Safe SVG sanitizer + stemHash dedupe + legacy cleanup migration
 */
(function (root) {
  'use strict';

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const OPT_KEYS = ['A', 'B', 'C', 'D', 'E'];
  const OPT_LABELS = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];

  function toEnDigits(s) {
    return String(s == null ? '' : s).replace(/[০-৯]/g, (c) => {
      const idx = BN_DIGITS.indexOf(c);
      return idx >= 0 ? String(idx) : c;
    });
  }

  function toBnDigits(s) {
    return String(s == null ? '' : s).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hasLatexNoise(s) {
    return /\$|\\[a-zA-Z]+|[{}^_]|⇒|→|∝|≈|≤|≥/.test(String(s || ''));
  }

  /* ---- 1. Safe SVG Sanitizer, Safe JSON Parser & Media Contract (Anti-XSS / Anti-Proto-Pollution) ---- */
  function safeJsonParse(rawText) {
    return JSON.parse(String(rawText || ''), function (key, value) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined;
      return value;
    });
  }

  function isValidImageUrl(url) {
    const s = String(url || '').trim();
    if (!s || /<svg\b/i.test(s)) return false;
    return /^(?:https?:\/\/|\/|data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,)/i.test(s);
  }

  function sanitizeSvg(rawSvg, opts) {
    const forImgTag = Boolean(opts && opts.forImgTag);
    const s = String(rawSvg || '').replace(/<!(?:DOCTYPE|ENTITY)[\s\S]*?>/gi, '').trim();
    const m = s.match(/<svg\b[\s\S]*?<\/svg>/i);
    if (!m) return '';
    let svg = m[0];
    svg = svg.replace(/<(script|foreignObject|iframe|object|embed|link|meta|audio|video)\b[\s\S]*?<\/\1>/gi, '');
    svg = svg.replace(/<(script|foreignObject|iframe|object|embed|link|meta)\b[^>]*\/?>/gi, '');
    // Strip external image/use/feImage hrefs; keep safe local #id refs and raster data URLs
    svg = svg.replace(/<(image|use|feImage)\b([^>]*)>/gi, (full, tag, attrs) => {
      const cleaned = attrs.replace(/\s+(?:xlink:)?href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (mHref, dq, sq) => {
        const val = String(dq !== undefined ? dq : sq).trim();
        if (/^#[a-zA-Z0-9_-]+$/.test(val) || /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
          return mHref;
        }
        return '';
      });
      return `<${tag}${cleaned}>`;
    });
    svg = svg.replace(/<style\b[\s\S]*?<\/style>/gi, (blk) => {
      if (/(@import|javascript:|expression\s*\()/i.test(blk)) return '';
      return blk.replace(/url\(\s*['"]?(?!#)[^)'"]*['"]?\s*\)/gi, 'none');
    });
    svg = svg.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    svg = svg.replace(/\s+style\s*=\s*"([^"]*)"/gi, (_, st) => ` style="${st.replace(/url\(\s*['"]?(?!#)[^)'"]*['"]?\s*\)/gi, 'none').replace(/expression\s*\(/gi, '')}"`);
    svg = svg.replace(/\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|vbscript:|data:text\/html)[^"]*"|'\s*(?:javascript:|vbscript:|data:text\/html)[^']*')/gi, '');
    svg = svg.replace(/^<svg\b([^>]*)>/i, (_, attrs) => {
      let a = attrs;
      if (!/\bxmlns\s*=/i.test(a)) a += ' xmlns="http://www.w3.org/2000/svg"';
      const vbM = a.match(/\bviewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
      const wm = a.match(/\bwidth\s*=\s*["']?([\d.]+)/i);
      const hm = a.match(/\bheight\s*=\s*["']?([\d.]+)/i);
      const w = vbM ? Math.max(1, Math.round(Number(vbM[1]))) : (wm ? Math.max(1, Math.round(Number(wm[1]))) : 360);
      const h = vbM ? Math.max(1, Math.round(Number(vbM[2]))) : (hm ? Math.max(1, Math.round(Number(hm[1]))) : 120);
      if (!vbM) a += ` viewBox="0 0 ${w} ${h}"`;
      if (!/\bpreserveAspectRatio\s*=/i.test(a)) a += ' preserveAspectRatio="xMidYMid meet"';
      // Strip inline style when generating data-URL for <img>, keep numeric width/height so browsers never fail intrinsic sizing!
      if (forImgTag) {
        a = a.replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
        a = a.replace(/\s+(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
        a += ` width="${w}" height="${h}"`;
      } else {
        a = a.replace(/\s+(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
        a = a.replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
        a += ' style="width:100%;height:auto;max-height:220px;display:block;"';
      }
      return `<svg${a}>`;
    });
    // Inside <img src="data:image/svg+xml,..."> CSS currentColor always renders invisible solid black (#000)!
    if (forImgTag) {
      const imgStroke = (opts && opts.imgColor) ? String(opts.imgColor) : '#e2e8f0';
      svg = svg.replace(/\bcurrentColor\b/gi, imgStroke);
    }
    return svg;
  }

  function svgToDataUrl(rawSvg) {
    const clean = sanitizeSvg(rawSvg, { forImgTag: true });
    if (!clean) return '';
    try {
      if (typeof btoa === 'function') {
        return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(clean)));
      }
    } catch (e) {}
    return '';
  }

  function decodeSvgDataUrl(dataUrl) {
    const s = String(dataUrl || '').trim();
    if (!/^data:image\/svg\+xml;base64,/i.test(s)) return '';
    try {
      if (typeof atob === 'function') {
        return sanitizeSvg(decodeURIComponent(escape(atob(s.split(',')[1]))));
      }
    } catch (e) {}
    return '';
  }

  function renderQuestionMediaHtml(mediaObj, opts) {
    const m = mediaObj && typeof mediaObj === 'object' ? mediaObj : {};
    const alt = escapeHtml((opts && opts.alt) || m.alt || 'চিত্র');
    const extraCls = escapeHtml((opts && opts.className) || '');
    const zoomAttr = (opts && opts.zoomAttr) ? ` ${opts.zoomAttr}` : '';
    const svg = m.svg ? sanitizeSvg(m.svg, { forImgTag: false }) : '';
    if (svg) {
      return `<div class="pqb-media-wrap pqb-svg-frame ${extraCls}"${zoomAttr} role="img" aria-label="${alt}" title="বড় করে দেখতে ক্লিক করো">${svg}</div>`;
    }
    const rawUrl = String(m.imageUrl || '').trim();
    if (!rawUrl) return '';
    // Never pass raw <svg>...</svg> into <img src>
    if (/<svg\b/i.test(rawUrl)) {
      const cleanInline = sanitizeSvg(rawUrl, { forImgTag: false });
      return cleanInline
        ? `<div class="pqb-media-wrap pqb-svg-frame ${extraCls}"${zoomAttr} role="img" aria-label="${alt}" title="বড় করে দেখতে ক্লিক করো">${cleanInline}</div>`
        : '';
    }
    if (!isValidImageUrl(rawUrl)) return '';
    return `<div class="pqb-media-wrap pqb-svg-frame ${extraCls}"${zoomAttr} title="বড় করে দেখতে ক্লিক করো"><img src="${escapeHtml(rawUrl)}" alt="${alt}" loading="lazy" decoding="async" onerror="var w=this.closest('.pqb-media-wrap');if(w)w.remove();else this.remove();" style="max-height:220px;width:auto;max-width:100%;display:block;margin:0 auto;border-radius:8px;object-fit:contain;" /></div>`;
  }

  /* ---- 1B. Stem Bleed Detector & Safe Legacy Cleaner ---- */
  function detectStemBleed(stem) {
    const s = String(stem || '');
    const issues = [];
    if (/(?:^|\n)\s*ব্যাখ্যা\s*:/.test(s)) issues.push('ব্যাখ্যা_bleed');
    if (/(?:^|\n)\s*[-•*]?\s*মূল\s*সূত্র\s*:/.test(s)) issues.push('মূল_সূত্র_bleed');
    if (/(?:^|\n)\s*[-•*]?\s*সতর্কতা\s*:/.test(s)) issues.push('সতর্কতা_bleed');
    if (/(?:^|\n)\s*টপিক\s*:/.test(s)) issues.push('টপিক_bleed');
    if (/(?:^|\n)\s*[০-৯0-9]+\.\s*\[(?:পরীক্ষা|রেফারেন্স|সময়|সময়|ধরন|Exam|Ref)?/i.test(s)) issues.push('raw_header_bleed');
    if (/(?:^|\n)\s*প্রশ্ন\s*:/.test(s)) issues.push('প্রশ্ন_prefix_leak');
    if (/(?:^|\n)\s*উত্তর\s*:/.test(s)) issues.push('উত্তর_bleed');
    return issues;
  }

  function stripLeakedStemArtifacts(rawStem) {
    let s = String(rawStem || '').replace(/\r\n/g, '\n').trim();
    if (!s) return { stem: '', leakedExp: '', leakedHeader: '' };
    let leakedExp = '';
    let leakedHeader = '';
    // If a numbered header `72. [পরীক্ষা: ...]` appears AFTER leaked Q71 `ব্যাখ্যা:`, split cleanly!
    const hdrM = s.match(/(?:^|\n)([০-৯0-9]+\.\s*\[[\s\S]*?\])\s*\n([\s\S]*)$/);
    if (hdrM && hdrM.index > 0) {
      leakedExp = s.slice(0, hdrM.index).trim();
      leakedHeader = hdrM[1].trim();
      s = hdrM[2].trim();
    } else if (/^[০-৯0-9]+\.\s*\[/.test(s)) {
      const mFirst = s.match(/^([০-৯0-9]+\.\s*\[[^\]]*\])\s*\n?([\s\S]*)$/);
      if (mFirst) { leakedHeader = mFirst[1]; s = mFirst[2].trim(); }
    }
    // Strip leaked টপিক / কনসেপ্ট / সূত্র block before প্রশ্ন:
    const pIdx = s.search(/(?:^|\n)\s*প্রশ্ন\s*:\s*/);
    if (pIdx >= 0) {
      s = s.slice(pIdx).replace(/^\s*প্রশ্ন\s*:\s*/, '').trim();
    } else {
      // Remove standalone metadata lines safely
      s = s.split('\n').filter((ln) => !/^\s*(?:টপিক\s*:|কনসেপ্ট\s*:|সূত্র\s*:|[-•*]\s*(?:পদার্থবিজ্ঞান|রসায়ন|উচ্চতর গণিত|জীববিজ্ঞান)\s*>)/.test(ln)).join('\n').trim();
    }
    // Strip leading `প্রশ্ন:` prefix if still present
    s = s.replace(/^\s*প্রশ্ন\s*:\s*/, '').trim();
    return { stem: s, leakedExp, leakedHeader };
  }

  /* ---- 2. Stable Stem Hash for Deduplication ---- */
  function computeStemHash(stem) {
    const norm = toEnDigits(String(stem || ''))
      .toLowerCase()
      .replace(/\$+/g, '')
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/[\s,.;:?!'"`()[\]{}—–\-_/\\]+/g, '')
      .trim();
    if (!norm) return '';
    let h = 2166136261;
    for (let i = 0; i < norm.length; i++) {
      h ^= norm.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'q_' + (h >>> 0).toString(36) + '_' + norm.length;
  }

  /* ---- 3. Controlled Exam Institution & Year Parsing (ZERO slice(0,10) garbage!) ---- */
  const INST_RULES = [
    { re: /বুয়েট|বুয়েট|\bbuet\b/i, code: 'BUET' },
    { re: /কুয়েট|কুয়েট|\bkuet\b/i, code: 'KUET' },
    { re: /রুয়েট|রুয়েট|\bruet\b/i, code: 'RUET' },
    { re: /চুয়েট|চুয়েট|\bcuet\b/i, code: 'CUET' },
    { re: /\bckruet\b|ইঞ্জি\.?\s*গুচ্ছ/i, code: 'CKRUET' },
    { re: /বুটেক্স|\bbutex\b/i, code: 'BUTEX' },
    { re: /আইইউটি|\biut\b/i, code: 'IUT' },
    { re: /এমআইএসটি|\bmist\b/i, code: 'MIST' },
    { re: /ঢাবি|ঢাকা\s*বিশ্ববিদ্যালয়|\bdu\b/i, code: 'DU' },
    { re: /জাবি|জাহাঙ্গীরনগর|\bju\b/i, code: 'JU' },
    { re: /রাবি|রাজশাহী\s*বিশ্ববিদ্যালয়|\bru\b/i, code: 'RU' },
    { re: /চবি|চট্টগ্রাম\s*বিশ্ববিদ্যালয়|\bcu\b/i, code: 'CU' },
    { re: /সাস্ট|শাহজালাল|\bsust\b/i, code: 'SUST' },
    { re: /গুচ্ছ|\bgst\b/i, code: 'GST' },
    { re: /মেডিকেল|mbbs|\bmat\b/i, code: 'MAT' },
    { re: /ডেন্টাল|bds|\bdat\b/i, code: 'DAT' },
    { re: /বিসিএস|\bbcs\b/i, code: 'BCS' },
    { re: /এইচএসসি|\bhsc\b/i, code: 'HSC' },
    { re: /এসএসসি|\bssc\b/i, code: 'SSC' }
  ];

  function extractYear(raw) {
    const s = toEnDigits(String(raw || ''));
    const r = s.match(/(?:20)?(\d{2})\s*[-–\/]\s*(?:20)?(\d{2})/);
    if (r) return toBnDigits(`${r[1]}-${r[2]}`);
    const f = s.match(/\b(19|20)(\d{2})\b/);
    if (f) return toBnDigits(`${f[1]}${f[2]}`);
    const sh = s.match(/['’](\d{2})\b/);
    if (sh) return toBnDigits(sh[1]);
    return '';
  }

  function extractInstitution(raw) {
    const s = String(raw || '').trim();
    if (!s || hasLatexNoise(s) || s.includes('=') || s.length > 48) return '';
    for (let i = 0; i < INST_RULES.length; i++) {
      if (INST_RULES[i].re.test(s)) return INST_RULES[i].code;
    }
    return '';
  }

  function parseExamList(rawStr) {
    const out = [];
    String(rawStr || '').split(/[;,]/).forEach((part) => {
      const p = part.trim();
      if (!p || hasLatexNoise(p) || p.includes('=')) return;
      const inst = extractInstitution(p);
      const yr = extractYear(p);
      if (inst || yr) {
        out.push({ institution: inst || 'অন্যান্য', year: yr, label: p });
      }
    });
    return out;
  }

  function parseTopicPath(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') {
      const subject = String(raw.subject || '').trim();
      const paper = String(raw.paper || '').trim();
      const chapter = String(raw.chapter || raw.topic || '').trim();
      const subtopic = String(raw.subtopic || (raw.chapter && raw.topic && raw.topic !== raw.chapter ? raw.topic : '') || '').trim();
      if (!subject && !paper && !chapter && !subtopic) return null;
      const parts = [subject, paper, chapter, subtopic].filter(Boolean);
      return { subject, paper, chapter, subtopic, canonicalPath: parts.join(' > ') };
    }
    const parts = String(raw).split(/\s*(?:>|›)\s*/).map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return null;
    const subject = parts[0] || '';
    const paper = parts[1] || '';
    const chapter = parts[2] || parts[1] || '';
    const subtopic = parts[3] || '';
    return { subject, paper, chapter, subtopic, canonicalPath: parts.join(' > ') };
  }

  function cleanPhraseList(val, maxItems) {
    const arr = Array.isArray(val) ? val : (typeof val === 'string' ? val.split(/\s*(?:,|\|\||\n)+\s*/) : []);
    const out = [];
    const seen = new Set();
    for (let i = 0; i < arr.length; i++) {
      const s = String(arr[i] == null ? '' : arr[i]).replace(/^\s*[-–—•*]+\s*/, '').trim();
      if (!s) continue;
      const k = s.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(s);
      if (maxItems && out.length >= maxItems) break;
    }
    return out;
  }

  const INST_BN = {
    BUET: 'বুয়েট', KUET: 'কুয়েট', RUET: 'রুয়েট', CUET: 'চুয়েট',
    CKRUET: 'ইঞ্জি. গুচ্ছ', BUTEX: 'বুটেক্স', IUT: 'আইইউটি', MIST: 'এমআইএসটি',
    DU: 'ঢাবি', JU: 'জাবি', RU: 'রাবি', CU: 'চবি', SUST: 'সাস্ট',
    GST: 'গুচ্ছ', MAT: 'মেডিকেল', DAT: 'ডেন্টাল', BCS: 'বিসিএস',
    HSC: 'HSC', SSC: 'SSC'
  };
  function formatCompactExamLabel(ex) {
    if (!ex) return '';
    const inst = String(ex.institution || ex.university || '').trim();
    const yr = extractYear(ex.year || ex.sessionBn || ex.sessionEn || ex.label || '');
    const base = INST_BN[inst] || String(ex.label || inst || '').replace(/\b(practice|set\s*\d+|model\s*test\s*\d*)\b/gi, '').replace(/\s+/g, ' ').trim();
    if (!base && !yr) return '';
    if (yr && base) {
      const baseNoYr = base.replace(/(?:20)?[0-9০-৯]{2}\s*[-–\/]\s*(?:20)?[0-9০-৯]{2}|\b(?:19|20)[0-9০-৯]{2}\b/g, '').replace(/\s+/g, ' ').trim();
      return `${baseNoYr || base} ${yr}`.trim();
    }
    return toBnDigits(base || yr);
  }

  function letterToIndex(token) {
    const t = String(token || '').trim().toLowerCase();
    if (!t) return -1;
    if (/^(?:ক|a|1|১)(?:[\)\.\s]|$)/.test(t)) return 0;
    if (/^(?:খ|b|2|২)(?:[\)\.\s]|$)/.test(t)) return 1;
    if (/^(?:গ|c|3|৩)(?:[\)\.\s]|$)/.test(t)) return 2;
    if (/^(?:ঘ|d|4|৪)(?:[\)\.\s]|$)/.test(t)) return 3;
    if (/^(?:ঙ|e|5|৫)(?:[\)\.\s]|$)/.test(t)) return 4;
    return -1;
  }

  /* ---- 4. Universal Canonical Schema Adapter (KILLS [object Object] FOREVER) ---- */
  const canonicalRecords = new WeakSet();
  function normalizeQuestion(raw, defaults) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const def = defaults && typeof defaults === 'object' ? defaults : {};

    const stem = String(src.stem != null ? src.stem : (src.question != null ? src.question : (src.q != null ? src.q : ''))).trim();

    // Helper to normalize option media ({ svg, imageUrl, alt })
    function normMediaField(mObj, legacyStr, altText) {
      let svg = '';
      let imageUrl = '';
      let alt = altText || null;
      if (mObj && typeof mObj === 'object') {
        if (mObj.svg) svg = sanitizeSvg(mObj.svg);
        if (mObj.imageUrl && isValidImageUrl(mObj.imageUrl)) imageUrl = String(mObj.imageUrl).trim();
        else if (mObj.imageUrl && /<svg\b/i.test(String(mObj.imageUrl)) && !svg) svg = sanitizeSvg(mObj.imageUrl);
        if (mObj.alt) alt = String(mObj.alt).trim();
      }
      if (legacyStr && typeof legacyStr === 'string') {
        const s = legacyStr.trim();
        if (/^data:image\/svg\+xml;base64,/i.test(s) && !svg) svg = decodeSvgDataUrl(s);
        else if (/<svg\b/i.test(s) && !svg) svg = sanitizeSvg(s);
        else if (isValidImageUrl(s) && !imageUrl) imageUrl = s;
      }
      return { svg: svg || null, imageUrl: imageUrl || null, alt };
    }

    // Options: accept plain string array OR object array [{key, label, text, isCorrect, reason/rationale, media/svg/image}]
    const rawOpts = Array.isArray(src.options) ? src.options : [];
    const rawOptExps = Array.isArray(src.optionExplanations) ? src.optionExplanations : [];
    const rawOptImgs = Array.isArray(src.optionImages) ? src.optionImages : [];
    const rawOptSvgs = Array.isArray(src.optionSvgs) ? src.optionSvgs : [];
    const rawOptMedia = Array.isArray(src.optionMedia) ? src.optionMedia : [];
    const options = [];
    let inferredCorrect = -1;
    for (let i = 0; i < Math.min(5, rawOpts.length); i++) {
      const o = rawOpts[i];
      if (o && typeof o === 'object') {
        const text = String(o.text != null ? o.text : (o.value != null ? o.value : (o.labelText || ''))).trim();
        const rationale = String(o.rationale != null ? o.rationale : (o.reason != null ? o.reason : (o.explanation || rawOptExps[i] || ''))).trim();
        if (o.isCorrect === true || o.correct === true) inferredCorrect = i;
        const optMedia = normMediaField(o.media || rawOptMedia[i], o.svg || o.imageUrl || o.image || rawOptSvgs[i] || rawOptImgs[i], `অপশন ${OPT_LABELS[i]} চিত্র`);
        options.push({
          key: OPT_KEYS[i],
          label: OPT_LABELS[i],
          text,
          rationale,
          media: optMedia
        });
      } else {
        const optMedia = normMediaField(rawOptMedia[i], rawOptSvgs[i] || rawOptImgs[i], `অপশন ${OPT_LABELS[i]} চিত্র`);
        options.push({
          key: OPT_KEYS[i],
          label: OPT_LABELS[i],
          text: String(o == null ? '' : o).trim(),
          rationale: String(rawOptExps[i] == null ? '' : rawOptExps[i]).trim(),
          media: optMedia
        });
      }
    }

    // Correct index fidelity: 0..3 for 4-opt MCQs, 0..4 strictly when options.length === 5!
    let correctIndex = -1;
    let outOfBoundsAns = false;
    if (typeof src.answerIndex === 'number' && src.answerIndex >= 0) {
      if (src.answerIndex < options.length) correctIndex = src.answerIndex;
      else outOfBoundsAns = true;
    } else if (typeof src.correctIndex === 'number' && src.correctIndex >= 0) {
      if (src.correctIndex < options.length) correctIndex = src.correctIndex;
      else outOfBoundsAns = true;
    } else if (src.answerKey != null && letterToIndex(src.answerKey) >= 0) {
      const li = letterToIndex(src.answerKey);
      if (li < options.length) correctIndex = li;
      else outOfBoundsAns = true;
    } else if (src.answer != null) {
      const parsedAns = parseAnswerToken(src.answer, options);
      if (parsedAns >= 0 && parsedAns < options.length) correctIndex = parsedAns;
      else if (parsedAns >= options.length) outOfBoundsAns = true;
    } else if (inferredCorrect >= 0 && inferredCorrect < options.length) {
      correctIndex = inferredCorrect;
    }

    // Reconcile against explicit option rationales (`- সঠিক:` vs `- ভুল:`)!
    const ratCorrectIdxs = [];
    const ratWrongIdxs = [];
    for (let i = 0; i < options.length; i++) {
      const rTxt = String(options[i].rationale || '').trim();
      if (/^(?:✓\s*)?(?:সঠিক(?:\s*উত্তর)?|correct|right)\s*[:：!—–\-]/i.test(rTxt) || /^(?:✓\s*)?(?:সঠিক\s*উত্তর|correct)\s*$/i.test(rTxt)) {
        ratCorrectIdxs.push(i);
      } else if (/^(?:✕\s*|×\s*)?(?:ভুল(?:\s*উত্তর)?|incorrect|wrong)\s*[:：!—–\-]/i.test(rTxt)) {
        ratWrongIdxs.push(i);
      }
    }
    if (correctIndex < 0 && ratCorrectIdxs.length === 1) {
      correctIndex = ratCorrectIdxs[0];
    }
    const ansMismatch = Boolean(
      correctIndex >= 0 &&
      ratCorrectIdxs.length === 1 &&
      ratCorrectIdxs[0] !== correctIndex &&
      (ratWrongIdxs.indexOf(correctIndex) !== -1 || !src._manualAnsOverride)
    );

    const finalAnsStr = String(src.finalAnswer != null ? src.finalAnswer : (src.writtenAnswer || '')).trim();
    const rawExpTextForSteps = typeof src.explanation === 'string'
      ? src.explanation.trim()
      : (src.explanation && typeof src.explanation === 'object' ? String(src.explanation.fullText || src.explanation.text || '').trim() : '');
    let rawSteps = Array.isArray(src.solutionSteps)
      ? src.solutionSteps.map((s) => String(s || '').trim()).filter(Boolean)
      : (typeof src.writtenSteps === 'string' && src.writtenSteps.trim()
          ? src.writtenSteps.split('\n').map((s) => s.replace(/^\s*[-–—•*]\s*/, '').trim()).filter(Boolean)
          : (typeof src.solutionSteps === 'string' && src.solutionSteps.trim()
              ? src.solutionSteps.split('\n').map((s) => s.replace(/^\s*[-–—•*]\s*/, '').trim()).filter(Boolean)
              : []));
    const writtenMarksNum = Number(toEnDigits(src.marks || src.fullMarks || 0));
    const isWritten = src.type === 'written' || (options.length === 0 && Boolean(finalAnsStr || src.writtenSteps || rawSteps.length));
    if (isWritten && !rawSteps.length && rawExpTextForSteps) {
      rawSteps = rawExpTextForSteps.split('\n').map((s) => s.replace(/^\s*[-–—•*]\s*/, '').trim()).filter(Boolean);
    }
    const explicitValidAns = !isWritten && !outOfBoundsAns && correctIndex >= 0 && correctIndex < Math.max(1, options.length);
    const needsReview = isWritten
      ? (!stem || (!finalAnsStr && !rawSteps.length && !rawExpTextForSteps))
      : (!explicitValidAns || ansMismatch || options.length < 4 || !stem);
    if (isWritten) {
      correctIndex = null;
    } else if (!explicitValidAns) {
      correctIndex = null;
    }

    // Explanation: accept string OR { mainFormula, warning, fullText }
    let mainFormula = '';
    let warning = '';
    let fullText = '';
    if (src.explanation && typeof src.explanation === 'object') {
      mainFormula = String(src.explanation.mainFormula || src.explanation.formula || '').trim();
      warning = String(src.explanation.warning || src.explanation.caution || '').trim();
      fullText = String(src.explanation.fullText || src.explanation.text || '').trim();
      if (!fullText) {
        const parts = [];
        if (mainFormula) parts.push(`মূল সূত্র: ${mainFormula}`);
        if (warning) parts.push(`সতর্কতা: ${warning}`);
        fullText = parts.join('\n');
      }
    } else {
      fullText = String(src.explanation == null ? '' : src.explanation).trim();
      const lines = fullText.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const t = lines[i].replace(/^\s*[-–—•*]+\s*/, '').trim();
        if (/^মূল\s*সূত্র\s*:/.test(t) && !mainFormula) mainFormula = t.replace(/^মূল\s*সূত্র\s*:\s*/, '').trim();
        if (/^সতর্কতা\s*:/.test(t) && !warning) warning = t.replace(/^সতর্কতা\s*:\s*/, '').trim();
      }
      if (!warning && src.caution) warning = String(src.caution).trim();
    }

    // Topics (also accept flat subject / paper / chapter / topic from palla-topic-bundle-v1!)
    const SUBJ_MAP_BN = { english: 'ইংরেজি', physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত', 'higher math': 'উচ্চতর গণিত', 'গণিত': 'উচ্চতর গণিত' };
    const PAPER_MAP_BN = { '1': '১ম পত্র', '1st': '১ম পত্র', '১': '১ম পত্র', '2': '২য় পত্র', '2nd': '২য় পত্র', '২': '২য় পত্র' };
    const rawTopics = Array.isArray(src.topics) && src.topics.length ? src.topics : (Array.isArray(def.topics) ? def.topics : []);
    let topics = rawTopics.map(parseTopicPath).filter(Boolean);
    if (!topics.length && (src.subject || src.chapter || src.topic)) {
      const sRaw = String(src.subject || '').trim();
      const sBn = SUBJ_MAP_BN[sRaw.toLowerCase()] || sRaw;
      const pRaw = String(src.paper || '').trim();
      const pBn = PAPER_MAP_BN[pRaw.toLowerCase()] || pRaw;
      const ch = String(src.chapter || '').trim();
      const tp = String(src.topic || ch || '').trim();
      const pathStr = [sBn, pBn, ch, tp && tp !== ch ? tp : ''].filter(Boolean).join(' > ');
      const parsedT = parseTopicPath(pathStr);
      if (parsedT) topics = [parsedT];
    }

    // Exams (strictly from exams[] or clean examSource/reference/exam/ref — NEVER from সূত্র:!)
    let exams = [];
    if (Array.isArray(src.exams) && src.exams.length) {
      exams = src.exams.map((ex) => {
        if (!ex) return null;
        if (typeof ex === 'string') return parseExamList(ex)[0] || null;
        const instRaw = ex.institution || ex.university || ex.inst || '';
        const inst = extractInstitution(instRaw) || (!hasLatexNoise(instRaw) && String(instRaw).length <= 32 ? String(instRaw).trim() : '');
        const yr = extractYear(ex.year || ex.session || ex.label || '') || String(ex.year || '').trim();
        if (!inst && !yr) return null;
        return { institution: inst || 'অন্যান্য', year: yr, label: String(ex.label || [instRaw, yr].filter(Boolean).join(' ')).trim() };
      }).filter(Boolean);
    } else {
      const refCandidate = String(src.examSource || src.exam || src.reference || src.ref || def.reference || '').trim();
      if (refCandidate && !hasLatexNoise(refCandidate)) {
        exams = parseExamList(refCandidate);
        if (!exams.length) {
          exams = [{ institution: refCandidate.split(/\s+/)[0] || 'অন্যান্য', year: (refCandidate.match(/\d{2}-\d{2}/) || [''])[0], label: refCandidate }];
        }
      }
      if (!exams.length && Array.isArray(def.exams)) {
        exams = def.exams.slice();
      }
    }

    // Question types / meta badges
    const qTypes = cleanPhraseList(src.questionTypes || src.tags || (src.standard ? [src.standard] : []) || def.questionTypes || [], 6)
      .filter((t) => !hasLatexNoise(t) && t.length <= 36);

    // Concepts & formulas (kept strictly out of top filter chips!)
    const concepts = cleanPhraseList(src.concepts, 10).filter((c) => !c.includes('$$'));
    const formulas = cleanPhraseList(src.formulas || (src.formulaTitle ? [src.formulaTitle] : []), 8);
    const formulaLatex = String(src.formulaLatex || '').trim();
    const formulaIds = cleanPhraseList(src.formulaIds, 12);
    const questionGraphIds = cleanPhraseList(src.questionGraphIds, 12);
    const graphIds = cleanPhraseList(src.graphIds, 12);
    const flowchartIds = cleanPhraseList(src.flowchartIds, 12);

    let alternatives = cleanPhraseList(src.alternatives || src.altMethods, 6);
    if (!alternatives.length) {
      const rawExpTxt = typeof src.explanation === 'string'
        ? src.explanation
        : ((src.explanation && (src.explanation.fullText || src.explanation.mainFormula)) || '');
      const altM = String(rawExpTxt).match(/বিকল্প(?:\s*কৌশল|\s*পদ্ধতি|\s*শর্টকাট)?\s*[:：]\s*([^\n]+)/i);
      if (altM && altM[1]) alternatives = cleanPhraseList([altM[1]], 6);
    }
    const twists = cleanPhraseList(Array.isArray(src.twists) ? src.twists : (src.twist ? [src.twist] : []), 6);

    // Separate Pre-Answer questionMedia vs Post-Answer explanationMedia (ANTI-SPOILER!)
    // Rule: Default imported `চিত্রSVG:` / legacy `media.svg` / `svgSlide` -> explanationMedia (post-answer ONLY)
    //       unless explicitly tagged as questionMedia / `প্রশ্নচিত্রSVG:` / `isQuestionDiagram: true`.
    const isExplicitQuestionDiag = Boolean(src.isQuestionDiagram || questionGraphIds.length > 0 || (src.questionMedia && (src.questionMedia.svg || src.questionMedia.imageUrl)));
    let qSvg = '';
    let qImageUrl = '';
    let qAlt = null;
    let eSvg = '';
    let eImageUrl = '';
    let eAlt = null;

    if (src.questionMedia && typeof src.questionMedia === 'object') {
      qSvg = sanitizeSvg(src.questionMedia.svg || '');
      qImageUrl = isValidImageUrl(src.questionMedia.imageUrl) ? String(src.questionMedia.imageUrl).trim() : '';
      qAlt = src.questionMedia.alt ? String(src.questionMedia.alt).trim() : null;
    }
    if (src.explanationMedia && typeof src.explanationMedia === 'object') {
      eSvg = sanitizeSvg(src.explanationMedia.svg || '');
      eImageUrl = isValidImageUrl(src.explanationMedia.imageUrl) ? String(src.explanationMedia.imageUrl).trim() : '';
      eAlt = src.explanationMedia.alt ? String(src.explanationMedia.alt).trim() : null;
    }

    // Legacy `media` field: route to questionMedia ONLY if explicitly flagged, otherwise explanationMedia!
    if (src.media && typeof src.media === 'object') {
      const mSvg = sanitizeSvg(src.media.svg || '');
      const mUrl = isValidImageUrl(src.media.imageUrl) ? String(src.media.imageUrl).trim() : '';
      const mCap = src.media.caption ? String(src.media.caption).trim() : null;
      if (isExplicitQuestionDiag) {
        if (!qSvg && mSvg) qSvg = mSvg;
        if (!qImageUrl && mUrl) qImageUrl = mUrl;
        if (!qAlt && mCap) qAlt = mCap;
      } else {
        if (!eSvg && mSvg) eSvg = mSvg;
        if (!eImageUrl && mUrl) eImageUrl = mUrl;
        if (!eAlt && mCap) eAlt = mCap;
      }
    }

    // Explicit `svgSlide` / `explanationImage` / `expImage` -> ALWAYS explanationMedia
    if (!eSvg && (src.svgSlide || src.explanationSvg)) {
      eSvg = sanitizeSvg(src.svgSlide || src.explanationSvg);
    }
    if (!eSvg && src.svg && !isExplicitQuestionDiag) {
      eSvg = sanitizeSvg(src.svg);
    }
    if (!eImageUrl && (src.explanationImage || src.expImage)) {
      const rawExpIm = String(src.explanationImage || src.expImage || '').trim();
      if (/^data:image\/svg\+xml;base64,/i.test(rawExpIm)) {
        if (!eSvg) eSvg = decodeSvgDataUrl(rawExpIm);
      } else if (/<svg\b/i.test(rawExpIm)) {
        if (!eSvg) eSvg = sanitizeSvg(rawExpIm);
      } else if (isValidImageUrl(rawExpIm)) {
        eImageUrl = rawExpIm;
      }
    }

    // Explicit `questionSvg` / `svgDiagram` (when marked) -> questionMedia
    if (!qSvg && src.questionSvg) qSvg = sanitizeSvg(src.questionSvg);
    if (src.svgDiagram && isExplicitQuestionDiag && !qSvg) qSvg = sanitizeSvg(src.svgDiagram);
    else if (src.svgDiagram && !isExplicitQuestionDiag && !eSvg) eSvg = sanitizeSvg(src.svgDiagram);

    // Legacy `image`: if it's an SVG data-URL or raw SVG string and NOT explicitly a question diagram,
    // move it safely into explanationMedia (anti-spoiler!). Real raster URLs stay in questionMedia.
    if (src.image && typeof src.image === 'string') {
      const im = src.image.trim();
      if (/^data:image\/svg\+xml;base64,/i.test(im)) {
        const decoded = decodeSvgDataUrl(im);
        if (isExplicitQuestionDiag) {
          if (!qSvg && decoded) qSvg = decoded;
        } else {
          if (!eSvg && decoded) eSvg = decoded;
        }
      } else if (/<svg\b/i.test(im)) {
        if (isExplicitQuestionDiag) {
          if (!qSvg) qSvg = sanitizeSvg(im);
        } else {
          if (!eSvg) eSvg = sanitizeSvg(im);
        }
      } else if (isValidImageUrl(im) && !qImageUrl) {
        qImageUrl = im;
      }
    }

    // Detect stem bleed (flag needsReview if contaminated — NEVER silently hide without flagging!)
    const bleedIssues = detectStemBleed(stem);
    if (bleedIssues.length) needsReview = true;

    const rawTime = Number(src.timeSec || src.suggestedSec || def.timeSec || 30);
    const timeSec = Number.isFinite(rawTime) && rawTime >= 5 ? Math.min(600, Math.round(rawTime)) : 30;
    const status = src.status === 'draft' ? 'draft' : (needsReview ? 'needsReview' : (src.status === 'needsReview' ? 'needsReview' : 'published'));
    const refLabel = exams.length ? exams.map((e) => e.label || `${e.institution} ${e.year}`.trim()).join('; ') : '';

    const record = {
      id: String(src.id || ''),
      number: Number.isFinite(Number(src.number)) && Number(src.number) > 0 ? Number(src.number) : null,
      type: isWritten ? 'written' : 'mcq',
      stem,
      question: stem, // backward-compat alias
      options,
      optionExplanations: options.map((o) => o.rationale), // backward-compat alias
      correctIndex,
      optionCount: isWritten ? 0 : options.length,
      marks: isWritten ? (Number.isFinite(writtenMarksNum) && writtenMarksNum > 0 ? writtenMarksNum : 10) : null,
      solutionSteps: isWritten ? rawSteps : [],
      finalAnswer: isWritten ? finalAnsStr : '',
      writtenAnswer: isWritten ? finalAnsStr : String(src.writtenAnswer || '').trim(),
      writtenSteps: isWritten ? rawSteps.join('\n') : String(src.writtenSteps || '').trim(),
      explanation: { mainFormula, warning, fullText },
      alternatives,
      altMethods: alternatives, // backward-compat alias
      twists,
      topics,
      exams,
      reference: refLabel, // clean exam-only reference (NEVER সূত্র:)
      questionTypes: qTypes,
      standard: qTypes[0] || '', // backward-compat alias
      concepts,
      formulas,
      formulaLatex,
      formulaIds,
      questionGraphIds,
      graphIds,
      flowchartIds,
      examSource: String(src.examSource || refLabel || '').trim(),
      subject: String(src.subject || '').trim(),
      paper: String(src.paper || '').trim(),
      chapter: String(src.chapter || '').trim(),
      topic: String(src.topic || '').trim(),
      timeSec,
      questionMedia: { svg: qSvg || null, imageUrl: qImageUrl || null, alt: qAlt },
      explanationMedia: { svg: eSvg || null, imageUrl: eImageUrl || null, alt: eAlt },
      // Keep media pointing to questionMedia (NO spoiler!) for any legacy reader
      media: { svg: qSvg || null, imageUrl: qImageUrl || null, caption: qAlt },
      image: qImageUrl || (qSvg ? svgToDataUrl(qSvg) : ''), // STRICTLY pre-answer questionMedia only!
      explanationImage: eImageUrl || (eSvg ? svgToDataUrl(eSvg) : ''), // STRICTLY post-answer explanationMedia only!
      isQuestionDiagram: isExplicitQuestionDiag,
      bleedIssues,
      status,
      note: src.note ? String(src.note).trim() : null,
      needsReview,
      stemHash: computeStemHash(stem),
      createdAt: Number(src.createdAt || src.addedAt || Date.now()),
      updatedAt: Number(src.updatedAt || Date.now())
    };
    canonicalRecords.add(record);
    return record;
  }

  /* ---- 5. Projection to Legacy Quiz/Battle Format (ANTI-SPOILER & 100% COMPATIBLE!) ---- */
  function toLegacyQuizItem(canonicalQ) {
    const q = normalizeQuestion(canonicalQ);
    const qUrl = q.questionMedia.imageUrl || (q.questionMedia.svg ? svgToDataUrl(q.questionMedia.svg) : '');
    const eUrl = q.explanationMedia.imageUrl || (q.explanationMedia.svg ? svgToDataUrl(q.explanationMedia.svg) : '');
    return {
      id: q.id,
      number: q.number,
      type: q.type,
      standard: q.questionTypes[0] || '',
      reference: q.reference,
      timeSec: q.timeSec,
      question: q.stem,
      image: qUrl, // STRICTLY pre-answer questionMedia ONLY
      questionSvg: q.questionMedia.svg || '',
      questionMedia: q.questionMedia,
      marks: q.marks,
      solutionSteps: Array.isArray(q.solutionSteps) ? q.solutionSteps.slice() : [],
      finalAnswer: q.finalAnswer || q.writtenAnswer || '',
      writtenAnswer: q.writtenAnswer || q.finalAnswer || '',
      writtenSteps: q.writtenSteps || (Array.isArray(q.solutionSteps) ? q.solutionSteps.join('\n') : ''),
      options: q.options.map((o) => o.text),
      optionExplanations: q.options.map((o) => o.rationale),
      optionImages: q.options.map((o) => (o.media && o.media.imageUrl) ? o.media.imageUrl : ((o.media && o.media.svg) ? svgToDataUrl(o.media.svg) : '')),
      optionSvgs: q.options.map((o) => (o.media && o.media.svg) ? o.media.svg : ''),
      optionMedia: q.options.map((o) => o.media || { svg: null, imageUrl: null, alt: null }),
      correctIndex: q.correctIndex,
      explanation: q.explanation.fullText,
      explanationMainFormula: q.explanation.mainFormula,
      explanationWarning: q.explanation.warning,
      explanationImage: eUrl, // STRICTLY post-answer explanationMedia ONLY
      explanationSvg: q.explanationMedia.svg || '',
      explanationMedia: q.explanationMedia,
      twists: q.twists.slice(),
      concepts: q.concepts.slice(),
      altMethods: q.alternatives.slice(),
      topics: q.topics.slice(),
      exams: q.exams.slice(),
      formulaIds: q.formulaIds.slice()
    };
  }

  function parseAnswerToken(rawVal, options) {
    const s = toEnDigits(String(rawVal == null ? '' : rawVal)).trim();
    if (!s) return -1;
    // Direct letter / parenthesized letter / Option prefix: `গ`, `ঙ`, `(E)`, `অপশন ঘ`, `Option C`, `গ) 10/9`
    const prefM = s.match(/^(?:(?:সঠিক(?:\s*উত্তর)?|অপশন|option|ans(?:wer)?)\s*[:\-–—]?\s*)?\(?([কখগঘঙABCDEabcde1-5])\)?(?:\s*[\)\.\:।\-–—]|\s|$)/i);
    if (prefM) {
      const idx = letterToIndex(prefM[1]);
      if (idx >= 0) return idx;
    }
    // Fallback: match exact option text
    if (Array.isArray(options) && options.length) {
      const norm = (x) => String(x || '').replace(/\$+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const target = norm(s);
      if (target) {
        for (let i = 0; i < options.length; i++) {
          const ot = norm(typeof options[i] === 'string' ? options[i] : (options[i] && options[i].text));
          if (ot && ot === target) return i;
        }
      }
    }
    return -1;
  }

  /* ---- 6. Strict Deterministic State-Machine Parser (ZERO Bleed!) ---- */
  function parseQuestionsOffline(rawText, defaults) {
    const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!text) return [];

    // Direct JSON import
    if (text.startsWith('[') || text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text);
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.questions) ? parsed.questions : [parsed]);
        return arr.filter((x) => x && typeof x === 'object').map((x) => normalizeQuestion(x, defaults));
      } catch (e) {}
    }

    const lines = text.split('\n');
    // Strict question header splitter:
    //  1) Primary: `^([০-৯0-9]+)\.\s*\[`  (canonical structured blocks)
    //  2) Fallback: standalone blank-line-preceded numbered question `^([০-৯0-9]+)\.\s+\S`
    const hasBracketHeaders = lines.some((l) => /^\s*[০-৯0-9]+\.\s*\[/.test(l));
    const blocks = [];
    let curLines = [];
    let curNum = null;

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const prevBlank = i === 0 || !lines[i - 1].trim();
      const bracketMatch = ln.match(/^\s*([০-৯0-9]+)\.\s*(\[[\s\S]*)$/);
      const qWordMatch = ln.match(/^\s*(?:Q|প্রশ্ন)\s*([০-৯0-9]+)[\.\:\-]\s+(.+)$/i);
      const looseNumMatch = !hasBracketHeaders && (prevBlank || (i > 0 && /^\s*(?:ব্যাখ্যা|বিকল্প|ঘোরানো|চিত্র\s*SVG|উত্তর|Ans)/i.test(lines[i - 1])) || (i > 0 && /^\s*[-•*]\s*(?:মূল\s*সূত্র|সতর্কতা)/i.test(lines[i - 1]))) && ln.match(/^\s*([০-৯0-9]+)\.\s+(?!\s*[-•*])(.+)$/);
      const sepMatch = bracketMatch || qWordMatch || looseNumMatch;

      if (sepMatch) {
        if (curLines.length) blocks.push({ num: curNum, lines: curLines });
        curNum = Number(toEnDigits(sepMatch[1])) || null;
        curLines = [ln];
      } else {
        curLines.push(ln);
      }
    }
    if (curLines.length) blocks.push({ num: curNum, lines: curLines });

    const results = [];
    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      const blines = blk.lines;
      // Ignore empty/prelude noise before first real question
      const joined = blines.join('\n');
      if (!/(?:প্রশ্ন\s*:|[কখগঘঙABCDEabcde]\)|উত্তর\s*:|সমাধান\s*:|চূড়ান্ত\s*উত্তর\s*:|মার্কস\s*:|পূর্ণমান\s*:|লিখিত)/i.test(joined)) continue;

      const draft = {
        number: blk.num,
        type: 'mcq',
        marks: 10,
        solutionSteps: [],
        finalAnswer: '',
        stem: '',
        options: [],
        answerKey: null,
        explanation: { mainFormula: '', warning: '', fullText: '' },
        alternatives: [],
        twists: [],
        topics: [],
        exams: [],
        questionTypes: [],
        concepts: [],
        formulas: [],
        timeSec: defaults && defaults.timeSec ? Number(defaults.timeSec) : 30,
        questionMedia: { svg: null, imageUrl: null, alt: null },
        explanationMedia: { svg: null, imageUrl: null, alt: null },
        note: null
      };

      let section = 'header';
      let curOptIdx = -1;
      let svgBuf = null;
      let svgTarget = 'explanation';
      const expLines = [];
      const solSteps = [];

      for (let li = 0; li < blines.length; li++) {
        const rawLine = blines[li];
        const tr = rawLine.trim();

        // Multi-line SVG capture mode
        if (svgBuf !== null) {
          svgBuf.push(rawLine);
          if (/<\/svg>/i.test(rawLine)) {
            const cleanSvg = sanitizeSvg(svgBuf.join('\n'));
            if (svgTarget === 'question') draft.questionMedia.svg = cleanSvg;
            else draft.explanationMedia.svg = cleanSvg;
            svgBuf = null;
            section = 'done';
          }
          continue;
        }
        if (!tr) continue;

        // 1) Question header line with [...] metadata
        if (li === 0 && /^\s*[০-৯0-9]+\.\s*\[/.test(tr)) {
          const brackets = tr.match(/\[([^\]]+)\]/g) || [];
          for (let k = 0; k < brackets.length; k++) {
            const inner = brackets[k].slice(1, -1).trim();
            // Split pipe-delimited meta chunks: পরীক্ষা: ... | সময়: 25s | ধরন: লিখিত | মার্কস: 10
            const parts = inner.split('|');
            for (let p = 0; p < parts.length; p++) {
              const part = parts[p].trim();
              const exM = part.match(/^(?:পরীক্ষা|রেফারেন্স|Exam|Ref)\s*:\s*(.+)$/i);
              const tM = part.match(/^(?:সময়|সময়|Time)\s*:\s*([০-৯0-9]+)\s*s?$/i) || part.match(/^([০-৯0-9]+)\s*s$/i);
              const mM = part.match(/^(?:মার্কস|নম্বর|পূর্ণমান|Marks)\s*:\s*([০-৯0-9\.]+)$/i);
              const dM = part.match(/^(?:ধরন|Type|ট্যাগ)\s*:\s*(.+)$/i);
              if (exM) draft.exams.push(...parseExamList(exM[1]));
              else if (tM) draft.timeSec = Math.max(5, Math.min(600, Number(toEnDigits(tM[1])) || 30));
              else if (mM) { draft.marks = Number(toEnDigits(mM[1])) || 10; draft.type = 'written'; }
              else if (dM) {
                const tags = cleanPhraseList(dM[1], 6);
                draft.questionTypes.push(...tags);
                if (tags.some((tg) => /লিখিত|রিটেন|written/i.test(tg))) draft.type = 'written';
              }
              else if (/^(?:লিখিত|রিটেন|written)$/i.test(part)) draft.type = 'written';
              else if (extractInstitution(part) || extractYear(part)) draft.exams.push(...parseExamList(part));
            }
          }
          section = 'header';
          continue;
        }
        // 1B) Non-bracket numbered header line: `১. প্রশ্ন: ...` / `1. What is ...` / `Q1: ...`
        if (li === 0 && !/^\s*[০-৯0-9]+\.\s*\[/.test(tr)) {
          const inlineStem = tr.replace(/^(?:(?:Q|প্রশ্ন)\s*[০-৯0-9]+[\.\:\-]|[০-৯0-9]+\.)\s*(?:প্রশ্ন\s*:\s*)?/i, '').trim();
          if (inlineStem && !/^(?:টপিক|কনসেপ্ট|সূত্র)\s*:/.test(inlineStem)) {
            draft.stem = inlineStem;
            section = 'stem';
            continue;
          }
        }

        // 2) Section switchers (strictly separates সূত্র: from পরীক্ষা:!)
        if (/^টপিক\s*:/.test(tr)) {
          section = 'topic'; curOptIdx = -1;
          const rest = tr.replace(/^টপিক\s*:\s*/, '').trim();
          if (rest) rest.split(/[;]/).forEach((x) => { const tp = parseTopicPath(x); if (tp) draft.topics.push(tp); });
          continue;
        }
        if (/^কনসেপ্ট\s*:/.test(tr)) {
          section = 'concept'; curOptIdx = -1;
          const rest = tr.replace(/^কনসেপ্ট\s*:\s*/, '').trim();
          if (rest) draft.concepts.push(...cleanPhraseList(rest, 10));
          continue;
        }
        if (/^সূত্র\s*:/.test(tr)) {
          // CRITICAL: সূত্র: goes STRICTLY into formulas[], NEVER into exams/reference!
          section = 'formula'; curOptIdx = -1;
          const rest = tr.replace(/^সূত্র\s*:\s*/, '').trim();
          if (rest) draft.formulas.push(rest);
          continue;
        }
        if (/^প্রশ্ন\s*:/.test(tr)) {
          section = 'stem'; curOptIdx = -1;
          const rest = tr.replace(/^প্রশ্ন\s*:\s*/, '').trim();
          if (rest) draft.stem = rest;
          continue;
        }
        if (/^(?:মার্কস|নম্বর|পূর্ণমান|Marks)\s*:/i.test(tr)) {
          const mv = Number(toEnDigits(tr.replace(/^(?:মার্কস|নম্বর|পূর্ণমান|Marks)\s*:\s*/i, '').trim()));
          if (Number.isFinite(mv) && mv > 0) { draft.marks = mv; draft.type = 'written'; }
          continue;
        }
        if (/^(?:ধাপে\s*ধাপে\s*সমাধান|সমাধান|Solution(?:\s*Steps)?)\s*:/i.test(tr)) {
          draft.type = 'written';
          section = 'solution'; curOptIdx = -1;
          const rest = tr.replace(/^(?:ধাপে\s*ধাপে\s*সমাধান|সমাধান|Solution(?:\s*Steps)?)\s*:\s*/i, '').trim();
          if (rest) solSteps.push(rest);
          continue;
        }
        if (/^(?:চূড়ান্ত\s*উত্তর|চূড়ান্ত\s*উত্তর|Final\s*Answer)\s*:/i.test(tr)) {
          draft.type = 'written';
          section = 'finalAnswer'; curOptIdx = -1;
          const rest = tr.replace(/^(?:চূড়ান্ত\s*উত্তর|চূড়ান্ত\s*উত্তর|Final\s*Answer)\s*:\s*/i, '').trim();
          if (rest) { draft.finalAnswer = rest; draft.writtenAnswer = rest; }
          continue;
        }
        if (/^(?:উত্তর|সঠিক\s*উত্তর|Answer|Ans)\s*[:：\-–—]/i.test(tr)) {
          section = 'answer'; curOptIdx = -1;
          const rest = tr.replace(/^(?:উত্তর|সঠিক\s*উত্তর|Answer|Ans)\s*[:：\-–—]\s*/i, '').trim();
          if (rest) {
            if (draft.type === 'written' && !draft.options.length) {
              draft.finalAnswer = rest;
              draft.writtenAnswer = rest;
            } else {
              draft.answer = rest;
            }
          }
          continue;
        }
        if (/^(?:ব্যাখ্যা|Explanation)\s*:/.test(tr)) {
          section = 'explanation'; curOptIdx = -1;
          const rest = tr.replace(/^(?:ব্যাখ্যা|Explanation)\s*:\s*/i, '').trim();
          if (rest) expLines.push(rest);
          continue;
        }
        if (/^(?:বিকল্প|Alt(?:ernative)?)\s*:/.test(tr)) {
          section = 'alt'; curOptIdx = -1;
          const rest = tr.replace(/^(?:বিকল্প|Alt(?:ernative)?)\s*:\s*/i, '').trim();
          if (rest) draft.alternatives.push(rest);
          continue;
        }
        if (/^(?:ঘোরানো|ভ্যারিয়েশন|ভ্যারিয়েশন|Twist)\s*:/.test(tr)) {
          section = 'twist'; curOptIdx = -1;
          const rest = tr.replace(/^(?:ঘোরানো|ভ্যারিয়েশন|ভ্যারিয়েশন|Twist)\s*:\s*/i, '').trim();
          if (rest) draft.twists.push(rest);
          continue;
        }
        if (/^নোট\s*:/.test(tr)) {
          draft.note = tr.replace(/^নোট\s*:\s*/, '').trim();
          section = 'note'; curOptIdx = -1;
          continue;
        }
        if (/^(?:প্রশ্ন\s*চিত্র\s*SVG|QuestionSVG|StemSVG)\s*:/i.test(tr)) {
          const rest = rawLine.replace(/^\s*(?:প্রশ্ন\s*চিত্র\s*SVG|QuestionSVG|StemSVG)\s*:\s*/i, '');
          if (/<svg\b/i.test(rest)) {
            if (/<\/svg>/i.test(rest)) {
              draft.questionMedia.svg = sanitizeSvg(rest);
              section = 'done';
            } else {
              svgTarget = 'question';
              svgBuf = [rest];
            }
          }
          continue;
        }
        // Option media attachment (inline SVG or image URL inside an option — supports ক–ঙ / A–E!)
        const optNamedImgM = tr.match(/^([কখগঘঙABCDEabcde])_(?:চিত্র|img|image|svg)\s*:\s*(.+)$/i);
        if (optNamedImgM) {
          const oIdx = letterToIndex(optNamedImgM[1]);
          const val = optNamedImgM[2].trim();
          if (oIdx >= 0 && val) {
            while (draft.options.length <= oIdx) {
              draft.options.push({ key: OPT_KEYS[draft.options.length], label: OPT_LABELS[draft.options.length], text: '', rationale: '', media: { svg: null, imageUrl: null, alt: null } });
            }
            if (/<svg\b/i.test(val)) draft.options[oIdx].media.svg = sanitizeSvg(val);
            else if (isValidImageUrl(val)) draft.options[oIdx].media.imageUrl = val;
          }
          continue;
        }
        if (section === 'options' && curOptIdx >= 0 && /^(?:অপশন\s*চিত্র(?:SVG)?|চিত্র(?:SVG)?|OptionSVG|OptionImg)\s*:/i.test(tr)) {
          const val = rawLine.replace(/^\s*(?:অপশন\s*চিত্র(?:SVG)?|চিত্র(?:SVG)?|OptionSVG|OptionImg)\s*:\s*/i, '').trim();
          if (!draft.options[curOptIdx].media) draft.options[curOptIdx].media = { svg: null, imageUrl: null, alt: null };
          if (/<svg\b/i.test(val)) draft.options[curOptIdx].media.svg = sanitizeSvg(val);
          else if (isValidImageUrl(val)) draft.options[curOptIdx].media.imageUrl = val;
          continue;
        }
        if (/^(?:চিত্র\s*SVG|SVG\s*চিত্র|Svg|DiagramSVG|ব্যাখ্যা\s*SVG|ExpSVG)\s*:/i.test(tr)) {
          // ANTI-SPOILER: Default `চিত্রSVG:` ALWAYS routes to explanationMedia (post-answer ONLY)!
          const rest = rawLine.replace(/^\s*(?:চিত্র\s*SVG|SVG\s*চিত্র|Svg|DiagramSVG|ব্যাখ্যা\s*SVG|ExpSVG)\s*:\s*/i, '');
          if (/<svg\b/i.test(rest)) {
            if (/<\/svg>/i.test(rest)) {
              draft.explanationMedia.svg = sanitizeSvg(rest);
              section = 'done';
            } else {
              svgTarget = 'explanation';
              svgBuf = [rest];
            }
          }
          continue;
        }

        // 3) Option lines ক)/খ)/গ)/ঘ)/ঙ), ক., (ক), or A)/B)/C)/D)/E) — only before উত্তর:
        const optM = section !== 'explanation' && section !== 'alt' && section !== 'twist' && section !== 'solution'
          ? tr.match(/^\(?([কখগঘঙABCDEabcde])[\)\.]\s*(.+)$/)
          : null;
        if (optM && (section === 'stem' || section === 'options' || section === 'header')) {
          const idx = letterToIndex(optM[1]);
          if (idx >= 0) {
            while (draft.options.length <= idx) {
              draft.options.push({ key: OPT_KEYS[draft.options.length], label: OPT_LABELS[draft.options.length], text: '', rationale: '', media: { svg: null, imageUrl: null, alt: null } });
            }
            draft.options[idx].text = optM[2].trim();
            curOptIdx = idx;
            section = 'options';
            continue;
          }
        }

        // 4) Strict section-scoped continuation lines (ZERO bleed!)
        if (section === 'topic' && /^[-•*]\s*/.test(tr)) {
          const tp = parseTopicPath(tr.replace(/^[-•*]\s*/, ''));
          if (tp) draft.topics.push(tp);
        } else if (section === 'options' && curOptIdx >= 0 && /^[-•*]\s*/.test(tr)) {
          const rat = tr.replace(/^[-•*]\s*/, '').trim();
          const prev = draft.options[curOptIdx].rationale;
          draft.options[curOptIdx].rationale = prev ? `${prev} ${rat}` : rat;
        } else if (section === 'solution') {
          solSteps.push(tr.replace(/^[-•*]\s*/, '').trim());
        } else if (section === 'finalAnswer') {
          draft.finalAnswer = draft.finalAnswer ? `${draft.finalAnswer} ${tr}` : tr;
          draft.writtenAnswer = draft.finalAnswer;
        } else if (section === 'stem') {
          draft.stem = draft.stem ? `${draft.stem}\n${tr}` : tr;
        } else if (section === 'explanation') {
          const clean = tr.replace(/^[-•*]\s*/, '').trim();
          if (/^মূল\s*সূত্র\s*:/.test(clean)) draft.explanation.mainFormula = clean.replace(/^মূল\s*সূত্র\s*:\s*/, '').trim();
          else if (/^সতর্কতা\s*:/.test(clean)) draft.explanation.warning = clean.replace(/^সতর্কতা\s*:\s*/, '').trim();
          expLines.push(clean);
        } else if (section === 'alt') {
          draft.alternatives.push(tr.replace(/^[-•*]\s*/, '').trim());
        } else if (section === 'twist') {
          draft.twists.push(tr.replace(/^[-•*]\s*/, '').trim());
        } else if (section === 'note') {
          draft.note = draft.note ? `${draft.note} ${tr}` : tr;
        } else if (section === 'header' && !draft.stem && !/^[০-৯0-9]+\.\s*/.test(tr)) {
          draft.stem = tr;
          section = 'stem';
        }
      }

      if (solSteps.length) {
        draft.solutionSteps = solSteps;
        draft.writtenSteps = solSteps.join('\n');
      }
      if (expLines.length) draft.explanation.fullText = expLines.join('\n');
      if (draft.stem || draft.questionMedia.svg || draft.explanationMedia.svg) {
        results.push(normalizeQuestion(draft, defaults));
      }
    }
    return results;
  }

  /* ---- 7. Unified KaTeX Inline vs Block Math + Safe Lightweight Markdown Renderer ---- */
  function renderKatexExpr(expr, displayMode) {
    let clean = String(expr || '').trim();
    if (!clean) return '';
    // Fix literal < and > inside math mode so HTML sanitizers NEVER strip |a-b|<k into |a-b|k!
    clean = clean.replace(/(?<!\\)<(?!=)/g, '\\lt ').replace(/(?<!\\)>(?!=)/g, '\\gt ');
    // Wrap multiline \\ expressions outside aligned/gathered/cases/matrix/array
    if (displayMode && /\\\\/.test(clean) && !/\\begin\{(?:aligned|gathered|cases|matrix|pmatrix|bmatrix|vmatrix|array)\}/.test(clean)) {
      clean = `\\begin{gathered}${clean}\\end{gathered}`;
    }
    if (root.katex && typeof root.katex.renderToString === 'function') {
      try {
        return root.katex.renderToString(clean, {
          displayMode: Boolean(displayMode),
          output: 'html',
          throwOnError: false,
          strict: false,
          trust: false
        });
      } catch (e) {
        return `<span class="pqb-math-fallback">${escapeHtml(clean)}</span>`;
      }
    }
    return `<span class="pqb-math-fallback">${escapeHtml(clean)}</span>`;
  }

  function formatInlineMarkdown(escapedText) {
    // Only safe lightweight markdown AFTER HTML escaping!
    let s = escapedText;
    s = s.replace(/`([^`\n]+)`/g, '<code class="pqb-inline-code">$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    return s;
  }

  function unicodeChemToLatex(str) {
    const subMap = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-' };
    const supMap = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-' };
    let out = String(str || '');
    out = out.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋]+/g, (m) => '_{' + m.split('').map((c) => subMap[c] || c).join('') + '}');
    out = out.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (m) => '^{' + m.split('').map((c) => supMap[c] || c).join('') + '}');
    out = out.replace(/°C/g, '^{\\circ}\\text{C}').replace(/°F/g, '^{\\circ}\\text{F}').replace(/°/g, '^{\\circ}');
    out = out.replace(/×/g, '\\times ').replace(/÷/g, '\\div ').replace(/≈/g, '\\approx ').replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ').replace(/≠/g, '\\ne ').replace(/±/g, '\\pm ').replace(/⇒/g, '\\Rightarrow ').replace(/→/g, '\\to ');
    return out;
  }

  function autoWrapInlineLatex(plainLine, stash) {
    let s = plainLine;
    // 1) Temperature values like 25°C, 0°C, 30°
    s = s.replace(/\b(\d+(?:\.\d+)?)\s*°\s*([CFK])?\b/g, (_, n, u) =>
      stash(`<span class="pqb-math-inline">${renderKatexExpr(u ? `${n}^{\\circ}\\text{${u}}` : `${n}^{\\circ}`, false)}</span>`)
    );
    // 2) Numbers with common scientific units (1.108 V, 500 mL, 10 m/s², 12 Ω, 15 s, etc.)
    s = s.replace(/\b(\d+(?:\.\d+)?)\s*(m\/s²|m\/s2|m\/s|cm\/s|km\/h|mL|L|kg|gm|g|mg|cm|mm|km|m|mol|atm|Pa|kPa|MPa|Hz|kHz|MHz|eV|MeV|GeV|kJ|J|kW|W|mA|A|mV|V|Ω|N|K|s|C|F|H|T|M)\b(?![\u0980-\u09FFa-zA-Z0-9])/g, (_, num, unit) => {
      const uTex = (unit === 'm/s²' || unit === 'm/s2') ? '\\text{ m/s}^2' : `\\text{ ${unit}}`;
      return stash(`<span class="pqb-math-inline">${renderKatexExpr(`${num}${uTex}`, false)}</span>`);
    });
    // 3) Tokens carrying Unicode subscripts/superscripts (H₂SO₄, Ar⁺, Al³⁺, 3s², e⁻, 10⁻⁵)
    s = s.replace(/[A-Za-z0-9]+(?:[₀₁₂₃₄₅₆₇₈₉₊₋⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+[A-Za-z0-9]*)+/g, (tok) => {
      // Avoid wrapping pure digits+bangla; keep chemical symbols upright via \text where helpful
      const isChem = /^[A-Z][a-z]?(?:[₀₁₂₃₄₅₆₇₈₉]+|[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻])/.test(tok);
      const tex = isChem ? unicodeChemToLatex(tok).replace(/([A-Z][a-z]?)/g, '\\text{$1}') : unicodeChemToLatex(tok);
      return stash(`<span class="pqb-math-inline">${renderKatexExpr(tex, false)}</span>`);
    });
    // 4) Bare Unicode math comparison/operator symbols missing from some Bengali fonts (fixes ≠ tofu box!)
    const symMap = { '≠': '\\neq', '≤': '\\le', '≥': '\\ge', '≈': '\\approx', '∈': '\\in', '∉': '\\notin', '⇒': '\\Rightarrow', '→': '\\to', '±': '\\pm', '∞': '\\infty' };
    s = s.replace(/[≠≤≥≈∈∉⇒→±∞]/g, (ch) => stash(`<span class="pqb-math-inline">${renderKatexExpr(symMap[ch], false)}</span>`));
    return s;
  }

  function renderRichMathInline(rawText) {
    const src = String(rawText == null ? '' : rawText).replace(/\r\n/g, '\n').replace(/\n+/g, ' ').trim();
    if (!src) return '';
    const tokens = [];
    let work = src;
    const stash = (html) => {
      const idx = tokens.length;
      tokens.push(html);
      return `\u0000M${idx}\u0000`;
    };
    work = work.replace(/\$\$([^$]+)\$\$/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/\$([^$]+)\$/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/\\\(([^)]+)\\\)/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/`([^`]+)`/g, (_, code) => stash(`<code class="pqb-inline-code">${escapeHtml(code)}</code>`));
    work = autoWrapInlineLatex(work, stash);
    let safe = formatInlineMarkdown(escapeHtml(work));
    safe = safe.replace(/\u0000M(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || '');
    return safe;
  }

  /* ---- 7B. Native Markdown Pipe Table Parser (KaTeX-safe!) ---- */
  const MD_PIPE_ROW_RE = /^\s*\|.+\|\s*$/;
  const MD_PIPE_SEP_RE = /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/;

  function splitMarkdownTableRow(line) {
    const trimmed = String(line || '').trim().replace(/^\|/, '').replace(/\|$/, '');
    const cells = [];
    let cur = '';
    let inMath = false;
    let inDoubleMath = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      const next = trimmed[i + 1];
      if (ch === '\\' && next === '|') {
        cur += '|';
        i++;
        continue;
      }
      if (ch === '$' && next === '$') {
        inDoubleMath = !inDoubleMath;
        cur += '$$';
        i++;
        continue;
      }
      if (ch === '$' && !inDoubleMath) {
        inMath = !inMath;
        cur += ch;
        continue;
      }
      if (ch === '|' && !inMath && !inDoubleMath) {
        cells.push(cur.trim());
        cur = '';
        continue;
      }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  function parseMarkdownTableAligns(sepLine) {
    return splitMarkdownTableRow(sepLine).map((cell) => {
      const c = cell.trim();
      if (c.startsWith(':') && c.endsWith(':')) return 'center';
      if (c.endsWith(':')) return 'right';
      return 'left';
    });
  }

  function renderRichMathTextLine(ln) {
    const soloM = ln.match(/^\s*\$\$([^$]+)\$\$\s*$/);
    if (soloM) {
      return `<div class="pqb-math-block">${renderKatexExpr(soloM[1], true)}</div>`;
    }
    const tokens = [];
    let work = ln;
    const stash = (html) => {
      const idx = tokens.length;
      tokens.push(html);
      return `\u0000M${idx}\u0000`;
    };
    work = work.replace(/\$\$([^$\n]+)\$\$/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/\$([^$\n]+)\$/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/\\\(([^)\n]+)\\\)/g, (_, expr) => stash(`<span class="pqb-math-inline">${renderKatexExpr(expr, false)}</span>`));
    work = work.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code class="pqb-inline-code">${escapeHtml(code)}</code>`));
    work = autoWrapInlineLatex(work, stash);
    let safe = formatInlineMarkdown(escapeHtml(work));
    safe = safe.replace(/\u0000M(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || '');
    return safe;
  }

  function renderMarkdownTableHtml(headerLine, sepLine, bodyLines) {
    const headers = splitMarkdownTableRow(headerLine);
    const aligns = parseMarkdownTableAligns(sepLine);
    const colCount = headers.length;
    const thHtml = headers.map((h, ci) => {
      const al = aligns[ci] || 'left';
      return `<th style="text-align:${al};">${renderRichMathInline(h)}</th>`;
    }).join('');
    const tbHtml = bodyLines.map((rowLine) => {
      const cells = splitMarkdownTableRow(rowLine);
      const tds = [];
      for (let ci = 0; ci < colCount; ci++) {
        const al = aligns[ci] || 'left';
        const val = ci < cells.length ? cells[ci] : '';
        tds.push(`<td style="text-align:${al};">${val ? renderRichMathInline(val) : '<span class="pqb-md-empty"></span>'}</td>`);
      }
      return `<tr>${tds.join('')}</tr>`;
    }).join('');
    return `<div class="pqb-table-wrap" role="region" aria-label="প্রশ্নের ছক"><table class="pqb-md-table"><thead><tr>${thHtml}</tr></thead><tbody>${tbHtml}</tbody></table></div>`;
  }

  function hasMarkdownPipeTable(rawText) {
    const s = String(rawText == null ? '' : rawText).replace(/\r\n/g, '\n');
    if (!s || s.indexOf('|') === -1) return false;
    const lines = s.split('\n');
    for (let i = 0; i < lines.length - 1; i++) {
      if (MD_PIPE_ROW_RE.test(lines[i]) && MD_PIPE_SEP_RE.test(lines[i + 1])) return true;
    }
    return false;
  }

  function isDuplicateTableSvg(svgStr) {
    const s = String(svgStr || '');
    if (!s || s.indexOf('<svg') === -1) return false;
    const lineHits = (s.match(/<line\b/gi) || []).length;
    const rectHits = (s.match(/<rect\b/gi) || []).length;
    const textHits = (s.match(/<text\b/gi) || []).length;
    // Grid-like SVG table typically has >= 4 lines (or >= 3 rects) plus several text labels and no curve paths
    const curvePaths = (s.match(/<path[^>]*\bd=["'][^"']*[CQSTcqst]/gi) || []).length;
    return (lineHits >= 4 || rectHits >= 4) && textHits >= 3 && curvePaths === 0;
  }

  function renderRichMathText(rawText) {
    const src = String(rawText == null ? '' : rawText).replace(/\r\n/g, '\n');
    if (!src) return '';
    const lines = src.split('\n');
    const outBlocks = [];

    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      // Native Markdown Pipe Table block -> responsive HTML <table> with KaTeX inside cells!
      if (li + 1 < lines.length && MD_PIPE_ROW_RE.test(ln) && MD_PIPE_SEP_RE.test(lines[li + 1])) {
        const headerLine = ln;
        const sepLine = lines[li + 1];
        const bodyLines = [];
        li += 2;
        while (li < lines.length && MD_PIPE_ROW_RE.test(lines[li])) {
          bodyLines.push(lines[li]);
          li++;
        }
        li--;
        outBlocks.push(renderMarkdownTableHtml(headerLine, sepLine, bodyLines));
        continue;
      }
      outBlocks.push(renderRichMathTextLine(ln));
    }

    // Join lines cleanly without extra <br> right around block math divs or table wraps
    let html = '';
    for (let i = 0; i < outBlocks.length; i++) {
      const cur = outBlocks[i];
      const prev = i > 0 ? outBlocks[i - 1] : '';
      const curIsBlock = cur.startsWith('<div class="pqb-math-block">') || cur.startsWith('<div class="pqb-table-wrap"');
      const prevIsBlock = prev.endsWith('</div>');
      if (i > 0 && !curIsBlock && !prevIsBlock) {
        html += '<br>';
      }
      html += cur;
    }
    return html;
  }

  /* ---- 8. Clean Exam Facet Extractor + Legacy Tag Pollution Cleanup ---- */
  function extractCleanExamFacets(list) {
    const instCounts = {};
    const yearSet = new Set();
    (list || []).forEach((raw) => {
      const q = normalizeQuestion(raw);
      const seenInst = new Set();
      q.exams.forEach((ex) => {
        if (ex.institution && !hasLatexNoise(ex.institution) && !seenInst.has(ex.institution)) {
          seenInst.add(ex.institution);
          instCounts[ex.institution] = (instCounts[ex.institution] || 0) + 1;
        }
        if (ex.year) yearSet.add(ex.year);
      });
    });
    return { instCounts, years: Array.from(yearSet).sort().reverse() };
  }

  /* ---- 8B. Dry-Run Corrupted Record Diagnostics & Safe Non-Destructive Repair ---- */
  function detectAnsRationaleMismatch(raw) {
    if (!raw || typeof raw !== 'object') return { mismatch: false, expectedIdx: -1 };
    const opts = Array.isArray(raw.options) ? raw.options : [];
    const exps = Array.isArray(raw.optionExplanations) ? raw.optionExplanations : [];
    const ci = typeof raw.correctIndex === 'number' ? raw.correctIndex : (typeof raw.answerIndex === 'number' ? raw.answerIndex : -1);
    const ratCorrect = [];
    for (let i = 0; i < opts.length; i++) {
      const r = typeof opts[i] === 'object' && opts[i] ? String(opts[i].rationale || opts[i].reason || '') : String(exps[i] || '');
      if (/^\s*(?:✓\s*)?(?:সঠিক(?:\s*উত্তর)?|correct|right)\s*[:：!—–\-]/i.test(r)) ratCorrect.push(i);
    }
    if (ratCorrect.length === 1 && ci >= 0 && ratCorrect[0] !== ci) {
      return { mismatch: true, expectedIdx: ratCorrect[0] };
    }
    return { mismatch: false, expectedIdx: ratCorrect.length === 1 ? ratCorrect[0] : -1 };
  }

  function diagnoseCorruptedQuestions(list) {
    const stats = { total: 0, bleedCount: 0, rawHeaderCount: 0, spoilerMediaCount: 0, brokenUrlCount: 0, objLeakCount: 0, badRefCount: 0, ansMismatchCount: 0, needsReviewCount: 0, sampleIds: [] };
    (list || []).forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      stats.total++;
      const stemStr = String(raw.stem || raw.question || '');
      const bleed = detectStemBleed(stemStr);
      const isBleed = bleed.some((b) => b !== 'raw_header_bleed');
      const isRawHdr = bleed.includes('raw_header_bleed');
      const hasLegacySpoiler = Boolean(
        !raw.isQuestionDiagram && (
          (raw.image && (/^data:image\/svg\+xml/i.test(String(raw.image)) || /<svg\b/i.test(String(raw.image)))) ||
          (raw.media && raw.media.svg)
        )
      );
      const rawImg = String(raw.image || (raw.questionMedia && raw.questionMedia.imageUrl) || '').trim();
      const hasBrokenUrl = Boolean(rawImg && !isValidImageUrl(rawImg) && !/^data:image\/svg\+xml/i.test(rawImg));
      const hasObjLeak = JSON.stringify(raw).indexOf('[object Object]') !== -1;
      const hasBadRef = Boolean(raw.reference && (hasLatexNoise(raw.reference) || String(raw.reference).includes('=')));
      const ansMis = detectAnsRationaleMismatch(raw);
      const isReview = raw.status === 'needsReview';
      if (isBleed) stats.bleedCount++;
      if (isRawHdr) stats.rawHeaderCount++;
      if (hasLegacySpoiler) stats.spoilerMediaCount++;
      if (hasBrokenUrl) stats.brokenUrlCount++;
      if (hasObjLeak) stats.objLeakCount++;
      if (hasBadRef) stats.badRefCount++;
      if (ansMis.mismatch) stats.ansMismatchCount++;
      if (isReview) stats.needsReviewCount++;
      if ((isBleed || isRawHdr || hasLegacySpoiler || hasBrokenUrl || hasObjLeak || ansMis.mismatch) && stats.sampleIds.length < 10) {
        stats.sampleIds.push({ id: raw.id || '', number: raw.number || null, issues: [...bleed, ...(hasLegacySpoiler ? ['spoiler_svg'] : []), ...(hasBrokenUrl ? ['broken_url'] : []), ...(hasObjLeak ? ['obj_leak'] : []), ...(ansMis.mismatch ? ['ans_mismatch'] : [])] });
      }
    });
    return stats;
  }

  function repairLegacyQuestion(raw) {
    if (!raw || typeof raw !== 'object') return normalizeQuestion({});
    const copy = Object.assign({}, raw);
    const cleaned = stripLeakedStemArtifacts(copy.stem || copy.question || '');
    if (cleaned.stem) {
      copy.stem = cleaned.stem;
      copy.question = cleaned.stem;
    }
    if (cleaned.leakedHeader) {
      const brackets = cleaned.leakedHeader.match(/\[([^\]]+)\]/g) || [];
      const extraExams = [];
      brackets.forEach((br) => {
        br.slice(1, -1).split('|').forEach((pt) => {
          const p = pt.trim();
          const exM = p.match(/^(?:পরীক্ষা|রেফারেন্স|Exam|Ref)\s*:\s*(.+)$/i);
          if (exM) extraExams.push(...parseExamList(exM[1]));
          else if (extractInstitution(p) || extractYear(p)) extraExams.push(...parseExamList(p));
        });
      });
      if (extraExams.length && (!Array.isArray(copy.exams) || !copy.exams.length)) copy.exams = extraExams;
    }
    // Heal wrong/corrupted `correctIndex` when option rationale uniquely marks `সঠিক:`!
    const ansMis = detectAnsRationaleMismatch(copy);
    if (ansMis.mismatch && ansMis.expectedIdx >= 0) {
      copy.correctIndex = ansMis.expectedIdx;
      copy.answerIndex = ansMis.expectedIdx;
      if (copy.status === 'needsReview') delete copy.status;
    }
    // Never keep legacy SVG in pre-answer `image` unless explicitly marked as question diagram
    return normalizeQuestion(copy);
  }

  function cleanupLegacyPollutedQuestions(list) {
    let cleanedCount = 0;
    const result = (list || []).map((raw) => {
      const bleed = detectStemBleed(raw && (raw.stem || raw.question || ''));
      const badRef = raw && raw.reference && (hasLatexNoise(raw.reference) || String(raw.reference).includes('='));
      const badOpt = Array.isArray(raw?.options) && raw.options.some((o) => String(o) === '[object Object]' || (o && typeof o === 'object'));
      const hasLegacySpoiler = Boolean(raw && !raw.isQuestionDiagram && ((raw.image && /^data:image\/svg\+xml/i.test(String(raw.image))) || (raw.media && raw.media.svg)));
      const q = repairLegacyQuestion(raw);
      if (bleed.length || badRef || badOpt || hasLegacySpoiler || (typeof raw?.explanation === 'object' && raw.explanation !== null)) {
        cleanedCount++;
      }
      return q;
    });
    return { questions: result, cleanedCount };
  }

  /* ---- 9. Canonical Sample Text & AI Tagging Prompt (In-App Guide!) ---- */
  const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="14" fill="#111827" stroke="#0891b2"/><line x1="36" y1="96" x2="332" y2="96" stroke="#64748B" stroke-width="2"/><line x1="36" y1="96" x2="36" y2="18" stroke="#64748B" stroke-width="2"/><polyline fill="none" stroke="#34D399" stroke-width="3.5" points="36,92 100,82 170,64 240,42 320,22"/><text x="156" y="28" text-anchor="middle" fill="#F8FAFC" font-size="12" font-weight="700">v = 3t² + 2t → a = dv/dt = 6t + 2</text></svg>`;

  const CANONICAL_SAMPLE_TEXT = `১. [পরীক্ষা: বুয়েট প্রিলি ২৪-২৫ | সময়: 40s | ধরন: কনসেপ্টচুয়াল, ইঞ্জিনিয়ারিং (বিকল্প)]
টপিক:
  - পদার্থবিজ্ঞান > ১ম পত্র > গতিবিদ্যা > তাৎক্ষণিক বেগ ও ত্বরণ
  - উচ্চতর গণিত > ১ম পত্র > অন্তরীকরণ > পরিবর্তনের হার
কনসেপ্ট: অন্তরীকরণ, তাৎক্ষণিক ত্বরণ, v-t গ্রাফের ঢাল
সূত্র: তাৎক্ষণিক ত্বরণ (a = dv/dt)

প্রশ্ন: বেগ $v = 3t^2 + 2t$ হলে $t = 2\\text{ s}$ সময়ে ত্বরণ কত?
ক) $10\\text{ m s}^{-2}$
  - ভুল: চিহ্ন ভুল করে $6(2) - 2 = 10$ ধরলে আসে
খ) $12\\text{ m s}^{-2}$
  - ভুল: $2t$-এর অন্তরজ $+2$ বাদ দিলে $6(2) = 12$ হয়
গ) $14\\text{ m s}^{-2}$
  - সঠিক: $a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 6(2) + 2 = 14\\text{ m s}^{-2}$
ঘ) $16\\text{ m s}^{-2}$
  - ভুল: এটি $t = 2\\text{ s}$ সময়ে বেগ $v(2) = 16$, ত্বরণ নয়

উত্তর: গ
ব্যাখ্যা:
  - মূল সূত্র: $a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 14\\text{ m s}^{-2}$
  - সতর্কতা: প্রশ্নে বেগ নাকি ত্বরণ চাওয়া হয়েছে খেয়াল করো; $v(2) = 16$ একটি ফাঁদ।
বিকল্প:
  - ক্ষুদ্র ব্যবধান শর্টকাট: $t = 1.99, 2.01$ নিয়ে $\\frac{\\Delta v}{\\Delta t} \\approx 14\\text{ m s}^{-2}$
  - গ্রাফ পদ্ধতি: $v$-$t$ রেখার $t = 2$ বিন্দুতে স্পর্শকের ঢাল = $14$
ঘোরানো:
  - সমাকলন করে সরণ ($s = \\int v\\,dt$) চাইতে পারে
  - $v = 0$ ধরে বস্তু স্থির হওয়ার সময় চাইতে পারে
চিত্রSVG: ${SAMPLE_SVG}`;

  const CANONICAL_SAMPLE_5OPT_TEXT = `১. [পরীক্ষা: বুয়েট ২৫-২৬; কুয়েট ২৪-২৫ | সময়: 60s | ধরন: কনসেপ্টচুয়াল, ইঞ্জিনিয়ারিং (বিকল্প)]
টপিক:
  - পদার্থবিজ্ঞান > ১ম পত্র > গতিবিদ্যা > তাৎক্ষণিক বেগ ও ত্বরণ
  - উচ্চতর গণিত > ১ম পত্র > অন্তরীকরণ > পরিবর্তনের হার ও স্পর্শকের ঢাল
কনসেপ্ট: অন্তরীকরণ, তাৎক্ষণিক ত্বরণ, v-t গ্রাফের ঢাল
সূত্র: তাৎক্ষণিক ত্বরণ (a = dv/dt)

প্রশ্ন: বেগ $$v = 3t^2 + 2t$$ হলে $$t = 2\\text{ s}$$ সময়ে ত্বরণ কত?
ক) $$10\\text{ m s}^{-2}$$
  - ভুল: চিহ্ন ভুল করে $$6(2) - 2 = 10$$ ধরলে আসে
খ) $$12\\text{ m s}^{-2}$$
  - ভুল: $$2t$$-এর অন্তরজ $$+2$$ বাদ দিলে $$6(2) = 12$$ হয়
গ) $$14\\text{ m s}^{-2}$$
  - সঠিক: $$a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 6(2) + 2 = 14\\text{ m s}^{-2}$$
ঘ) $$16\\text{ m s}^{-2}$$
  - ভুল: এটি $$t = 2\\text{ s}$$ সময়ে বেগ $$v(2) = 16$$, ত্বরণ নয়
ঙ) $$18\\text{ m s}^{-2}$$
  - ভুল: $$t = 2$$-এ ভুল সহগ গুণ করলে আসে

উত্তর: গ
ব্যাখ্যা:
  - মূল সূত্র: $$a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 14\\text{ m s}^{-2}$$
  - সতর্কতা: প্রশ্নে বেগ নাকি ত্বরণ চাওয়া হয়েছে খেয়াল করো।
বিকল্প:
  - ক্ষুদ্র ব্যবধান শর্টকাট: $$t = 1.99, 2.01$$ নিয়ে $$\\frac{\\Delta v}{\\Delta t} \\approx 14\\text{ m s}^{-2}$$
ঘোরানো:
  - সমাকলন করে সরণ ($$s = \\int v\\,dt$$) চাইতে পারে
চিত্রSVG: ${SAMPLE_SVG}`;

  const CANONICAL_SAMPLE_WRITTEN_TEXT = `১. [পরীক্ষা: বুয়েট লিখিত ২৪-২৫ | সময়: 180s | ধরন: লিখিত | মার্কস: 10]
টপিক:
  - পদার্থবিজ্ঞান > ১ম পত্র > গতিবিদ্যা > তাৎক্ষণিক বেগ ও ত্বরণ
কনসেপ্ট: অন্তরীকরণ, সমাকলন, সরণ ও ত্বরণ
সূত্র: a = dv/dt, s = ∫v dt

প্রশ্ন: একটি বস্তুর বেগ $$v(t) = 3t^2 + 2t\\text{ m/s}$$ হলে $$t = 2\\text{ s}$$ সময়ে ত্বরণ এবং $$t = 0$$ থেকে $$t = 2\\text{ s}$$ পর্যন্ত অতিক্রান্ত সরণ নির্ণয় করো।
ধাপে ধাপে সমাধান:
  - ধাপ ১: ত্বরণ $$a(t) = \\frac{dv}{dt} = 6t + 2$$
  - ধাপ ২: $$t = 2\\text{ s}$$ বসালে $$a(2) = 6(2) + 2 = 14\\text{ m/s}^2$$
  - ধাপ ৩: সরণ $$s = \\int_0^2 (3t^2 + 2t)\\,dt = [t^3 + t^2]_0^2 = 8 + 4 = 12\\text{ m}$$
চূড়ান্ত উত্তর: ত্বরণ $$14\\text{ m/s}^2$$ ও সরণ $$12\\text{ m}$$
ব্যাখ্যা:
  - মূল সূত্র: $$a = \\frac{dv}{dt}$$ এবং $$s = \\int v\\,dt$$
  - সতর্কতা: এককসহ উভয় উত্তর স্পষ্টভাবে লিখতে হবে।`;

  const FORMAT_RULES_BN = [
    '১) প্রতিটি প্রশ্ন শুরু হবে নতুন লাইনে: `১. [পরীক্ষা: BUET ২৪-২৫ | সময়: 30s | ধরন: কনসেপ্টচুয়াল]` (লিখিত হলে `| ধরন: লিখিত | মার্কস: 10`)।',
    '২) `সূত্র:` লাইনটি কখনো `পরীক্ষা:` বা ট্যাগ হিসেবে ব্যবহার করবেন না — এটি আলাদা সার্চযোগ্য মেটাডেটা।',
    '৩) **প্রশ্ন, অপশন (ক–ঘ / ঐচ্ছিক ঙ), উত্তর, ও ব্যাখ্যায়** সব ইংরেজি প্রতীক, সংখ্যা+একক, রাসায়নিক সংকেত, আয়ন ও সমীকরণে `$...$` দিন (আলাদা লাইনে `$$...$$`)।',
    '৪) `টপিক:`-এ `বিষয় > পত্র > অধ্যায় > সাব-টপিক` (একাধিক হলে আলাদা `- ` বুলেট) লিখুন।',
    '৫) ডিফল্ট **৪ অপশন** (`ক)–ঘ)`); কেবল যে প্রশ্নে সত্যিই ৫ম অপশন আছে তাতেই `ঙ)` দিন — জোর করে সবার জন্য ৫ অপশন করবেন না।',
    '৬) `উত্তর: গ` — বাংলা বর্ণ (`ক–ঘ` বা ৫-অপশনে `ঙ`) অথবা ইংরেজি (`A–E`) দিন। লিখিত প্রশ্নে `ধাপে ধাপে সমাধান:` ও `চূড়ান্ত উত্তর:` দিন।',
    '৭) `চিত্রSVG:` সবসময় **উত্তরের পরে** ব্যাখ্যায় দেখাবে (স্পয়লার-মুক্ত)। উত্তরের আগে প্রশ্নচিত্র দিতে চাইলে `প্রশ্নচিত্রSVG:` লিখুন।',
    '৮) **অপশনে ছবি/SVG:** অপশনের নিচে `ক_চিত্র: https://...` (বা `ঙ_চিত্র:` / `E_img:`) অথবা `অপশনচিত্রSVG: <svg ...>...</svg>` দিন।'
  ];

  function buildAiPrompt(taxonomyList, formulasList) {
    const taxLines = (taxonomyList || []).slice(0, 60).map((t) => {
      const s = t.subject === 'physics' ? 'পদার্থবিজ্ঞান' : (t.subject === 'chemistry' ? 'রসায়ন' : (t.subject === 'math' ? 'উচ্চতর গণিত' : t.subject));
      const p = t.paper === '2' ? '২য় পত্র' : '১ম পত্র';
      return `- ${s} > ${p} > ${t.chapter}`;
    }).join('\n');
    const frmLines = (formulasList || []).slice(0, 40).map((f) => `- ${f.title || ''}`).filter((x) => x.length > 2).join('\n');
    return `তুমি বাংলাদেশের HSC ও ভর্তি পরীক্ষার প্রশ্ন বিশ্লেষক। নিচের প্রশ্নগুলো ঠিক এই ক্যানোনিকাল ফরম্যাটে সাজিয়ে দাও।

কঠোর নিয়ম (অবশ্যই মানবে):
- প্রতিটি প্রশ্ন শুরু হবে \`১. [পরীক্ষা: বুয়েট প্রিলি ২৪-২৫ | সময়: 30s | ধরন: কনসেপ্টচুয়াল]\` আকারে। লিখিত প্রশ্ন হলে \`| ধরন: লিখিত | মার্কস: 10\` লেখো।
- **ডিফল্ট ৪ অপশন (\`ক)–ঘ)\`)** ব্যবহার করবে। কেবল কোনো নির্দিষ্ট প্রশ্নে সত্যিই ৫টি অপশন থাকলে \`ঙ)\` যোগ করবে — কখনো জোর করে ৪-অপশন প্রশ্নে ৫ম অপশন বানাবে না।
- **প্রশ্ন, অপশন, উত্তর, অপশন কারণ, ব্যাখ্যা, বিকল্প ও ঘোরানো প্রশ্ন — সব জায়গাতে** ইংরেজি প্রতীক, সংখ্যা+একক, রাসায়নিক সংকেত, আয়ন ও সমীকরণে \`$...$\` ব্যবহার করবে (আলাদা লাইনের বড় সমীকরণে \`$$...$$\`)।
- \`সূত্র:\` লাইনে কেবল পরিষ্কার সমীকরণ/নাম লিখবে — পরীক্ষা বা ট্যাগের সাথে মেশাবে না।
- \`কনসেপ্ট:\` লাইনে পূর্ণ বাংলা/ইংরেজি টার্ম (কমা দিয়ে) লিখবে, LaTeX ব্যাকস্ল্যাশ ছাড়া।
- প্রতিটি অপশনের নিচে \`- সঠিক:\` বা \`- ভুল:\` কারণ লিখবে। লিখিত হলে \`ধাপে ধাপে সমাধান:\` ও \`চূড়ান্ত উত্তর:\` লিখবে।
- \`চিত্রSVG:\` এ নিরাপদ এক-লাইন \`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120">...</svg>\` দেবে (উত্তরের পরে দেখাবে)। উত্তরের আগে চিত্র লাগলে \`প্রশ্নচিত্রSVG:\` লিখবে।
- অপশনে ছবি/SVG থাকলে অপশন লাইনের নিচে \`ক_চিত্র: https://...\` বা \`অপশনচিত্রSVG: <svg...>...</svg>\` লিখবে।
- কোনো markdown code fence (\`\`\`) দেবে না, সরাসরি প্রশ্নগুলো শুরু করবে।

${taxLines ? `উপলব্ধ ক্যানোনিকাল টপিক তালিকা:\n${taxLines}\n\n` : ''}${frmLines ? `সূত্র ভান্ডারের কিছু সূত্র শিরোনাম (সম্ভব হলে হুবহু মিলিয়ে লেখো):\n${frmLines}\n\n` : ''}নমুনা ১ — MCQ (৪ অপশন • ডিফল্ট):
${CANONICAL_SAMPLE_TEXT}

নমুনা ২ — লিখিত প্রশ্ন:
${CANONICAL_SAMPLE_WRITTEN_TEXT}

এখন আমার প্রশ্নগুলো নিচে পেস্ট করছি:
`;
  }

  const API = {
    isNormalized: q => canonicalRecords.has(q),
    toEnDigits,
    toBnDigits,
    escapeHtml,
    safeJsonParse,
    isValidImageUrl,
    sanitizeSvg,
    svgToDataUrl,
    decodeSvgDataUrl,
    renderQuestionMediaHtml,
    detectStemBleed,
    detectAnsRationaleMismatch,
    parseAnswerToken,
    stripLeakedStemArtifacts,
    diagnoseCorruptedQuestions,
    repairLegacyQuestion,
    computeStemHash,
    extractInstitution,
    extractYear,
    parseExamList,
    parseTopicPath,
    normalizeQuestion,
    toLegacyQuizItem,
    parseQuestionsOffline,
    renderRichMathText,
    renderRichMathInline,
    hasMarkdownPipeTable,
    isDuplicateTableSvg,
    extractCleanExamFacets,
    cleanupLegacyPollutedQuestions,
    formatCompactExamLabel,
    OPT_KEYS,
    OPT_LABELS,
    SAMPLE_SVG,
    CANONICAL_SAMPLE_TEXT,
    CANONICAL_SAMPLE_5OPT_TEXT,
    CANONICAL_SAMPLE_WRITTEN_TEXT,
    FORMAT_RULES_BN,
    buildAiPrompt
  };

  root.PallaQBEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
