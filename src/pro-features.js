/* ============================================================================
   Palla Pro Features Module (v83)
   1. 1-Click Exam Preset Switcher inside #view-home (BUET প্রিলি, দ্রুত রিভিশন,
      লিখিত অনুশীলন, মেডিকেল/ঢাবি) — syncs timer, +mark, -mark seamlessly.
   2. Weak-Topic Review Queue Widget inside #view-dashboard — surfaces real
      error/weakest chapters from stored history with 1-click QBank jump.
   ============================================================================ */
(function () {
  'use strict';

  const EXAM_PRESETS = [
    { id: 'buet_preli', label: 'BUET প্রিলি', sub: '45s • +1 / -0.25', time: 45, pos: 1, neg: 0.25 },
    { id: 'fast_rev', label: 'দ্রুত রিভিশন', sub: '25s • +1 / -0.25', time: 25, pos: 1, neg: 0.25 },
    { id: 'written', label: 'লিখিত অনুশীলন', sub: '180s • +10 / 0', time: 180, pos: 10, neg: 0 },
    { id: 'med_du', label: 'মেডিকেল / ঢাবি', sub: '30s • +1 / -0.25', time: 30, pos: 1, neg: 0.25 }
  ];

  function toBn(n) {
    const map = '০১২৩৪৫৬৭৮৯';
    return String(n).replace(/\d/g, (d) => map[d]);
  }

  function setInputVal(el, val) {
    if (!el) return;
    el.value = String(val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function applyExamPreset(preset) {
    const timeEl = document.getElementById('setting-time');
    const posEl = document.getElementById('setting-posmark');
    const negEl = document.getElementById('setting-negmark');

    if (timeEl) {
      if (timeEl.tagName === 'SELECT') {
        let opt = Array.from(timeEl.options).find((o) => Number(o.value) === preset.time);
        if (!opt) {
          opt = document.createElement('option');
          opt.value = String(preset.time);
          opt.textContent = `${toBn(preset.time)} সেকেন্ড`;
          timeEl.appendChild(opt);
        }
        setInputVal(timeEl, opt.value);
      } else {
        setInputVal(timeEl, preset.time);
      }
    }
    setInputVal(posEl, preset.pos);
    setInputVal(negEl, preset.neg);

    document.querySelectorAll('[data-palla-preset]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-palla-preset') === preset.id);
    });
    if (typeof window.showToast === 'function') {
      window.showToast(`প্রিসেট সেট হয়েছে: ${preset.label} (${preset.sub})`, 'success');
    }
  }

  function injectExamPresets() {
    if (document.getElementById('palla-exam-preset-strip')) return;
    const home = document.getElementById('view-home');
    const banner = document.getElementById('banner-profile-card');
    if (!home || !banner) return;

    const strip = document.createElement('div');
    strip.id = 'palla-exam-preset-strip';
    strip.className = 'mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#252A3B] bg-[#151823]/90 px-3.5 py-2.5';
    strip.innerHTML =
      '<span class="text-[11px] font-extrabold text-slate-400 mr-1 shrink-0">এক্সাম প্রিসেট:</span>' +
      EXAM_PRESETS.map((p) =>
        `<button type="button" data-palla-preset="${p.id}" class="palla-ep-btn" title="${p.sub}">` +
          `<span>${p.label}</span>` +
          `<small>${p.sub}</small>` +
        `</button>`
      ).join('');

    banner.insertAdjacentElement('afterend', strip);
    strip.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-palla-preset]');
      if (!btn) return;
      const p = EXAM_PRESETS.find((x) => x.id === btn.getAttribute('data-palla-preset'));
      if (p) applyExamPreset(p);
    });
  }

  function collectWeakStats() {
    const out = { wrongCount: 0, topics: [] };
    try {
      const raw = localStorage.getItem('palla_qb_practice_v1');
      if (raw) {
        const st = (window.PallaQBEngine && window.PallaQBEngine.safeJsonParse) ? window.PallaQBEngine.safeJsonParse(raw) : JSON.parse(raw);
        if (st && typeof st === 'object') {
          const wrongMap = st.wrong || st.mistakes || {};
          if (wrongMap && typeof wrongMap === 'object') {
            out.wrongCount += Object.keys(wrongMap).length;
          }
          const marks = st.marks || st.answers || {};
          const byTopic = {};
          const qList = Array.isArray(window.__pallaQBankList) ? window.__pallaQBankList : [];
          if (marks && typeof marks === 'object' && qList.length) {
            const byId = Object.create(null);
            qList.forEach((q) => { if (q && q.id) byId[q.id] = q; });
            Object.entries(marks).forEach(([id, rec]) => {
              if (!rec || rec.ok !== false) return;
              const q = byId[id];
              const ch = (q && (q.chapter || q.topic)) || 'অন্যান্য';
              byTopic[ch] = (byTopic[ch] || 0) + 1;
            });
          }
          out.topics = Object.entries(byTopic).sort((a, b) => b[1] - a[1]).slice(0, 4);
        }
      }
    } catch (_) {}
    return out;
  }

  function injectWeakTopicWidget() {
    const dash = document.getElementById('view-dashboard');
    if (!dash || document.getElementById('palla-weak-queue-card')) return;
    const stats = collectWeakStats();

    const card = document.createElement('div');
    card.id = 'palla-weak-queue-card';
    card.className = 'rounded-2xl border border-[#252A3B] bg-[#151823]/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3';

    const chipHtml = stats.topics.length
      ? stats.topics.map(([t, c]) => `<span class="palla-wq-chip">${String(t).replace(/[<>]/g, '')} <b>(${toBn(c)})</b></span>`).join('')
      : '<span class="text-xs text-slate-400">অনুশীলন শুরু করলে ভুল উত্তর ও দুর্বল অধ্যায় এখানে অটো-র‍্যাংক হবে।</span>';

    card.innerHTML =
      '<div class="min-w-0 space-y-1.5">' +
        '<div class="flex items-center gap-2 flex-wrap">' +
          '<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-400 text-xs font-extrabold">!</span>' +
          '<h3 class="text-sm font-extrabold text-white">দুর্বল টপিক রিভিশন কিউ</h3>' +
          (stats.wrongCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 text-[10.5px] font-bold">${toBn(stats.wrongCount)}টি ভুল</span>` : '') +
        '</div>' +
        `<div class="flex flex-wrap gap-1.5">${chipHtml}</div>` +
      '</div>' +
      '<button type="button" id="palla-weak-queue-go-btn" class="palla-wq-btn shrink-0">ভুল প্রশ্ন রিভিশন →</button>';

    // Place cleanly right below dashboard hero banner so it stays above-the-fold and never lands behind bottom nav/install bars on any phone height
    const heroEl = dash.querySelector('.db-hero, .dash-hero-card') || dash.firstElementChild;
    if (heroEl && heroEl.parentElement === dash) {
      heroEl.insertAdjacentElement('afterend', card);
    } else {
      dash.prepend(card);
    }

    card.querySelector('#palla-weak-queue-go-btn')?.addEventListener('click', () => {
      document.querySelector('[data-nav="qbank"]')?.click();
      setTimeout(() => {
        const wrongPill = Array.from(document.querySelectorAll('#palla-qb-top-chrome button, #palla-qb-sticky-bar button')).find((b) => /^\s*ভুল\s*$/.test(b.textContent || ''));
        if (wrongPill) wrongPill.click();
      }, 320);
    });
  }

  function init() {
    injectExamPresets();
    injectWeakTopicWidget();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 250), { once: true });
  } else {
    setTimeout(init, 250);
  }
})();
