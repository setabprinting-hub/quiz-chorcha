/* Palla Dedicated Compute Web Worker — Indexing, Filtering, Scoring & Canonical QB Parser */
'use strict';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function toEnDigits(s) {
  return String(s || '').replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)));
}

let formulaIdx = [];
let qbIndex = { bySubject: new Map(), byPaper: new Map(), byChapter: new Map(), byTopic: new Map(), byUniv: new Map(), byYear: new Map(), byFormula: new Map(), items: new Map() };

function addIdx(map, key, id) {
  const k = String(key || '').trim().toLowerCase();
  if (!k) return;
  if (!map.has(k)) map.set(k, new Set());
  map.get(k).add(id);
}

function buildQbIndex(questions) {
  qbIndex = { bySubject: new Map(), byPaper: new Map(), byChapter: new Map(), byTopic: new Map(), byUniv: new Map(), byYear: new Map(), byFormula: new Map(), items: new Map() };
  (questions || []).forEach((q) => {
    if (!q || !q.id) return;
    qbIndex.items.set(q.id, q);
    (q.topics || []).forEach((t) => {
      addIdx(qbIndex.bySubject, t.subject, q.id);
      addIdx(qbIndex.byPaper, t.paper, q.id);
      addIdx(qbIndex.byChapter, t.chapter, q.id);
      addIdx(qbIndex.byTopic, t.topic, q.id);
    });
    (q.exams || []).forEach((e) => {
      addIdx(qbIndex.byUniv, e.university, q.id);
      addIdx(qbIndex.byYear, e.year, q.id);
    });
    (q.formulaIds || []).forEach((fid) => addIdx(qbIndex.byFormula, fid, q.id));
  });
  return { count: qbIndex.items.size };
}

