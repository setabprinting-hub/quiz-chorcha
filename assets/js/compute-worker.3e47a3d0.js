/* Palla Dedicated Compute Web Worker — Strict Parser, Clean Facets & Fuzzy Search */
'use strict';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
function toEnDigits(s) {
  return String(s == null ? '' : s).replace(/[০-৯]/g, (c) => {
    const i = BN_DIGITS.indexOf(c);
    return i >= 0 ? String(i) : c;
  });
}

let formulaIdx = [];
let qbIndex = { bySubject: new Map(), byPaper: new Map(), byChapter: new Map(), bySubtopic: new Map(), byInst: new Map(), byYear: new Map(), byType: new Map(), byOptionCount: new Map(), byFormula: new Map(), items: new Map() };

function addIdx(map, key, id) {
  const k = String(key || '').trim().toLowerCase();
  if (!k) return;
  if (!map.has(k)) map.set(k, new Set());
  map.get(k).add(id);
}

function buildQbIndex(questions) {
  qbIndex = { bySubject: new Map(), byPaper: new Map(), byChapter: new Map(), bySubtopic: new Map(), byInst: new Map(), byYear: new Map(), byType: new Map(), byOptionCount: new Map(), byFormula: new Map(), items: new Map() };
  (questions || []).forEach((q) => {
    if (!q || !q.id) return;
    qbIndex.items.set(q.id, q);
    const qType = q.type === 'written' ? 'written' : 'mcq';
    addIdx(qbIndex.byType, qType, q.id);
    if (qType === 'mcq' && Array.isArray(q.options)) addIdx(qbIndex.byOptionCount, String(q.options.length), q.id);
    (q.topics || []).forEach((t) => {
      addIdx(qbIndex.bySubject, t.subject, q.id);
      addIdx(qbIndex.byPaper, t.paper, q.id);
      addIdx(qbIndex.byChapter, t.chapter, q.id);
      addIdx(qbIndex.bySubtopic, t.subtopic || t.topic, q.id);
    });
    (q.exams || []).forEach((e) => {
      addIdx(qbIndex.byInst, e.institution || e.university, q.id);
      addIdx(qbIndex.byYear, e.year, q.id);
    });
    (q.formulaIds || []).forEach((fid) => addIdx(qbIndex.byFormula, fid, q.id));
  });
  return { count: qbIndex.items.size };
}

function filterQb(filters) {
  let ids = null;
  const intersectMulti = (map, valOrArr) => {
    const vals = (Array.isArray(valOrArr) ? valOrArr : (valOrArr && valOrArr !== 'all' ? [valOrArr] : []))
      .map((x) => String(x || '').trim().toLowerCase())
      .filter((x) => x && x !== 'all');
    if (!vals.length) return;
    const union = new Set();
    for (let i = 0; i < vals.length; i++) {
      const s = map.get(vals[i]);
      if (s) s.forEach((id) => union.add(id));
    }
    if (ids === null) ids = union;
    else {
      for (const id of Array.from(ids)) {
        if (!union.has(id)) ids.delete(id);
      }
    }
  };
  intersectMulti(qbIndex.bySubject, filters.subjects || filters.subject);
  intersectMulti(qbIndex.byPaper, filters.papers || filters.paper);
  intersectMulti(qbIndex.byChapter, filters.chapters || filters.chapter);
  intersectMulti(qbIndex.bySubtopic, filters.subtopics || filters.topics || filters.topic || filters.subtopic);
  intersectMulti(qbIndex.byInst, filters.institutions || filters.exams || filters.institution || filters.university);
  intersectMulti(qbIndex.byYear, filters.years || filters.year);
  intersectMulti(qbIndex.byType, filters.types || filters.type);
  intersectMulti(qbIndex.byOptionCount, filters.optionCounts || filters.optionCount);
  let list = ids === null ? Array.from(qbIndex.items.values()) : Array.from(ids).map((id) => qbIndex.items.get(id)).filter(Boolean);
  const q = String(filters.search || '').trim().toLowerCase();
  if (q) {
    list = list.filter((it) => {
      const hay = `${it.stem || it.question || ''} ${(it.concepts || []).join(' ')} ${(it.formulas || []).join(' ')} ${(it.topics || []).map((t) => `${t.chapter} ${t.subtopic || t.topic || ''}`).join(' ')} ${it.reference || ''}`.toLowerCase();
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
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
