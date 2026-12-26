/* Palla Phase 5 — Question Bank Structured Topic/Exam Picker, Sample Card & Offline Status Pill */
(function () {
  'use strict';

  const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="14" fill="#111827" stroke="#0891b2"/><line x1="36" y1="96" x2="332" y2="96" stroke="#64748B" stroke-width="2"/><line x1="36" y1="96" x2="36" y2="18" stroke="#64748B" stroke-width="2"/><polyline fill="none" stroke="#34D399" stroke-width="3.5" points="36,92 100,82 170,64 240,42 320,22"/><text x="156" y="28" text-anchor="middle" fill="#F8FAFC" font-size="12" font-weight="700">v = 3t² + 2t → a = dv/dt = 6t + 2</text></svg>`;

  const CANONICAL_SAMPLE_TEXT = `১. [পরীক্ষা: বুয়েট ২৫-২৬; কুয়েট ২৪-২৫ | সময়: 60s | ধরন: কনসেপ্টচুয়াল, ইঞ্জিনিয়ারিং (বিকল্প)]
টপিক:
  - পদার্থবিজ্ঞান > ১ম পত্র > গতিবিদ্যা > তাৎক্ষণিক বেগ ও ত্বরণ
  - উচ্চতর গণিত > ১ম পত্র > অন্তরীকরণ > পরিবর্তনের হার ও স্পর্শকের ঢাল
কনসেপ্ট: অন্তরীকরণ, তাৎক্ষণিক ত্বরণ, v-t গ্রাফের ঢাল
সূত্র: তাৎক্ষণিক ত্বরণ (a = dv/dt)

প্রশ্ন: বেগ $$v = 3t^2 + 2t$$ হলে $$t = 2\\text{ s}$$ সময়ে ত্বরণ কত?
ক) $$10\\text{ m/s}^2$$
  - ভুল: চিহ্ন ভুল করে $$6(2) - 2 = 10$$ ধরলে আসে
খ) $$12\\text{ m/s}^2$$
  - ভুল: $$2t$$-এর অন্তরজ $$+2$$ বাদ দিলে $$6(2) = 12$$ হয়
গ) $$14\\text{ m/s}^2$$
  - সঠিক: $$a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 6(2) + 2 = 14\\text{ m/s}^2$$
ঘ) $$16\\text{ m/s}^2$$
  - ভুল: এটি $$t = 2\\text{ s}$$ সময়ে বেগ $$v(2) = 16$$, ত্বরণ নয়

উত্তর: গ
ব্যাখ্যা:
  - মূল সূত্র: $$a = \\frac{dv}{dt} = 6t + 2 \\Rightarrow a(2) = 6(2) + 2 = 14\\text{ m/s}^2$$
  - সতর্কতা: প্রশ্নে বেগ নাকি ত্বরণ চাওয়া হয়েছে খেয়াল করো; $$v(2) = 16$$ একটি ফাঁদ।
বিকল্প:
  - ক্ষুদ্র ব্যবধান শর্টকাট: $$t = 1.99, 2.01$$ নিয়ে $$\\frac{\\Delta v}{\\Delta t} \\approx \\frac{16.1403 - 15.8603}{0.02} = 14\\text{ m/s}^2$$
  - গ্রাফ পদ্ধতি: $$v\\text{-}t$$ রেখার $$t = 2$$ বিন্দুতে স্পর্শকের ঢাল = $$14$$
ঘোরানো:
  - সমাকলন করে নির্দিষ্ট সময়ে সরণ ($$s = \\int v\\,dt$$) চাইতে পারে
  - $$v = 0$$ ধরে বস্তু স্থির হওয়ার সময় চাইতে পারে