function filterQb(filters) {
  let ids = null;
  const intersect = (map, val) => {
    if (!val || val === 'all') return;
    const set = map.get(String(val).trim().toLowerCase()) || new Set();
    if (ids === null) ids = new Set(set);
    else {
      for (const id of Array.from(ids)) {
        if (!set.has(id)) ids.delete(id);
      }
    }
  };
  intersect(qbIndex.bySubject, filters.subject);
  intersect(qbIndex.byPaper, filters.paper);
  intersect(qbIndex.byChapter, filters.chapter);
  intersect(qbIndex.byTopic, filters.topic);
  intersect(qbIndex.byUniv, filters.university);
  intersect(qbIndex.byYear, filters.year);
  let list = ids === null ? Array.from(qbIndex.items.values()) : Array.from(ids).map((id) => qbIndex.items.get(id)).filter(Boolean);
  const q = String(filters.search || '').trim().toLowerCase();
  if (q) {
    list = list.filter((it) => {
      const hay = `${it.question || ''} ${(it.concepts || []).join(' ')} ${(it.topics || []).map((t) => `${t.chapter} ${t.topic}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }
  return list.map((it) => it.id);
}

function fuzzySearchFormulas(query, limit) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return formulaIdx.slice(0, limit || 40).map((f) => f.id);
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (let i = 0; i < formulaIdx.length; i++) {
    const f = formulaIdx[i];
    const hay = `${f.title || ''} ${f.topic || ''} ${f.tip || ''}`.toLowerCase();
    let score = 0;
    for (let j = 0; j < terms.length; j++) {
      if (hay.includes(terms[j])) score += (f.title || '').toLowerCase().includes(terms[j]) ? 3 : 1;
    }
    if (score > 0) scored.push({ id: f.id, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit || 40).map((x) => x.id);
}

function sanitizeSvgStrict(svg) {
  let s = String(svg || '').trim();
  if (!/^<svg[\s>]/i.test(s)) return '';
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  s = s.replace(/<style[\s\S]*?<\/style>/gi, (b) => /(@import|javascript:|expression\s*\()/i.test(b) ? '' : b);
  s = s.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/(?:href|xlink:href)\s*=\s*["']\s*(?:javascript:|data:text\/html)[^"']*["']/gi, '');
  return s;
}

const OPT_MAP = { 'ক': 0, 'খ': 1, 'গ': 2, 'ঘ': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3, 'A': 0, 'B': 1, 'C': 2, 'D': 3 };

function parseCanonicalExams(str) {
  const out = [];
  String(str || '').split(/[;,]/).forEach((part) => {
    const p = part.trim();
    if (!p) return;
    const m = p.match(/^(.+?)\s+([০-৯0-9]{2,4}(?:[-–][০-৯0-9]{2,4})?)$/);
    if (m) out.push({ university: m[1].trim(), year: toEnDigits(m[2].trim()) });
    else out.push({ university: p, year: '' });
  });
  return out;
}

function parseCanonicalQuestions(rawText, defaults) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  // Support JSON array paste directly
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : (parsed.questions || [parsed]);
      return arr.filter((x) => x && (x.question || x.q)).map((x) => ({
        ...x,
        svgSlide: sanitizeSvgStrict(x.svgSlide || x.svg || '')
      }));
    } catch (e) {}
  }
  const blocks = text.split(/\n(?=[০-৯0-9]+[\.\)]\s*(?:\[|\(|প্রশ্ন\s*:))/);
  const results = [];
  for (const rawBlk of blocks) {
    const blk = rawBlk.trim();
    if (!blk || (!/[কখগঘABCDabcd][\)\.]/.test(blk) && !/উত্তর\s*:/.test(blk))) continue;
    const lines = blk.split('\n');
    const qObj = {
      type: 'mcq',
      question: '',
      options: ['', '', '', ''],
      optionExplanations: ['', '', '', ''],
      correctIndex: 0,
      reference: defaults?.defaultRef || '',
      timeSec: Number(defaults?.defaultTime || 0) || 45,
      topics: Array.isArray(defaults?.defaultTopics) ? defaults.defaultTopics.slice() : [],
      exams: Array.isArray(defaults?.defaultExams) ? defaults.defaultExams.slice() : [],
      tags: [],
      concepts: [],
      formulaIds: [],
      formulaTitle: '',
      explanation: '',
      caution: '',
      alternatives: [],
      twists: [],
      svgSlide: ''
    };
    const headerLine = lines[0] || '';
    const bracketM = headerLine.match(/\[([^\]]+)\]/g) || [];
    for (const bm of bracketM) {
      const inner = bm.slice(1, -1).trim();
      const exM = inner.match(/পরীক্ষা\s*:\s*([^|]+)/);
      if (exM) {
        const parsedEx = parseCanonicalExams(exM[1]);
        if (parsedEx.length) {
          qObj.exams = parsedEx;
          qObj.reference = parsedEx.map((e) => `${e.university}${e.year ? ' ' + e.year : ''}`).join('; ');
        }
      }
      const tM = inner.match(/সময়\s*:\s*([০-৯0-9]+)\s*s?/i) || inner.match(/^([০-৯0-9]+)\s*s$/i);
      if (tM) qObj.timeSec = Math.max(5, Math.min(600, Number(toEnDigits(tM[1])) || 45));
      const dM = inner.match(/ধরন\s*:\s*([^|]+)/);
      if (dM) qObj.tags = dM[1].split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      if (!exM && !tM && !dM && !qObj.reference) qObj.reference = inner;
    }

    let section = '';
    let curOpt = -1;
    let parsedTopics = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const tr = ln.trim();
      if (!tr) continue;
      if (/^টপিক\s*:\s*$/.test(tr)) { section = 'topic'; continue; }
      if (/^টপিক\s*:\s*(.+)/.test(tr)) { section = 'topic'; tr.replace(/^টপিক\s*:\s*/, '').split(/[;]/).forEach((x) => { const p = x.split('>').map((s) => s.trim()).filter(Boolean); if (p.length) parsedTopics.push({ subject: p[0] || '', paper: p[1] || '', chapter: p[2] || '', topic: p[3] || p[p.length - 1] || '' }); }); continue; }
      if (/^কনসেপ্ট\s*:/.test(tr)) { qObj.concepts = tr.replace(/^কনসেপ্ট\s*:\s*/, '').split(/[,;]/).map((s) => s.trim()).filter(Boolean); section = ''; continue; }
      if (/^সূত্র\s*:/.test(tr)) { qObj.formulaTitle = tr.replace(/^সূত্র\s*:\s*/, '').trim(); section = ''; continue; }
      if (/^প্রশ্ন\s*:/.test(tr)) { qObj.question = tr.replace(/^প্রশ্ন\s*:\s*/, '').trim(); section = 'question'; curOpt = -1; continue; }
      if (/^উত্তর\s*:/.test(tr)) {
        const ans = tr.replace(/^উত্তর\s*:\s*/, '').trim()[0];
        if (ans in OPT_MAP) qObj.correctIndex = OPT_MAP[ans];
        section = ''; curOpt = -1; continue;
      }
      if (/^ব্যাখ্যা\s*:/.test(tr)) { const rest = tr.replace(/^ব্যাখ্যা\s*:\s*/, '').trim(); if (rest) qObj.explanation = rest; section = 'exp'; curOpt = -1; continue; }
      if (/^বিকল্প\s*:/.test(tr)) { const rest = tr.replace(/^বিকল্প\s*:\s*/, '').trim(); if (rest) qObj.alternatives.push(rest); section = 'alt'; curOpt = -1; continue; }
      if (/^ঘোরানো\s*:/.test(tr)) { const rest = tr.replace(/^ঘোরানো\s*:\s*/, '').trim(); if (rest) qObj.twists.push(rest); section = 'twist'; curOpt = -1; continue; }
      if (/^চিত্রSVG\s*:/i.test(tr)) {
        const svgRaw = lines.slice(i).join('\n').replace(/^চিত্রSVG\s*:\s*/i, '');
        const mSvg = svgRaw.match(/<svg[\s\S]*?<\/svg>/i);
        if (mSvg) qObj.svgSlide = sanitizeSvgStrict(mSvg[0]);
        break;
      }
      const optM = tr.match(/^([কখগঘABCDabcd])[\)\.]\s*(.+)/);
      if (optM && optM[1] in OPT_MAP) {
        curOpt = OPT_MAP[optM[1]];
        qObj.options[curOpt] = optM[2].trim();
        section = 'opt';
        continue;
      }
      if (section === 'topic' && /^[-•*]\s*/.test(tr)) {
        const parts = tr.replace(/^[-•*]\s*/, '').split('>').map((s) => s.trim()).filter(Boolean);
        if (parts.length) parsedTopics.push({ subject: parts[0] || '', paper: parts[1] || '', chapter: parts[2] || '', topic: parts[3] || parts[parts.length - 1] || '' });
      } else if (section === 'opt' && curOpt >= 0 && /^[-•*]\s*/.test(tr)) {
        qObj.optionExplanations[curOpt] = (qObj.optionExplanations[curOpt] ? qObj.optionExplanations[curOpt] + ' ' : '') + tr.replace(/^[-•*]\s*/, '');
      } else if (section === 'exp') {
        const lineClean = tr.replace(/^[-•*]\s*/, '');
        if (/^সতর্কতা\s*:/.test(lineClean)) qObj.caution = lineClean.replace(/^সতর্কতা\s*:\s*/, '').trim();
        qObj.explanation = qObj.explanation ? `${qObj.explanation}\n${lineClean}` : lineClean;
      } else if (section === 'alt') {
        qObj.alternatives.push(tr.replace(/^[-•*]\s*/, ''));
      } else if (section === 'twist') {
        qObj.twists.push(tr.replace(/^[-•*]\s*/, ''));
      } else if (section === 'question') {
        qObj.question += (qObj.question ? ' ' : '') + tr;
      }
    }
    if (parsedTopics.length) qObj.topics = parsedTopics;
    if (qObj.question && qObj.options.some(Boolean)) results.push(qObj);
  }
  return results;
}

self.onmessage = (ev) => {
  const { id, type, payload } = ev.data || {};
  try {
    let result = null;
    if (type === 'indexFormulas') {
      formulaIdx = Array.isArray(payload) ? payload : [];
      result = { indexed: formulaIdx.length };
    } else if (type === 'indexQBank') {
      result = buildQbIndex(payload);
    } else if (type === 'filterQBank') {
      result = filterQb(payload || {});
    } else if (type === 'fuzzyFormulas') {
      result = fuzzySearchFormulas(payload?.query, payload?.limit);
    } else if (type === 'parseQuestions') {
      result = parseCanonicalQuestions(payload?.rawText, payload?.defaults);
    } else if (type === 'matchFormulaForQuestion') {
      const text = String(payload?.text || '').toLowerCase();
      const scored = [];
      for (const f of formulaIdx) {
        let s = 0;
        if (f.topic && text.includes(String(f.topic).toLowerCase())) s += 3;
        if (f.title) {
          const words = String(f.title).toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
          for (const w of words) if (text.includes(w)) s += 1;
        }
        if (s > 0) scored.push({ id: f.id, score: s });
      }
      scored.sort((a, b) => b.score - a.score);
      result = scored.slice(0, 5);
    }
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};
