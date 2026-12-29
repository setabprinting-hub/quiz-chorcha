/* Palla Universal Vault Filter Modal (v80)
 * Brings the exact Question Bank multi-select Filter Sheet UX to:
 *   - ফ্লো চার্ট (#view-flow)
 *   - গ্রাফ ভান্ডার (#view-graphs)
 *   - সূত্র ভান্ডার (#view-formulas)
 * One cohesive CSS/JS design system across the entire app!
 */
(function () {
  'use strict';

  function closeModal() {
    document.getElementById('palla-uvf-backdrop')?.remove();
  }

  function openFlowFilterModal() {
    closeModal();
    const all = window.PallaFlowAPI?.getAll?.() || [];
    const subjCounts = { all: all.length, chemistry: 0, physics: 0, math: 0, custom: 0 };
    const chSet = new Map();
    all.forEach((f) => {
      if (subjCounts[f.subject] !== undefined) subjCounts[f.subject]++;
      if (f.isOwn) subjCounts.custom++;
      const ch = String(f.chapter || f.sub || '').trim();
      if (ch) chSet.set(ch, (chSet.get(ch) || 0) + 1);
    });
    const curSubj = document.querySelector('#fl-subj-bar .fl-subj-tab.is-active')?.dataset?.flSubj || 'all';
    const curCh = document.getElementById('fl-chapter-select')?.value || 'all';

    renderShell({
      title: 'ফ্লো চার্ট ফিল্টার ও বাছাই',
      count: all.length,
      bodyHtml: `
        <div class="puvf-sec">
          <div class="puvf-lbl">বিষয়</div>
          <div class="puvf-chips">
            ${[['all','সব'],['chemistry','রসায়ন'],['physics','পদার্থবিজ্ঞান'],['math','উচ্চতর গণিত'],['custom','কাস্টম']]
              .map(([k, lbl]) => `<button type="button" class="puvf-chip ${curSubj===k?'is-on':''}" data-uvf-fl-subj="${k}">${lbl} <span>${subjCounts[k]||0}</span></button>`).join('')}
          </div>
        </div>
        <div class="puvf-sec">
          <div class="puvf-lbl">অধ্যায় / টপিক (${chSet.size})</div>
          <div class="puvf-chips">
            <button type="button" class="puvf-chip ${curCh==='all'?'is-on':''}" data-uvf-fl-ch="all">সব অধ্যায়</button>
            ${Array.from(chSet.entries()).sort((a,b)=>b[1]-a[1]).map(([ch, c]) => `<button type="button" class="puvf-chip ${curCh===ch?'is-on':''}" data-uvf-fl-ch="${ch.replace(/"/g,'&quot;')}">${ch} <span>${c}</span></button>`).join('')}
          </div>
        </div>
      `,
      onBind: (bd) => {
        bd.querySelectorAll('[data-uvf-fl-subj]').forEach((b) => b.addEventListener('click', () => {
          document.querySelector(`#fl-subj-bar [data-fl-subj="${b.dataset.uvfFlSubj}"]`)?.click();
          closeModal();
        }));
        bd.querySelectorAll('[data-uvf-fl-ch]').forEach((b) => b.addEventListener('click', () => {
          const sel = document.getElementById('fl-chapter-select');
          if (sel) { sel.value = b.dataset.uvfFlCh; sel.dispatchEvent(new Event('change', { bubbles: true })); }
          closeModal();
        }));
      },
      onReset: () => {
        const inp = document.getElementById('fl-search'); if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        const sel = document.getElementById('fl-chapter-select'); if (sel) { sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
        document.querySelector('#fl-subj-bar [data-fl-subj="all"]')?.click();
        closeModal();
      }
    });
  }

  function openGraphFilterModal() {
    closeModal();
    const all = window.PallaGraphsAPI?.getAll?.() || [];
    const subjCounts = { all: all.length, physics: 0, chemistry: 0, math: 0 };
    const plCounts = { all: all.length, question: 0, option: 0, explanation: 0, formulaCard: 0 };
    all.forEach((g) => {
      if (subjCounts[g.subject] !== undefined) subjCounts[g.subject]++;
      if (plCounts[g.placement] !== undefined) plCounts[g.placement]++;
      const s = String(g.rawSvg || g.svg || '');
      if (/<rect\b/i.test(s) && /<text\b/i.test(s) && !/<path\b[^>]*[CQSTqst]|<circle\b|<ellipse\b|<polyline\b/i.test(s)) plCounts.formulaCard++;
    });

    renderShell({
      title: 'গ্রাফ ভান্ডার ফিল্টার ও বাছাই',
      count: all.length,
      bodyHtml: `
        <div class="puvf-sec">
          <div class="puvf-lbl">বিষয়</div>
          <div class="puvf-chips">
            ${[['all','সব'],['physics','পদার্থবিজ্ঞান'],['chemistry','রসায়ন'],['math','গণিত']]
              .map(([k, lbl]) => `<button type="button" class="puvf-chip" data-uvf-gr-subj="${k}">${lbl} <span>${subjCounts[k]||0}</span></button>`).join('')}
          </div>
        </div>
        <div class="puvf-sec">
          <div class="puvf-lbl">পত্র</div>
          <div class="puvf-chips">
            ${[['all','সব'],['1','১ম পত্র'],['2','২য় পত্র']]
              .map(([k, lbl]) => `<button type="button" class="puvf-chip" data-uvf-gr-pap="${k}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="puvf-sec">
          <div class="puvf-lbl">ডায়াগ্রামের ধরন / প্লেসমেন্ট</div>
          <div class="puvf-chips">
            ${[['all','সব ধরন'],['question','প্রশ্ন চিত্র'],['option','অপশন চিত্র'],['explanation','ব্যাখ্যা চিত্র'],['formulaCard','সূত্র কার্ড']]
              .map(([k, lbl]) => `<button type="button" class="puvf-chip" data-uvf-gr-pl="${k}">${lbl} <span>${plCounts[k]||0}</span></button>`).join('')}
          </div>
        </div>
      `,
      onBind: (bd) => {
        bd.querySelectorAll('[data-uvf-gr-subj]').forEach((b) => b.addEventListener('click', () => {
          document.querySelector(`.graph-subj-btn[data-graph-subj="${b.dataset.uvfGrSubj}"]`)?.click();
          closeModal();
        }));
        bd.querySelectorAll('[data-uvf-gr-pap]').forEach((b) => b.addEventListener('click', () => {
          document.querySelector(`.graph-paper-btn[data-graph-paper="${b.dataset.uvfGrPap}"]`)?.click();
          closeModal();
        }));
        bd.querySelectorAll('[data-uvf-gr-pl]').forEach((b) => b.addEventListener('click', () => {
          document.querySelector(`.graph-placement-btn[data-graph-placement="${b.dataset.uvfGrPl}"]`)?.click();
          closeModal();
        }));
      },
      onReset: () => {
        const inp = document.getElementById('graph-search-input'); if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        document.querySelector('.graph-subj-btn[data-graph-subj="all"]')?.click();
        document.querySelector('.graph-paper-btn[data-graph-paper="all"]')?.click();
        document.querySelector('.graph-placement-btn[data-graph-placement="all"]')?.click();
        closeModal();
      }
    });
  }

  function injectStyles() {
    if (document.getElementById('palla-uvf-style')) return;
    const st = document.createElement('style');
    st.id = 'palla-uvf-style';
    st.textContent = `
      #palla-uvf-backdrop { position:fixed; inset:0; z-index:9948; background:rgba(2,6,23,0.68); display:flex; align-items:center; justify-content:center; padding:14px; }
      .puvf-sheet { width:min(560px, 100%); max-height:82dvh; max-height:82vh; display:flex; flex-direction:column; border-radius:18px; background:#0b1220; border:1px solid #2b3b55; color:#e2e8f0; overflow:hidden; box-shadow:0 24px 50px rgba(2,6,23,0.6); }
      html.light-mode .puvf-sheet { background:#fff; border-color:#cbd5e1; color:#0f172a; }
      .puvf-hdr, .puvf-ftr { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:12px 14px; border-bottom:1px solid rgba(148,163,184,0.16); flex-shrink:0; }
      .puvf-ftr { border-bottom:0; border-top:1px solid rgba(148,163,184,0.16); }
      .puvf-body { overflow-y:auto; padding:14px; display:flex; flex-direction:column; gap:14px; min-height:0; }
      .puvf-lbl { font-size:11.5px; font-weight:800; color:#94a3b8; margin-bottom:6px; }
      .puvf-chips { display:flex; flex-wrap:wrap; gap:6px; }
      .puvf-chip { height:30px; padding:0 11px; border-radius:999px; border:1px solid #2b3b55; background:#111927; color:#e2e8f0; font-size:11.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; }
      .puvf-chip span { font-size:10px; opacity:.72; }
      .puvf-chip.is-on { background:rgba(16,185,129,0.18); border-color:#10b981; color:#6ee7b7; }
      html.light-mode .puvf-chip { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
      html.light-mode .puvf-chip.is-on { background:#d1fae5; border-color:#10b981; color:#065f46; }
      .puvf-btn { height:32px; padding:0 12px; border-radius:10px; border:1px solid #2b3b55; background:#141e30; color:#e2e8f0; font-size:12px; font-weight:700; cursor:pointer; }
      .puvf-btn.is-primary { background:#10b981; border-color:#10b981; color:#052e16; }
      .puvf-trigger-btn { height:30px; padding:0 11px; border-radius:999px; border:1px solid rgba(56,189,248,0.45); background:rgba(14,165,233,0.14); color:#7dd3fc; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; display:inline-flex; align-items:center; gap:4px; }
      html.light-mode .puvf-trigger-btn { background:#e0f2fe; border-color:#0284c7; color:#0369a1; }
    `;
    document.head.appendChild(st);
  }

  function renderShell({ title, bodyHtml, onBind, onReset }) {
    injectStyles();
    const bd = document.createElement('div');
    bd.id = 'palla-uvf-backdrop';
    bd.innerHTML = `
      <div class="puvf-sheet" role="dialog" aria-label="${title}">
        <div class="puvf-hdr">
          <strong style="font-size:14.5px;">${title}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="puvf-btn" data-uvf-reset="1">সব রিসেট</button>
            <button type="button" class="puvf-btn" data-uvf-close="1" aria-label="বন্ধ">×</button>
          </div>
        </div>
        <div class="puvf-body">${bodyHtml}</div>
        <div class="puvf-ftr">
          <span style="font-size:11px;opacity:.7;">প্রশ্ন ব্যাংকের মতো ইউনিফাইড ফিল্টার</span>
          <button type="button" class="puvf-btn is-primary" data-uvf-close="1">সম্পন্ন</button>
        </div>
      </div>`;
    bd.addEventListener('click', (e) => {
      if (e.target === bd || e.target.closest('[data-uvf-close]')) closeModal();
      if (e.target.closest('[data-uvf-reset]')) onReset && onReset();
    });
    document.body.appendChild(bd);
    onBind && onBind(bd);
  }

  const FUNNEL_ICON = '<svg class="v85-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg>';

  function mountTriggers() {
    injectStyles();
    // 1) Flowchart Vault unified Filter button (Google Sheets funnel icon!)
    const flBar = document.querySelector('#fl-top-chrome .flex.items-center.gap-1\\.5.shrink-0');
    if (flBar && !document.getElementById('fl-unified-filter-btn')) {
      const b = document.createElement('button');
      b.id = 'fl-unified-filter-btn';
      b.type = 'button';
      b.className = 'puvf-trigger-btn';
      b.setAttribute('title', 'ফ্লো চার্ট ফিল্টার ও বাছাই');
      b.setAttribute('aria-label', 'ফ্লো চার্ট ফিল্টার ও বাছাই');
      b.innerHTML = `${FUNNEL_ICON}<span class="v85-lbl-text">ফিল্টার</span>`;
      b.addEventListener('click', openFlowFilterModal);
      flBar.insertBefore(b, flBar.firstChild);
    }
    // 2) Graph Vault unified Filter button (Google Sheets funnel icon!)
    const grBar = document.querySelector('#gr-top-chrome .flex.items-center.gap-1\\.5');
    if (grBar && !document.getElementById('gr-unified-filter-btn')) {
      const b = document.createElement('button');
      b.id = 'gr-unified-filter-btn';
      b.type = 'button';
      b.className = 'puvf-trigger-btn';
      b.setAttribute('title', 'গ্রাফ ভান্ডার ফিল্টার ও বাছাই');
      b.setAttribute('aria-label', 'গ্রাফ ভান্ডার ফিল্টার ও বাছাই');
      b.innerHTML = `${FUNNEL_ICON}<span class="v85-lbl-text">ফিল্টার</span>`;
      b.addEventListener('click', openGraphFilterModal);
      grBar.insertBefore(b, grBar.firstChild);
    }
    // Highlight active filter indicator dot
    const flBtn = document.getElementById('fl-unified-filter-btn');
    if (flBtn) {
      const subj = document.querySelector('#fl-subj-bar .fl-subj-tab.is-active')?.dataset?.flSubj || 'all';
      const ch = document.getElementById('fl-chapter-select')?.value || 'all';
      flBtn.classList.toggle('has-active-filter', subj !== 'all' || ch !== 'all');
    }
  }

  // PERMANENT FIX: Re-mount funnel buttons whenever Flowchart or Graph header re-renders after selecting a filter!
  function watchReRenders() {
    let timer = 0;
    const mo = new MutationObserver(() => {
      if (document.getElementById('fl-unified-filter-btn') && document.getElementById('gr-unified-filter-btn')) return;
      if (timer) return;
      timer = setTimeout(() => { timer = 0; mountTriggers(); }, 100);
    });
    ['view-flow', 'view-graphs'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { childList: true, subtree: true });
    });
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { mountTriggers(); watchReRenders(); });
  else { mountTriggers(); watchReRenders(); }
  setTimeout(() => { mountTriggers(); watchReRenders(); }, 400);

  window.PallaVaultFilter = { openFlow: openFlowFilterModal, openGraph: openGraphFilterModal, close: closeModal, mountTriggers };
})();
