/* ============================================================================
   Palla Unified Live Room Creator & Lobby Studio (ALL Users — Zero Admin Gate!)
   Used by: Question Bank -> লাইভ রুম, Saved Quizzes -> রুম, Battle Home & Rooms
   Features: Room Code + 1-tap Copy + Invite Link, Bot Mode/Count/Difficulty,
             Question Count, Timer (10/15/20/30/45s), Negative Mark, Privacy,
             seamless online/offline creation (auto-creates guest profile!).
   ============================================================================ */
(function () {
  'use strict';

  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (n) => String(n == null ? '' : n).replace(/[0-9]/g, (d) => BN[Number(d)]);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function copyText(txt, msg) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => window.showToast?.(msg || 'কপি হয়েছে ✓', 'success')).catch(() => fallbackCopy(txt, msg));
    } else fallbackCopy(txt, msg);
  }
  function fallbackCopy(txt, msg) {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); window.showToast?.(msg || 'কপি হয়েছে ✓', 'success'); } catch (e) {}
    ta.remove();
  }

  function inviteUrl(code) {
    const base = window.location.origin + window.location.pathname;
    return `${base}?room=${encodeURIComponent(code)}`;
  }

  function openCreator(opts) {
    const pool = Array.isArray(opts?.questions) ? opts.questions.slice() : [];
    if (!pool.length) {
      window.showToast?.('রুম খোলার আগে অন্তত ১টি প্রশ্ন বাছাই করুন!', 'error');
      return false;
    }

    document.getElementById('palla-liveroom-modal-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-liveroom-modal-bd';
    bd.className = 'palla-modal-bd';
    document.documentElement.classList.add('palla-modal-open');

    const cfg = {
      title: String(opts?.title || `লাইভ ব্যাটেল (${bn(pool.length)} প্রশ্ন)`).trim(),
      code: genCode(),
      mode: 'friends_bots', // 'friends_bots' | 'solo_bots' | 'friends_only'
      botCount: 2,          // 0 | 1 | 2
      botDiff: 'medium',    // 'easy' | 'medium' | 'pro'
      qCount: Math.min(pool.length, pool.length >= 20 ? 20 : pool.length),
      timerSec: Number(opts?.settings?.timePerQuestion) || 20,
      totalExamMin: 0,
      negMark: Number.isFinite(Number(opts?.settings?.negativeMark)) ? Number(opts.settings.negativeMark) : -0.25,
      posMark: Number.isFinite(Number(opts?.settings?.positiveMark)) && Number(opts.settings.positiveMark) > 0 ? Number(opts.settings.positiveMark) : 1,
      privacy: 'public',    // 'public' | 'private'
      shuffleQ: true,
      shuffleOpt: false
    };

    const close = () => {
      bd.remove();
      document.documentElement.classList.remove('palla-modal-open');
    };

    const card = document.createElement('div');
    card.className = 'palla-modal-card is-wide';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'লাইভ রুম তৈরি ও সেটিংস');
    bd.appendChild(card);

    const draw = () => {
      const seg = (key, items) => items.map(([v, l]) =>
        `<button type="button" class="pcs-seg-btn ${String(cfg[key]) === String(v) ? 'is-active' : ''}" data-lr-set="${key}" data-lr-val="${v}">${l}</button>`
      ).join('');
      const qOpts = [5, 10, 20, 30, pool.length].filter((v, i, a) => v > 0 && v <= pool.length && a.indexOf(v) === i);
      const link = inviteUrl(cfg.code);

      card.innerHTML = `
        <div class="palla-modal-hdr">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span class="palla-ico" style="width:20px;height:20px;color:#10b981;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </span>
            <div style="min-width:0;">
              <strong style="font-size:14.5px;display:block;line-height:1.2;">লাইভ রুম ক্রিয়েটর</strong>
              <span style="font-size:10.5px;color:var(--pt-text-muted);">সব ইউজারের জন্য উন্মুক্ত • অনলাইন ও অফলাইন</span>
            </div>
          </div>
          <button type="button" class="palla-peek-close" data-lr-close aria-label="বন্ধ করো">✕</button>
        </div>

        <div class="palla-modal-body" style="gap:12px;">
          <!-- Room Code + Instant Copy + Invite Link -->
          <div style="border:1px solid rgba(16,185,129,0.4);background:rgba(16,185,129,0.08);border-radius:14px;padding:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div style="font-size:10.5px;font-weight:700;color:#6ee7b7;margin-bottom:2px;">রুম কোড (শেয়ার করো)</div>
              <div id="lr-preview-code" style="font-size:24px;font-weight:900;letter-spacing:0.22em;font-variant-numeric:tabular-nums;color:var(--pt-text);">${esc(cfg.code)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="pcs-seg-btn" id="lr-regen-code" title="নতুন কোড" aria-label="নতুন কোড"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
              <button type="button" class="pcs-seg-btn is-active" style="background:#059669;display:inline-flex;align-items:center;gap:5px;" id="lr-copy-code" title="রুম কোড কপি"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>কপি</span></button>
              <button type="button" class="pcs-seg-btn" style="display:inline-flex;align-items:center;gap:5px;" id="lr-copy-link" title="ইনভাইট লিংক কপি"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>লিংক</span></button>
            </div>
          </div>

          <div class="pab-grid">
            <div>
              <label style="display:block;font-size:11px;font-weight:700;color:var(--pt-text-muted);margin-bottom:4px;">রুমের নাম / টপিক</label>
              <input id="lr-title-inp" class="pab-inp" type="text" value="${esc(cfg.title)}" />
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:700;color:var(--pt-text-muted);margin-bottom:4px;">প্রাইভেসি</label>
              <div class="pcs-seg">${seg('privacy', [['public', 'পাবলিক'], ['private', 'প্রাইভেট']])}</div>
            </div>
          </div>

          <!-- Player vs Bot Selection -->
          <div style="border:1px solid var(--pt-border);background:var(--pt-surface-elev);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:11.5px;font-weight:800;color:var(--pt-text);">প্লেয়ার ও বট সেটিংস</div>
            <div class="pcs-seg">${seg('mode', [['friends_bots', 'বন্ধু + বট'], ['solo_bots', 'সোলো বট'], ['friends_only', 'শুধু বন্ধু']])}</div>
            ${cfg.mode !== 'friends_only' ? `
              <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;">
                <div>
                  <div style="font-size:10.5px;color:var(--pt-text-muted);font-weight:700;margin-bottom:4px;">বট সংখ্যা (০–২)</div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <div class="pcs-seg">${seg('botCount', [[1, '১ বট'], [2, '২ বট']])}</div>
                    <input id="lr-botcnt-inp" class="pab-inp" type="number" min="0" max="2" step="1" value="${cfg.botCount}" style="width:58px;text-align:center;font-weight:800;padding:6px;" aria-label="কাস্টম বট সংখ্যা" />
                  </div>
                </div>
                <div>
                  <div style="font-size:10.5px;color:var(--pt-text-muted);font-weight:700;margin-bottom:4px;">বট লেভেল</div>
                  <div class="pcs-seg">${seg('botDiff', [['easy', 'সহজ'], ['medium', 'মাধ্যম'], ['pro', 'বুয়েট প্রো']])}</div>
                </div>
              </div>` : '<div style="font-size:11px;color:var(--pt-text-muted);">শুধু রিয়েল বন্ধুরা কোড/লিংক দিয়ে জয়েন করতে পারবে।</div>'}
          </div>

          <!-- Question Count, Per-Q Timer & Total Exam Time (Presets + FULL Custom Numeric Inputs!) -->
          <div class="pab-grid">
            <div>
              <div style="font-size:11px;font-weight:700;color:var(--pt-text-muted);margin-bottom:4px;">প্রশ্ন সংখ্যা (উপলব্ধ: ${bn(pool.length)})</div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                <input id="lr-qcount-inp" class="pab-inp" type="number" min="1" max="${pool.length}" step="1" value="${cfg.qCount}" style="width:82px;font-weight:800;font-variant-numeric:tabular-nums;" placeholder="যেমন ১৭" aria-label="কাস্টম প্রশ্ন সংখ্যা" />
                <span style="font-size:10.5px;color:var(--pt-text-muted);">টি (কাস্টম বা প্রিসেট)</span>
              </div>
              <div class="pcs-seg">${qOpts.map((v) => `<button type="button" class="pcs-seg-btn ${cfg.qCount === v ? 'is-active' : ''}" data-lr-set="qCount" data-lr-val="${v}">${v === pool.length ? `সব (${bn(v)})` : bn(v)}</button>`).join('')}</div>
            </div>
            <div>
              <div style="font-size:11px;font-weight:700;color:var(--pt-text-muted);margin-bottom:4px;">প্রতি প্রশ্নের সময় (সেকেন্ড) & মোট মিনিট</div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                <input id="lr-timer-inp" class="pab-inp" type="number" min="5" max="600" step="1" value="${cfg.timerSec}" style="width:78px;font-weight:800;font-variant-numeric:tabular-nums;" placeholder="সেকেন্ড" aria-label="কাস্টম প্রশ্নের সময় সেকেন্ড" />
                <span style="font-size:10.5px;color:var(--pt-text-muted);">সে.</span>
                <input id="lr-totalmin-inp" class="pab-inp" type="number" min="0" max="300" step="1" value="${cfg.totalExamMin}" style="width:78px;font-weight:800;font-variant-numeric:tabular-nums;" placeholder="মোট মি." aria-label="মোট পরীক্ষার সময় মিনিট" />
                <span style="font-size:10.5px;color:var(--pt-text-muted);">মি. (০=অফ)</span>
              </div>
              <div class="pcs-seg">${seg('timerSec', [[10, '10s'], [15, '15s'], [20, '20s'], [30, '30s'], [45, '45s']])}</div>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;">
            <div style="flex:1;min-width:240px;">
              <div id="lr-score-summary" style="font-size:11px;font-weight:700;color:var(--pt-text-muted);margin-bottom:5px;">স্কোরিং: সঠিক +${bn(cfg.posMark)} / ভুল ${bn(cfg.negMark)} • মোট নম্বর: ${bn(Math.round(cfg.qCount * cfg.posMark * 100) / 100)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;align-items:center;">
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#34d399;">+<input id="lr-pos-inp" class="pab-inp" type="number" min="0.25" max="100" step="0.25" value="${cfg.posMark}" style="width:72px;font-weight:800;padding:5px 7px;" aria-label="কাস্টম সঠিক মার্ক" /></label>
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#fb7185;">−<input id="lr-neg-inp" class="pab-inp" type="number" min="0" max="50" step="0.05" value="${Math.abs(cfg.negMark)}" style="width:72px;font-weight:800;padding:5px 7px;" aria-label="কাস্টম নেগেটিভ মার্ক" /></label>
                <div class="pcs-seg">${seg('posMark', [[1, '+1'], [2, '+2'], [4, '+4']])}</div>
                <div class="pcs-seg">${seg('negMark', [[0, '০'], [-0.25, '-0.25'], [-0.5, '-0.50']])}</div>
              </div>
            </div>
            <div style="display:flex;gap:12px;font-size:12px;flex-wrap:wrap;">
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lr-shuf-q" ${cfg.shuffleQ ? 'checked' : ''} style="accent-color:var(--pt-accent);" />প্রশ্ন এলোমেলো</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lr-shuf-opt" ${cfg.shuffleOpt ? 'checked' : ''} style="accent-color:var(--pt-accent);" />অপশন এলোমেলো</label>
            </div>
          </div>
          <div style="font-size:10.5px;color:var(--pt-text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">লিংক: ${esc(link)}</div>
        </div>

        <div class="palla-modal-foot">
          <button type="button" class="pcs-seg-btn" data-lr-close>বাতিল</button>
          <button type="button" class="pcs-seg-btn is-active" id="lr-start-btn" style="min-height:42px;padding:0 18px;font-size:13px;">রুম তৈরি ও শুরু করো ↗</button>
        </div>
      `;

      card.querySelectorAll('[data-lr-close]').forEach((b) => { b.onclick = close; });
      card.querySelector('#lr-title-inp')?.addEventListener('input', (e) => { cfg.title = e.target.value; });
      card.querySelector('#lr-regen-code')?.addEventListener('click', () => { cfg.code = genCode(); draw(); });
      card.querySelector('#lr-copy-code')?.addEventListener('click', () => copyText(cfg.code, `রুম কোড ${cfg.code} কপি হয়েছে ✓`));
      card.querySelector('#lr-copy-link')?.addEventListener('click', () => copyText(inviteUrl(cfg.code), 'ইনভাইট লিংক কপি হয়েছে ✓'));
      const syncSummary = () => {
        const sEl = card.querySelector('#lr-score-summary');
        if (sEl) sEl.textContent = `স্কোরিং: সঠিক +${bn(cfg.posMark)} / ভুল ${bn(cfg.negMark)} • মোট নম্বর: ${bn(Math.round(cfg.qCount * cfg.posMark * 100) / 100)}`;
      };
      card.querySelector('#lr-qcount-inp')?.addEventListener('input', (e) => {
        const v = Math.max(1, Math.min(pool.length, Math.round(Number(e.target.value) || 1)));
        cfg.qCount = v; syncSummary();
      });
      card.querySelector('#lr-timer-inp')?.addEventListener('input', (e) => {
        const v = Math.max(5, Math.min(600, Math.round(Number(e.target.value) || 20)));
        cfg.timerSec = v;
      });
      card.querySelector('#lr-totalmin-inp')?.addEventListener('input', (e) => {
        cfg.totalExamMin = Math.max(0, Math.min(300, Math.round(Number(e.target.value) || 0)));
      });
      card.querySelector('#lr-botcnt-inp')?.addEventListener('input', (e) => {
        cfg.botCount = Math.max(0, Math.min(2, Math.round(Number(e.target.value) || 0)));
      });
      card.querySelector('#lr-pos-inp')?.addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v) && v > 0) { cfg.posMark = v; syncSummary(); }
      });
      card.querySelector('#lr-neg-inp')?.addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v) && v >= 0) { cfg.negMark = v === 0 ? 0 : -Math.abs(v); syncSummary(); }
      });
      card.querySelector('#lr-shuf-q')?.addEventListener('change', (e) => { cfg.shuffleQ = e.target.checked; });
      card.querySelector('#lr-shuf-opt')?.addEventListener('change', (e) => { cfg.shuffleOpt = e.target.checked; });
      card.querySelectorAll('[data-lr-set]').forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.lrSet;
          const v = b.dataset.lrVal;
          cfg[k] = (k === 'botCount' || k === 'qCount' || k === 'timerSec' || k === 'negMark' || k === 'posMark') ? Number(v) : v;
          if (k === 'mode' && v === 'friends_only') cfg.botCount = 0;
          if (k === 'mode' && v !== 'friends_only' && cfg.botCount === 0) cfg.botCount = 2;
          draw();
        };
      });

      card.querySelector('#lr-start-btn')?.addEventListener('click', () => {
        let qs = pool.slice();
        if (cfg.shuffleQ) {
          for (let i = qs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [qs[i], qs[j]] = [qs[j], qs[i]];
          }
        }
        qs = qs.slice(0, Math.max(1, cfg.qCount));
        if (cfg.shuffleOpt) {
          qs = qs.map((q) => {
            if (q.type === 'written' || !Array.isArray(q.options) || q.options.length < 2) return q;
            const idxs = q.options.map((_, i) => i);
            for (let i = idxs.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
            }
            return {
              ...q,
              options: idxs.map((i) => q.options[i]),
              optionExplanations: idxs.map((i) => q.optionExplanations?.[i] || ''),
              optionMedia: idxs.map((i) => q.optionMedia?.[i] || { svg: null, imageUrl: null, alt: null }),
              correctIndex: idxs.indexOf(q.correctIndex)
            };
          });
        }
        const settings = {
          timePerQuestion: cfg.timerSec,
          totalExamTimeSec: cfg.totalExamMin > 0 ? cfg.totalExamMin * 60 : 0,
          autoNextSec: 4,
          positiveMark: cfg.posMark,
          negativeMark: cfg.negMark,
          privacy: cfg.privacy,
          botCount: cfg.mode === 'friends_only' ? 0 : cfg.botCount,
          botDifficulty: cfg.botDiff,
          preferredCode: cfg.code
        };
        close();
        if (typeof window.__pallaCreateUnifiedRoom === 'function') {
          window.__pallaCreateUnifiedRoom(cfg.title || `লাইভ ব্যাটেল (${bn(qs.length)})`, qs, settings);
        } else if (typeof opts?.onCreate === 'function') {
          opts.onCreate(cfg.title, qs, settings);
        }
      });
    };

    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    draw();
    document.body.appendChild(bd);
    return true;
  }

  window.PallaLiveRoom = {
    openCreator,
    copyCode: (code) => copyText(code, `রুম কোড ${code} কপি হয়েছে ✓`),
    copyLink: (code) => copyText(inviteUrl(code), 'ইনভাইট লিংক কপি হয়েছে ✓')
  };
})();