চিত্রSVG: ${SAMPLE_SVG}`;

  const UNIV_PRESETS = ['BUET', 'KUET', 'RUET', 'BUTEX', 'DU (ক)', 'মেডিকেল (MBBS/BDS)', 'CKRUET', 'GST', 'অন্যান্য'];
  const SUBJ_LBL = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'উচ্চতর গণিত' };
  const PAPER_LBL = { '1': '১ম পত্র', '2': '২য় পত্র' };

  const uiState = {
    topics: [],
    exams: [],
    styles: new Set(['কনসেপ্টচুয়াল']),
    sampleOpen: false
  };

  function getFormulaTaxonomy() {
    const manifest = window.__PALLA_MANIFEST__;
    if (manifest && Array.isArray(manifest.taxonomy) && manifest.taxonomy.length) return manifest.taxonomy;
    const all = (window.PallaStore && window.PallaStore.getAllFormulas()) || window.__PALLA_DEFAULT_FORMULAS__ || [];
    const seen = new Map();
    all.forEach((f) => {
      const s = f.subject || 'physics';
      const p = String(f.paper || '1');
      const ch = f.topic || 'সাধারণ';
      const k = `${s}|${p}|${ch}`;
      if (!seen.has(k)) seen.set(k, { subject: s, paper: p, chapter: ch, titles: [] });
      if (f.title && seen.get(k).titles.length < 30) seen.get(k).titles.push(f.title);
    });
    return Array.from(seen.values());
  }

  function buildAiTaggingPrompt() {
    const tax = getFormulaTaxonomy();
    const lines = tax.slice(0, 65).map((t) => `- ${SUBJ_LBL[t.subject] || t.subject} > ${PAPER_LBL[t.paper] || t.paper} > ${t.chapter}`).join('\n');
    return `তুমি বাংলাদেশের HSC/ভর্তি পরীক্ষার প্রশ্ন বিশ্লেষক। নিচের প্রশ্নটি পড়ে Palla-র ঠিক এই ফরম্যাটে আউটপুট দাও (LaTeX-এ শুধু $$ ... $$ ব্যবহার করবে, কোনো markdown code fence দেবে না)।\n\nউপলব্ধ ক্যানোনিকাল টপিক তালিকা:\n${lines}\n\nপ্রয়োজনীয় ফরম্যাট:\n${CANONICAL_SAMPLE_TEXT}\n\nএখন আমার প্রশ্নটি এখানে পেস্ট করছি:\n`;
  }

  function copyText(str, okMsg) {
    const done = () => {
      if (typeof window.showToast === 'function') window.showToast(okMsg, 'success');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done).catch(() => {
        fallbackCopy(str); done();
      });
    } else {
      fallbackCopy(str); done();
    }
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

  function injectStyles() {
    if (document.getElementById('palla-v47-qbank-css')) return;
    const st = document.createElement('style');
    st.id = 'palla-v47-qbank-css';
    st.textContent = `
      .pqb-box { border: 1px solid #263248; background: #0d1320; border-radius: 12px; padding: 10px; }
      html.light-mode .pqb-box { background: #f8fafc; border-color: #cbd5e1; }
      .pqb-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .pqb-sel, .pqb-inp { height: 32px; padding: 0 8px; border-radius: 8px; border: 1px solid #2b3a55; background: #131a29; color: #f1f5f9; font-size: 11.5px; line-height: 1.4; outline: none; max-width: 100%; }
      html.light-mode .pqb-sel, html.light-mode .pqb-inp { background: #ffffff; border-color: #cbd5e1; color: #0f172a; }
      .pqb-sel:focus, .pqb-inp:focus { border-color: #38bdf8; }
      .pqb-btn { height: 30px; padding: 0 10px; border-radius: 8px; font-size: 11px; font-weight: 700; line-height: 1.3; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; border: 1px solid #2b3a55; background: #161f31; color: #e2e8f0; white-space: nowrap; }
      html.light-mode .pqb-btn { background: #e2e8f0; border-color: #cbd5e1; color: #0f172a; }
      .pqb-btn-sky { background: rgba(14,165,233,0.18); border-color: rgba(56,189,248,0.45); color: #bae6fd; }
      html.light-mode .pqb-btn-sky { background: #e0f2fe; border-color: #38bdf8; color: #0369a1; }
      .pqb-btn-emerald { background: rgba(16,185,129,0.18); border-color: rgba(52,211,153,0.45); color: #a7f3d0; }
      html.light-mode .pqb-btn-emerald { background: #d1fae5; border-color: #34d399; color: #065f46; }
      .pqb-btn-violet { background: rgba(139,92,246,0.2); border-color: rgba(167,139,250,0.45); color: #ddd6fe; }
      html.light-mode .pqb-btn-violet { background: #ede9fe; border-color: #a78bfa; color: #5b21b6; }
      .pqb-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; line-height: 1.45; border: 1px solid rgba(56,189,248,0.4); background: rgba(14,165,233,0.14); color: #bae6fd; }
      html.light-mode .pqb-chip { background: #e0f2fe; border-color: #38bdf8; color: #0369a1; }
      .pqb-chip-ex { border-color: rgba(251,191,36,0.42); background: rgba(245,158,11,0.14); color: #fde68a; }
      html.light-mode .pqb-chip-ex { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
      .pqb-chip button { background: none; border: 0; color: inherit; cursor: pointer; font-weight: 800; padding: 0 2px; line-height: 1; }
      .pqb-sample-pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; padding: 10px; border-radius: 10px; background: #090d16; border: 1px solid #1e293b; color: #cbd5e1; max-height: 260px; overflow: auto; }
      html.light-mode .pqb-sample-pre { background: #ffffff; border-color: #cbd5e1; color: #1e293b; }
      #palla-offline-status-pill { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; margin: 4px 10px 6px; border-radius: 10px; border: 1px solid #223047; background: #0e1422; color: #94a3b8; font-size: 10.5px; font-weight: 700; line-height: 1.3; }
      #palla-offline-status-pill[data-ready="1"] { border-color: rgba(52,211,153,0.35); color: #6ee7b7; background: rgba(16,185,129,0.08); }
      html.light-mode #palla-offline-status-pill { background: #f1f5f9; border-color: #cbd5e1; color: #475569; }
      html.light-mode #palla-offline-status-pill[data-ready="1"] { background: #ecfdf5; border-color: #6ee7b7; color: #047857; }
    `;
    document.head.appendChild(st);
  }

  function renderChips(el, list, cls, onRemove) {
    if (!el) return;
    if (!list.length) {
      el.innerHTML = `<span style="font-size:10.5px;color:#64748b;">এখনো কোনো ট্যাগ যোগ করা হয়নি</span>`;
      return;
    }
    el.innerHTML = '';
    list.forEach((txt, idx) => {
      const chip = document.createElement('span');
      chip.className = 'pqb-chip' + (cls ? ' ' + cls : '');
      const span = document.createElement('span');
      span.textContent = txt;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '×';
      btn.setAttribute('aria-label', 'মুছো');
      btn.addEventListener('click', () => onRemove(idx));
      chip.appendChild(span);
      chip.appendChild(btn);
      el.appendChild(chip);
    });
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
    btn.type = 'button';
    btn.title = 'ক্যাশ রিফ্রেশ';
    btn.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer;font-size:12px;padding:0 2px;line-height:1;';
    btn.textContent = '↻';
    btn.addEventListener('click', () => {
      if (window.PallaStore?.refreshCache) window.PallaStore.refreshCache();
    });
    pill.appendChild(txt);
    pill.appendChild(btn);
    footer.insertBefore(pill, footer.firstChild);
  }

  function mountQBankPasteUpgrade() {
    const panel = document.getElementById('qbank-panel-paste');
    if (!panel || document.getElementById('pqb-structured-wrap')) return;
    injectStyles();

    const wrap = document.createElement('div');
    wrap.id = 'pqb-structured-wrap';
    wrap.className = 'pqb-box space-y-2.5';
    wrap.innerHTML = `
      <div class="space-y-1.5">
        <div style="font-size:11px;font-weight:800;color:#7dd3fc;">টপিক যুক্ত করো (মাল্টি-টপিক সাপোর্ট)</div>
        <div class="pqb-row">
          <select id="pqb-subj" class="pqb-sel" aria-label="বিষয়"></select>
          <select id="pqb-paper" class="pqb-sel" aria-label="পত্র"></select>
          <select id="pqb-chapter" class="pqb-sel" style="flex:1 1 130px;" aria-label="অধ্যায়"></select>
          <input id="pqb-topic-custom" class="pqb-inp" style="flex:1 1 110px;" placeholder="সাব-টপিক (ঐচ্ছিক)" />
          <button id="pqb-add-topic-btn" type="button" class="pqb-btn pqb-btn-sky">+ টপিক যোগ</button>
        </div>
        <div id="pqb-topic-chips" class="pqb-row"></div>
      </div>

      <div class="space-y-1.5" style="border-top:1px solid #1e293b;padding-top:8px;">
        <div style="font-size:11px;font-weight:800;color:#fcd34d;">পরীক্ষা ও সাল (মাল্টি-এক্সাম)</div>
        <div class="pqb-row">
          <select id="pqb-univ" class="pqb-sel" aria-label="বিশ্ববিদ্যালয়">
            ${UNIV_PRESETS.map((u) => `<option value="${u}">${u}</option>`).join('')}
          </select>
          <input id="pqb-year" class="pqb-inp" style="width:86px;" value="২৫-২৬" placeholder="সাল" />
          <button id="pqb-add-exam-btn" type="button" class="pqb-btn pqb-btn-emerald">+ পরীক্ষা</button>
          <span id="pqb-exam-warn" style="font-size:10.5px;color:#fb7185;display:none;">কমপক্ষে ১টি টপিক যোগ করো</span>
        </div>
        <div id="pqb-exam-chips" class="pqb-row"></div>
      </div>

      <div class="space-y-1.5" style="border-top:1px solid #1e293b;padding-top:8px;">
        <div class="pqb-row" style="justify-content:space-between;">
          <button id="pqb-toggle-sample-btn" type="button" class="pqb-btn">▾ নমুনা ফরম্যাট (টেক্সট + SVG প্রিভিউ)</button>
          <div class="pqb-row">
            <button id="pqb-insert-sample-btn" type="button" class="pqb-btn pqb-btn-emerald">নমুনা বসাও</button>
            <button id="pqb-copy-sample-btn" type="button" class="pqb-btn pqb-btn-sky">নমুনা কপি</button>
            <button id="pqb-copy-ai-prompt-btn" type="button" class="pqb-btn pqb-btn-violet">AI ট্যাগিং প্রম্পট কপি</button>
          </div>
        </div>
        <div id="pqb-sample-body" class="hidden space-y-2">
          <pre id="pqb-sample-pre" class="pqb-sample-pre"></pre>
          <div style="border-radius:10px;border:1px solid #1e293b;background:#0b0f17;padding:8px;text-align:center;">
            <div style="font-size:10px;color:#94a3b8;margin-bottom:4px;font-weight:700;">SVG চিত্র প্রিভিউ (স্যানিটাইজড)</div>
            <div id="pqb-sample-svg-preview" style="display:flex;justify-content:center;max-width:100%;overflow:hidden;"></div>
          </div>
        </div>
      </div>
    `;
    panel.insertBefore(wrap, panel.firstChild);

    // Populate Sample Card safely
    const pre = document.getElementById('pqb-sample-pre');
    if (pre) pre.textContent = CANONICAL_SAMPLE_TEXT;
    const svgPrev = document.getElementById('pqb-sample-svg-preview');
    if (svgPrev) svgPrev.innerHTML = SAMPLE_SVG;

    // Populate cascading Topic dropdowns
    const sSel = document.getElementById('pqb-subj');
    const pSel = document.getElementById('pqb-paper');
    const cSel = document.getElementById('pqb-chapter');

    function populateSubj() {
      const tax = getFormulaTaxonomy();
      const subjs = Array.from(new Set(tax.map((t) => t.subject)));
      if (!subjs.length) subjs.push('physics', 'chemistry', 'math');
      sSel.innerHTML = subjs.map((s) => `<option value="${s}">${SUBJ_LBL[s] || s}</option>`).join('') + '<option value="custom">অন্যান্য (কাস্টম)</option>';
      populatePaper();
    }
    function populatePaper() {
      const s = sSel.value;
      const tax = getFormulaTaxonomy();
      const papers = Array.from(new Set(tax.filter((t) => t.subject === s).map((t) => t.paper))).sort();
      if (!papers.length) papers.push('1', '2');
      pSel.innerHTML = papers.map((p) => `<option value="${p}">${PAPER_LBL[p] || p}</option>`).join('');
      populateChapter();
    }
    function populateChapter() {
      const s = sSel.value, p = pSel.value;
      const tax = getFormulaTaxonomy();
      const chs = tax.filter((t) => t.subject === s && t.paper === p).map((t) => t.chapter);
      if (!chs.length) chs.push('সাধারণ অধ্যায়');
      cSel.innerHTML = Array.from(new Set(chs)).map((ch) => `<option value="${ch}">${ch}</option>`).join('');
    }
    populateSubj();
    window.addEventListener('palla:formulas-ready', populateSubj);
    sSel.addEventListener('change', populatePaper);
    pSel.addEventListener('change', populateChapter);

    const refreshTopicChips = () => {
      renderChips(
        document.getElementById('pqb-topic-chips'),
        uiState.topics.map((t) => `${SUBJ_LBL[t.subject] || t.subject} › ${PAPER_LBL[t.paper] || t.paper} › ${t.chapter}${t.topic && t.topic !== t.chapter ? ' › ' + t.topic : ''}`),
        '',
        (idx) => { uiState.topics.splice(idx, 1); refreshTopicChips(); }
      );
    };
    const refreshExamChips = () => {
      renderChips(
        document.getElementById('pqb-exam-chips'),
        uiState.exams.map((e) => `${e.university}${e.year ? ' ' + e.year : ''}`),
        'pqb-chip-ex',
        (idx) => {
          uiState.exams.splice(idx, 1);
          refreshExamChips();
          const refEl = document.getElementById('qbank-paste-default-ref');
          if (refEl) refEl.value = uiState.exams.map((e) => `${e.university}${e.year ? ' ' + e.year : ''}`).join('; ');
        }
      );
    };
    refreshTopicChips();
    refreshExamChips();

    document.getElementById('pqb-add-topic-btn')?.addEventListener('click', () => {
      const s = sSel.value;
      const p = pSel.value;
      const ch = cSel.value;
      const sub = (document.getElementById('pqb-topic-custom')?.value || '').trim();
      uiState.topics.push({ subject: s, paper: p, chapter: ch, topic: sub || ch });
      document.getElementById('pqb-topic-custom').value = '';
      document.getElementById('pqb-exam-warn').style.display = 'none';
      refreshTopicChips();
    });
    document.getElementById('pqb-add-exam-btn')?.addEventListener('click', () => {
      const u = document.getElementById('pqb-univ').value;
      const y = (document.getElementById('pqb-year').value || '').trim();
      uiState.exams.push({ university: u, year: y });
      const refEl = document.getElementById('qbank-paste-default-ref');
      if (refEl) refEl.value = uiState.exams.map((e) => `${e.university}${e.year ? ' ' + e.year : ''}`).join('; ');
      refreshExamChips();
    });
    document.getElementById('pqb-toggle-sample-btn')?.addEventListener('click', () => {
      uiState.sampleOpen = !uiState.sampleOpen;
      document.getElementById('pqb-sample-body')?.classList.toggle('hidden', !uiState.sampleOpen);
      const b = document.getElementById('pqb-toggle-sample-btn');
      if (b) b.textContent = (uiState.sampleOpen ? '▴ ' : '▾ ') + 'নমুনা ফরম্যাট (টেক্সট + SVG প্রিভিউ)';
    });
    document.getElementById('pqb-insert-sample-btn')?.addEventListener('click', () => {
      const ta = document.getElementById('qbank-paste-textarea');
      if (ta) ta.value = CANONICAL_SAMPLE_TEXT;
      const refEl = document.getElementById('qbank-paste-default-ref');
      if (refEl) refEl.value = 'বুয়েট ২৫-২৬; কুয়েট ২৪-২৫';
      const tEl = document.getElementById('qbank-paste-default-time');
      if (tEl) tEl.value = '60';
      if (typeof window.showToast === 'function') window.showToast('নমুনা প্রশ্ন বসানো হয়েছে ✓', 'success');
    });
    document.getElementById('pqb-copy-sample-btn')?.addEventListener('click', () => copyText(CANONICAL_SAMPLE_TEXT, 'নমুনা ফরম্যাট কপি হয়েছে ✓'));
    document.getElementById('pqb-copy-ai-prompt-btn')?.addEventListener('click', () => copyText(buildAiTaggingPrompt(), 'AI ট্যাগিং প্রম্পট কপি হয়েছে ✓'));

    window.PallaQBankUpgrade = {
      getDefaultTopics: () => uiState.topics.slice(),
      getDefaultExams: () => uiState.exams.slice(),
      getSampleText: () => CANONICAL_SAMPLE_TEXT,
      buildAiTaggingPrompt
    };
  }

  function boot() {
    injectStyles();
    mountOfflineStatusPill();
    mountQBankPasteUpgrade();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
