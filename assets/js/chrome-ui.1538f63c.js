/*  */

(() => {
  const re = /[০-৯]/g, skip = 'script,style,textarea,svg,.katex,#db-heatmap-grid,#db-spline-chart,[contenteditable="true"]';
  const fix = (t) => {
    const p = t.parentElement;
    if (!p || p.closest(skip)) return;
    if (typeof window !== 'undefined' && window.__pallaUiNumStyle === 'bn') return;
    if (!/[০-৯]|[0-9](?=ম|য|র্থ|ষ্ঠ)/.test(t.nodeValue)) return;
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.textContent);
    const next = t.nodeValue
      .replace(/[0-9০-৯]+(?=(ম|য়|য়|র্থ|ষ্ঠ)(?![\u0980-\u09FF]))|[০-৯]/g, (d, suffix) =>
        suffix ? d.replace(/[0-9]/g, (c) => String.fromCharCode(2534 + +c)) : d.charCodeAt(0) - 2534);
    if (next !== t.nodeValue) t.nodeValue = next;
  };
  const subscript = (t) => {
    if (!t.isConnected || !/\bSN[12]\b/.test(t.nodeValue) || t.parentElement.closest('option,svg,.katex,' + skip)) return;
    const frag = document.createDocumentFragment();
    t.nodeValue.split(/\bSN([12])\b/).forEach((part, i) => {
      if (i % 2 === 0) return frag.append(part);
      const sub = document.createElement('sub'); sub.textContent = 'N'; frag.append('S', sub, part);
    });
    t.replaceWith(frag);
  };
  const walk = (n) => {
    if (n.nodeType === 3) { fix(n); return subscript(n); }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (w.nextNode()) texts.push(w.currentNode);
    texts.forEach((x) => { fix(x); subscript(x); });
  };
  walk(document.body);
  new MutationObserver((list) => list.forEach((m) => (m.type === 'characterData' ? fix(m.target) : m.addedNodes.forEach(walk))))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
})();

;
/*  */

(() => {
  const root = document.documentElement, btn = document.getElementById('formula-imglight-btn');
  const set = (on) => { root.classList.toggle('img-light', on); if (btn) btn.textContent = on ? 'ছবি: লাইট' : 'ছবি: আসল'; try { localStorage.setItem('palla_img_light', on ? '1' : '0'); } catch (e) {} };
  let saved = false; try { saved = localStorage.getItem('palla_img_light') === '1'; } catch (e) {}
  set(saved);
  btn?.addEventListener('click', () => set(!root.classList.contains('img-light')));
  document.getElementById('formula-sample-json-btn')?.addEventListener('click', () => {
    const sample = { version: 3, formulas: [
      { id: 'my_phy_1', subject: 'physics', paper: '1', topic: 'গতিবিদ্যা', title: 'শেষ বেগের সূত্র', latex: 'v^2 = u^2 + 2as', vars: [['v', 'শেষ বেগ', 'm/s'], ['u', 'আদি বেগ', 'm/s']], tip: 'ত্বরণ সুষম হলে খাটে।' },
      { id: 'my_math_1', subject: 'math', paper: '2', topic: 'কণিক: পরাবৃত্ত', title: 'পরাবৃত্তের আদর্শ সমীকরণ', latex: 'y^2 = 4ax', vars: [['a', 'উপকেন্দ্র $(a, 0)$', '']], tip: '' }
    ] };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' }));
    a.download = 'palla-sample.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
})();

;
/* id="palla-v5-micro-ux" */

    (function() {
      const haptic = (ms) => {
        try {
          if (navigator.vibrate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            navigator.vibrate(ms);
          }
        } catch (e) {}
      };

      // Mobile Floating Bottom Nav interactions
      const bn = document.getElementById('palla-bottom-nav');
      if (bn) {
        document.body.classList.add('pbn-pad-active');
        bn.addEventListener('click', (e) => {
          const btn = e.target.closest('.pbn-item');
          if (!btn) return;
          haptic(9);
          const ico = btn.querySelector('.pbn-ico');
          if (ico) {
            ico.classList.remove('icon-alive-pop');
            void ico.offsetWidth;
            ico.classList.add('icon-alive-pop');
          }
          if (btn.id === 'pbn-menu-btn') {
            const menuBtn = document.getElementById('mobile-menu-btn');
            if (menuBtn) menuBtn.click();
            return;
          }
          const target = btn.dataset.pbn;
          if (target && typeof window.showView === 'function') {
            window.showView(target);
          }
        });
      }

      // Gentle alive micro-pop & soft glow ring on ANY nav/icon tap (ZERO shake!)
      document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('.nav-item, .db-card, .pv-kpi, .open-pwa-install-trigger, .toggle-fullscreen-btn, .open-palette-btn');
        if (!btn) return;
        haptic(6);
        const ico = btn.querySelector('.nav-icon, .pv-kpi-icon, svg');
        if (ico && !ico.closest('#edge-circular-timer')) {
          ico.classList.remove('icon-alive-pop');
          void ico.offsetWidth;
          ico.classList.add('icon-alive-pop');
        }
      }, { passive: true });


      // Smart universal Web App platform detection inside #pwa-guide-modal
      (function initPwaPlatformHelper() {
        const ua = navigator.userAgent || '';
        const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
        const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isAndroid = /Android/i.test(ua);
        const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIOS;
        const devEl = document.getElementById('pwa-detected-device');
        const statePill = document.getElementById('pwa-install-state-pill');
        const fileTip = document.getElementById('pwa-file-mode-tip');
        const isFile = window.location.protocol === 'file:';

        if (devEl) {
          devEl.textContent = isIOS
            ? 'শনাক্ত: iPhone / iPad'
            : isAndroid
              ? 'শনাক্ত: Android মোবাইল / ট্যাবলেট'
              : isMac
                ? 'শনাক্ত: Mac কম্পিউটার'
                : 'শনাক্ত: ডেস্কটপ ব্রাউজার';
        }
        if (statePill) {
          if (isStandalone) {
            statePill.textContent = '✓ অ্যাপ মোডে চলছে';
            statePill.className = 'px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 text-[10px] font-bold shrink-0';
          } else {
            statePill.textContent = isFile ? 'লোকাল ফাইল' : 'ইনস্টল রেডি';
          }
        }
        if (fileTip) fileTip.classList.toggle('hidden', !isFile);
        const targetCardId = isIOS ? 'pwa-guide-ios' : (isAndroid ? 'pwa-guide-android' : 'pwa-guide-desktop');
        const card = document.getElementById(targetCardId);
        if (card) {
          card.classList.add('pwa-subcard-highlight');
          card.querySelector('.pwa-you-badge')?.classList.remove('hidden');
        }
      })();


      // Avatar Size Preference (S / M / L)
      const avSzWrap = document.getElementById('av-size-switcher');
      const applyAvSize = (sz) => {
        const v = ['sm', 'md', 'lg'].includes(sz) ? sz : 'md';
        document.documentElement.setAttribute('data-av-scale', v);
        try { localStorage.setItem('palla_av_scale', v); } catch (e) {}
        avSzWrap?.querySelectorAll('[data-av-sz]').forEach((b) => {
          const act = b.dataset.avSz === v;
          b.className = act ? 'px-1.5 py-0.5 rounded bg-violet-600 text-white' : 'px-1.5 py-0.5 rounded text-slate-400 hover:text-violet-400';
        });
      };
      try { applyAvSize(localStorage.getItem('palla_av_scale') || 'md'); } catch (e) { applyAvSize('md'); }
      avSzWrap?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-av-sz]');
        if (b) { haptic(6); applyAvSize(b.dataset.avSz); }
      });

      // Hash change support for PWA app shortcuts
      window.addEventListener('hashchange', () => {
        const v = (window.location.hash || '').replace(/^#/, '');
        if (v && typeof window.showView === 'function') window.showView(v);
      });
    })();
  
;
/*  */

(function(){
  const btn = document.getElementById('formula-more-tools-btn');
  const panel = document.getElementById('formula-more-tools-panel');
  const chev = document.getElementById('formula-more-tools-chev');
  if (btn && panel) {
    btn.addEventListener('click', () => {
      const open = panel.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (chev) chev.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
    });
  }
  // Zero forced reflow on click (removed void t.offsetWidth!)
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, .nav-item, .pbn-item, .fc-toolbar-pill');
    if (!t || t.disabled) return;
    t.classList.remove('palla-point-pulse');
    requestAnimationFrame(() => t.classList.add('palla-point-pulse'));
  }, { passive: true });
})();

;
/*  */

(function(){
  const NS = 'http://www.w3.org/2000/svg';
  const wrapEls = (svg, els, cls) => {
    const valid = els.filter(Boolean);
    if (!valid.length || valid[0].parentElement?.classList?.contains(cls)) return null;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'ic-p ' + cls);
    svg.insertBefore(g, valid[0]);
    valid.forEach(el => g.appendChild(el));
    return g;
  };
  const tag = (el, cls) => { if (el) el.classList.add('ic-p', cls); };

  function articulateSvg(svg) {
    if (!svg || svg.dataset.pmArt === '1') return;
    // Skip charts/plots/KaTeX/avatars that already have custom sub-parts
    if (svg.closest('.katex, #db-spline-chart, #db-heatmap-grid, .palla-sav')) return;
    if (svg.id === 'db-spline-svg' || svg.classList.contains('putty-av-svg')) return;
    svg.dataset.pmArt = '1';

    const host = svg.closest('button, a, label, .nav-item, .pbn-item, .db-card, .pv-kpi');
    if (host) host.classList.add('ic-host');

    const kids = Array.from(svg.children).filter(el => el.tagName !== 'defs' && el.tagName !== 'title');
    if (!kids.length) return;
    const dAll = kids.map(el => el.getAttribute('d') || '').join(' ');

    // 1. Palla Battle Logo (64x64 crossed swords)
    if (svg.classList.contains('palla-battle-logo')) {
      const rootG = kids[0];
      if (rootG && rootG.children.length >= 2) {
        const leftG = rootG.children[0];
        const rightEls = Array.from(rootG.children).slice(1);
        // Wrap leftG so CSS transform never overrides SVG transform="scale(-1 1)"
        const lgWrap = document.createElementNS(NS, 'g');
        lgWrap.setAttribute('class', 'ic-p ic-sword-l');
        rootG.insertBefore(lgWrap, leftG);
        lgWrap.appendChild(leftG);
        const rg = document.createElementNS(NS, 'g');
        rg.setAttribute('class', 'ic-p ic-sword-r');
        rootG.appendChild(rg);
        rightEls.forEach(el => rg.appendChild(el));
      }
      return;
    }

    // 2. Dashboard 2x2 grid (4 rects)
    if (kids.length === 4 && kids.every(k => k.tagName === 'rect')) {
      ['ic-dash-a', 'ic-dash-b', 'ic-dash-c', 'ic-dash-d'].forEach((c, i) => tag(kids[i], c));
      return;
    }

    // 3. Crossed swords nav icon (8 paths)
    if (dAll.includes('M4.5 4.5 14.5 14.5')) {
      wrapEls(svg, kids.slice(0, 4), 'ic-sword-l');
      wrapEls(svg, kids.slice(4, 8), 'ic-sword-r');
      return;
    }

    // 4. Globe / Live Rooms
    if (kids.some(k => k.tagName === 'circle' && k.getAttribute('r') === '10') && dAll.includes('a15.3 15.3')) {
      const eq = kids.find(k => k.tagName === 'line');
      const md = kids.find(k => k.tagName === 'path' && (k.getAttribute('d') || '').includes('a15.3'));
      tag(eq, 'ic-globe-eq');
      tag(md, 'ic-globe-merid');
      return;
    }

    // 5. Open Book / Saved Quizzes
    if (dAll.includes('M2 3h6a4 4 0 0 1 4 4v14') && kids.length === 2) {
      tag(kids[0], 'ic-book-l');
      tag(kids[1], 'ic-book-r');
      return;
    }

    // 6. Database / Question Bank (ellipse lid + body + mid arc)
    if (kids.length === 3 && kids[0].tagName === 'ellipse' && dAll.includes('M3 5V19')) {
      tag(kids[0], 'ic-db-top');
      tag(kids[2], 'ic-db-mid');
      return;
    }

    // 7. Flow Chart (3 rects OR single compound path)
    if (kids.length >= 3 && kids.filter(k => k.tagName === 'rect').length >= 3) {
      const rects = kids.filter(k => k.tagName === 'rect');
      const edges = kids.filter(k => k.tagName !== 'rect');
      tag(rects[0], 'ic-flow-top');
      rects.slice(1).forEach(r => tag(r, 'ic-flow-bot'));
      edges.forEach(e => tag(e, 'ic-flow-edge'));
      return;
    }
    if (dAll.includes('M4 4h6v6H4zM14 4h6v6h-6z')) {
      tag(kids[0], 'ic-flow-edge');
      return;
    }

    // 8. Sigma / Formula Vault (stroke draw-in)
    if (dAll.includes('M18 4H6') && kids.length === 1) {
      tag(kids[0], 'ic-sigma');
      return;
    }

    // 9. Graph Vault (axes + curve draw-in)
    if (dAll.includes('M3 3v18h18') && kids.length >= 2) {
      tag(kids[1], 'ic-graph-curve');
      return;
    }

    // 10. Users / Player Profiles
    if (dAll.includes('M16 21v-2a4 4 0 0 0-4-4H6') && kids.length === 4) {
      wrapEls(svg, [kids[0], kids[1]], 'ic-user-main');
      wrapEls(svg, [kids[2], kids[3]], 'ic-user-peer');
      return;
    }

    // 11. History / Rewind Clock
    if (dAll.includes('M3 12a9 9 0 1 0 9-9')) {
      wrapEls(svg, kids.slice(0, 2), 'ic-hist-arc');
      if (kids[2]) tag(kids[2], 'ic-hist-hand');
      return;
    }

    // 12. Shield / Admin
    if (dAll.includes('M12 22s8-4 8-10V5')) {
      tag(kids[0], 'ic-shield-body');
      if (kids[1]) tag(kids[1], 'ic-shield-check');
      return;
    }

    // 13. Chat bubble
    if (dAll.includes('M21 15a2 2 0 0 1-2 2H7l-4 4V5')) {
      tag(kids[0], 'ic-chat-bubble');
      return;
    }

    // 14. Megaphone / Commentary
    if (dAll.includes('m3 11 18-5v12L3 14v-3z')) {
      tag(kids[0], 'ic-mega-cone');
      if (kids[1]) tag(kids[1], 'ic-mega-handle');
      return;
    }

    // 15. Sliders / Game Controls (9 lines -> 3 vertical groups)
    if (kids.length === 9 && kids.every(k => k.tagName === 'line')) {
      tag(kids[6], 'ic-sl-1');
      tag(kids[7], 'ic-sl-2');
      tag(kids[8], 'ic-sl-3');
      return;
    }

    // 16. Palette / Theme
    if (dAll.includes('M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10')) {
      wrapEls(svg, kids, 'ic-pal-body');
      return;
    }

    // 17. Menu / Tools Hamburger (3 lines)
    if (kids.length === 3 && kids.every(k => k.tagName === 'line')) {
      tag(kids[0], 'ic-bar-1');
      tag(kids[1], 'ic-bar-2');
      tag(kids[2], 'ic-bar-3');
      return;
    }
    if (dAll.includes('M4 6h16M7 12h10M10 18h4')) {
      tag(kids[0], 'ic-bar-2');
      return;
    }

    // 18. Double chevron collapse
    if (dAll.includes('M11 19l-7-7 7-7m8 14l-7-7 7-7')) {
      tag(kids[0], 'ic-chev-1');
      return;
    }

    // 19. Export (↑) & Import (↓)
    if (dAll.includes('M12 15V3') && kids.length >= 2) {
      wrapEls(svg, kids.slice(0, 2), 'ic-exp-arrow');
      return;
    }
    if (dAll.includes('M12 3v12') && kids.length >= 2) {
      wrapEls(svg, kids.slice(0, 2), 'ic-imp-arrow');
      return;
    }

    // 20. Refresh (↻)
    if (dAll.includes('M21 12a9 9 0 0 0-9-9') && dAll.includes('M3 12a9 9 0 0 0 9 9')) {
      wrapEls(svg, kids, 'ic-refresh-ring');
      return;
    }

    // 21. Fullscreen corners
    if (dAll.includes('M8 3H5a2 2 0 0 0-2 2v3m18 0')) {
      tag(kids[0], 'ic-fs-tl');
      return;
    }

    // 22. Columns / Layout studio
    if (kids.length === 2 && kids[0].tagName === 'rect' && dAll.includes('M9 4v16')) {
      tag(kids[1], 'ic-col-bar');
      return;
    }

    // 23. Close X
    if (dAll.includes('M6 18L18 6M6 6l12 12') || dAll.includes('M18 6 6 18M6 6l12 12')) {
      wrapEls(svg, kids, 'ic-close-x');
      return;
    }

    // 24. Trash / Delete
    if (dAll.includes('M19 6v14') || dAll.includes('M3 6h18')) {
      const lid = kids.filter(k => (k.getAttribute('d') || '').includes('M3 6h18') || (k.getAttribute('d') || '').includes('M8 6V4'));
      if (lid.length) wrapEls(svg, lid, 'ic-trash-lid');
      return;
    }

    // 25. Trophy
    if (dAll.includes('M18 2H6v7a6 6 0 0 0 12 0V2Z')) {
      const cup = kids.filter(k => !(k.getAttribute('d') || '').includes('M4 22h16'));
      wrapEls(svg, cup, 'ic-trophy-cup');
      return;
    }

    // 26. Check Circle
    if (kids.some(k => k.tagName === 'circle') && (dAll.includes('m8.5 12.5') || dAll.includes('m9 12 2 2'))) {
      const chk = kids.find(k => k.tagName === 'path');
      tag(chk, 'ic-check-tick');
      return;
    }

    // 27. Clock (KPI + QBank timer)
    if (kids.some(k => k.tagName === 'circle') && (dAll.includes('M12 6v6l4 2') || kids.some(k => k.tagName === 'polyline'))) {
      const hand = kids.find(k => k.tagName === 'path' || k.tagName === 'polyline');
      tag(hand, 'ic-clk-min');
      return;
    }

    // 28. Diagonal arrow ↗
    if (svg.classList.contains('pv-kpi-arrow') || dAll.includes('M7 17 17 7')) {
      wrapEls(svg, kids, 'ic-diag-arr');
      return;
    }

    // 29. Lightning bolt
    if (dAll.includes('M13 2 4 14h7l-1 8 9-12h-7z')) {
      tag(kids[0], 'ic-bolt-path');
      return;
    }

    // 30. Target concentric circles
    if (kids.length >= 2 && kids.every(k => k.tagName === 'circle')) {
      tag(kids[kids.length - 1], 'ic-target-dot');
      return;
    }
  }

  function scanAll() {
    document.querySelectorAll('svg').forEach(articulateSvg);
  }

  // Trigger crisp sub-part gesture on click/tap (especially for mobile touch!)
  document.addEventListener('click', (e) => {
    const host = e.target.closest('button, a, label, .nav-item, .pbn-item, .db-card, .pv-kpi, .av-choice');
    if (!host || host.disabled) return;
    host.classList.remove('ic-play');
    void host.offsetWidth;
    host.classList.add('ic-play');
    clearTimeout(host.__pmTimer);
    host.__pmTimer = setTimeout(() => host.classList.remove('ic-play'), 620);
  }, { passive: true });

  // Initial pass + re-pass when views switch (catches dynamically rendered icons!)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(scanAll, 40));
  } else {
    setTimeout(scanAll, 40);
  }
  const origShow = window.showView;
  document.addEventListener('click', () => setTimeout(scanAll, 120), { passive: true });
})();

;
/*  */

(function initPallaMobileAppV13() {
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const isMobileViewport = () => window.innerWidth < 1024;
  const isFileProto = () => window.location.protocol === 'file:';

  // Ensure light-mode text inside install pill is crisp
  const styleFix = document.createElement('style');
  styleFix.textContent = 'html.light-mode #palla-mob-install-bar .light-ink{color:#0F172A!important;}';
  document.head.appendChild(styleFix);

  // Inject one-tap Install CTA & HTTPS note cleanly inside #pwa-guide-modal
  const guideModal = document.getElementById('pwa-guide-modal');
  const guideBody = guideModal?.querySelector('.p-5');
  if (guideBody && !document.getElementById('pwa-native-install-btn')) {
    const wrap = document.createElement('div');
    wrap.className = 'space-y-2.5 mb-3';
    wrap.innerHTML = `
      <button id="pwa-native-install-btn" type="button">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/></svg>
        <span>এখনই অ্যাপ হিসেবে ইনস্টল করো</span>
      </button>
      
    `;
    guideBody.prepend(wrap);
    const updateNativeBtnState = () => {
      const nb = document.getElementById('pwa-native-install-btn');
      const ua = navigator.userAgent || '';
      const isInApp = /FBAN|FBAV|Instagram|WhatsApp|Telegram|Line|MicroMessenger|\bwv\b/i.test(ua);
      const proto = window.location.protocol;
      const host = window.location.hostname;
      const isSecure = proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
      let diag = document.getElementById('pwa-live-diag');
      if (!diag && nb) {
        diag = document.createElement('div');
        diag.id = 'pwa-live-diag';
        diag.style.cssText = 'font-size:11.5px;line-height:1.5;padding:9px 12px;border-radius:12px;font-weight:600;';
        nb.insertAdjacentElement('afterend', diag);
      }
      const setDiag = (cls, msg) => {
        if (!diag) return;
        diag.className = cls;
        diag.textContent = msg;
      };
      if (window.__pallaBIP) {
        if (nb) nb.innerHTML = '<span>⚡ ১-ট্যাপে এখনই ইনস্টল করো (প্রস্তুত!)</span>';
        setDiag('diag-ok', '✓ Android Chrome ইনস্টল প্রম্পট প্রস্তুত — উপরের বাটনে ট্যাপ করলেই ইনস্টল হবে!');
        return;
      }
      if (isInApp) {
        setDiag('diag-err', '⚠️ ইন-অ্যাপ ব্রাউজারে Install কাজ করে না — উপরে ⋮ চেপে "Open in Chrome" দাও!');
        return;
      }
      if (proto === 'file:' || !isSecure) {
        setDiag('diag-warn', '⚠️ অটো-ইনস্টলের জন্য https:// লিংক দরকার (বর্তমান: ' + proto + '//' + (host || 'local') + ')।');
        return;
      }
      // On HTTPS: LIVE check if required PWA files were actually uploaded!
      setDiag('diag-info', 'ℹ️ সরাসরি পপআপ না এলে Chrome মেনু (⋮) → "Install app" বা "Add to Home screen" চাপো।');
      const reqFiles = ['manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png'];
      Promise.all(reqFiles.map((f) => fetch('./' + f, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok ? null : f).catch(() => f)))
        .then((res) => {
          if (window.__pallaBIP) return;
          const missing = res.filter(Boolean);
          if (missing.length) {
            setDiag('diag-err', '⚠️ সার্ভারে এই ফাইলগুলো পাওয়া যায়নি (404): ' + missing.join(', ') + ' — palla.html-এর সাথে এই সব ফাইল একই ফোল্ডারে আপলোড করো!');
          }
        }).catch(() => {});
    };
    window.__onPallaBIPReady = () => updateNativeBtnState();
    setTimeout(updateNativeBtnState, 120);
    document.getElementById('pwa-native-install-btn')?.addEventListener('click', () => {
      if (typeof triggerStandaloneAppInstall === 'function') triggerStandaloneAppInstall();
    });
  }

  // Floating dismissible mobile install pill logic
  const bar = document.getElementById('palla-mob-install-bar');
  const goBtn = document.getElementById('palla-mob-install-go');
  const xBtn = document.getElementById('palla-mob-install-x');
  let closed=false;
  const DISMISS_KEY = 'palla_mob_install_dismissed_v13';

  function updateInstallBar() {
    if (!bar) return;
    let dismissed = false;
    try { dismissed = localStorage.getItem(DISMISS_KEY) === '1'; } catch (e) {}
    const shouldShow = isMobileViewport() && !isStandalone() && !dismissed && !closed;
    bar.classList.toggle('is-visible', shouldShow);
  }

  if (goBtn) {
    goBtn.addEventListener('click', () => {
      if (typeof triggerStandaloneAppInstall === 'function') {
        triggerStandaloneAppInstall();
      } else {
        guideModal?.classList.remove('hidden');
      }
    });
  }
  if (xBtn) {
    xBtn.addEventListener('click', () => {
      closed=true;bar.hidden=true;
      try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
      bar?.classList.remove('is-visible');
    });
  }

  window.addEventListener('appinstalled', () => {
    bar?.classList.remove('is-visible');
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
  });
  window.addEventListener('resize', updateInstallBar, { passive: true });
  setTimeout(updateInstallBar, 650);

  // Hash shortcut routing for Home Screen icon long-press shortcuts (#dashboard, #home, #formulas, #flow)
  function applyHashRoute() {
    const h = (window.location.hash || '').replace('#', '').trim();
    if (['dashboard', 'home', 'formulas', 'flow', 'qbank', 'graphs', 'rooms', 'history', 'profiles'].includes(h)) {
      if (typeof showView === 'function') showView(h);
    }
  }
  window.addEventListener('hashchange', applyHashRoute);
  window.addEventListener('load', () => setTimeout(applyHashRoute, 260));
})();

;
/*  */

(function initPallaV15() {
  // --- A. Animated Sun <-> Moon Dark/Light Switch ---
  const dmBtn = document.getElementById('palla-dm-toggle');
  const dmLbl = dmBtn?.querySelector('.palla-dm-lbl');
  const syncDmLbl = () => {
    const isLight = document.documentElement.classList.contains('light-mode');
    const isEn = (localStorage.getItem('palla_lang') || 'bn') === 'en';
    if (dmLbl) dmLbl.textContent = isLight ? (isEn ? 'Light' : 'লাইট') : (isEn ? 'Dark' : 'ডার্ক');
  };
  if (dmBtn) {
    dmBtn.addEventListener('click', () => {
      const currentlyLight = document.documentElement.classList.contains('light-mode');
      const targetPreset = currentlyLight ? 'dark' : 'light';
      const dot = document.querySelector(`[data-preset-theme="${targetPreset}"]`);
      if (dot) {
        dot.click();
      } else {
        document.documentElement.classList.toggle('light-mode', !currentlyLight);
        document.documentElement.classList.toggle('dark', currentlyLight);
      }
      setTimeout(syncDmLbl, 40);
    });
  }

  // --- B. Single Palette Icon toggles full 5-theme preset drawer ---
  const palBtn = document.getElementById('palla-palette-pop-btn');
  const palRow = document.getElementById('sidebar-quick-palettes');
  if (palBtn && palRow) {
    palBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      palRow.classList.toggle('hidden');
    });
  }

  // --- C. Instant Zero-Reload Bengali <-> English UI Switcher (never touches quiz/math!) ---
  const NAV_I18N = {
    dashboard:       ['ড্যাশবোর্ড', 'Dashboard'],
    home:            ['ব্যাটেল ও প্রশ্ন তৈরি', 'Battle & Create'],
    rooms:           ['চলমান রুম', 'Live Rooms'],
    'saved-quizzes': ['সেভ করা কুইজ', 'Saved Quizzes'],
    qbank:           ['প্রশ্ন ব্যাংক (AI)', 'Question Bank (AI)'],
    flow:            ['ফ্লো চার্ট', 'Flow Chart'],
    formulas:        ['সূত্র ভান্ডার', 'Formula Vault'],
    graphs:          ['গ্রাফ ভান্ডার', 'Graph Vault'],
    profiles:        ['প্লেয়ার প্রোফাইল', 'Player Profiles'],
    history:         ['ম্যাচ ও ভুলের হিস্ট্রি', 'Match History'],
    admin:           ['স্টুডেন্ট ডেটাবেস', 'Student Database']
  };
  const TEXT_I18N = [
    ['মোট ম্যাচ ও কুইজ', 'Total Matches'],
    ['গড় সঠিকতার হার', 'Avg Accuracy'],
    ['গড় উত্তর সময়', 'Avg Answer Time'],
    ['স্টাডি ভান্ডার', 'Study Vault'],
    ['পারফরম্যান্স ট্রেন্ড', 'Performance Trend'],
    ['প্রস্তুতি স্কোর', 'Readiness Score'],
    ['স্টাডি অ্যাক্টিভিটি', 'Study Activity'],
    ['সাপ্তাহিক অনুশীলন ভলিউম', 'Weekly Practice Volume'],
    ['সাম্প্রতিক ব্যাটেল ও কুইজ', 'Recent Battles & Quizzes'],
    ['কুইক অ্যাক্সেস ও স্টাডি ভল্ট', 'Quick Access & Study Vault'],
    ['আমার জায়গা', 'My Space'],
    ['ব্যাটেল ও কুইজ', 'Battle & Quiz'],
    ['স্টাডি ভল্ট', 'Study Vault'],
    ['প্রোফাইল ও হিস্ট্রি', 'Profile & History'],
    ['কন্ট্রোল ও সিস্টেম', 'Controls & System'],
    ['নতুন ব্যাটেল', 'New Battle']
  ];

  function applyLang(lang) {
    const isEn = lang === 'en';
    const idx = isEn ? 1 : 0;
    try { localStorage.setItem('palla_lang', lang); } catch (e) {}
    document.documentElement.setAttribute('data-palla-lang', lang);

    // Toggle pill state
    document.querySelectorAll('#palla-lang-toggle [data-lg]').forEach((sp) => {
      sp.classList.toggle('on', sp.dataset.lg === lang);
    });

    // Translate sidebar nav labels cleanly
    Object.entries(NAV_I18N).forEach(([nav, pair]) => {
      const btn = document.querySelector(`[data-nav="${nav}"]`);
      if (!btn) return;
      const lbl = btn.querySelector('span.truncate');
      if (lbl) lbl.textContent = pair[idx];
    });

    // Translate key UI headings safely (strictly outside quiz/formula/math!)
    document.querySelectorAll('.sidebar-cat-lbl, #view-dashboard h3, #view-dashboard span, #view-dashboard .pv-kpi-label, #view-dashboard .pv-pill-white span').forEach((el) => {
      if (el.children.length > 0 || el.closest('.math-render, .katex')) return;
      const t = el.textContent.trim();
      for (const [bn, en] of TEXT_I18N) {
        if (t === bn || t === en) { el.textContent = pairPick(bn, en, isEn); break; }
      }
    });

    // Translate mobile bottom nav short labels
    const pbnMap = {
      dashboard: ['ড্যাশবোর্ড', 'Home'],
      formulas:  ['সূত্র', 'Formulas'],
      home:      ['ব্যাটেল', 'Battle'],
      flow:      ['ফ্লোচার্ট', 'Flows']
    };
    Object.entries(pbnMap).forEach(([k, pair]) => {
      const b = document.querySelector(`[data-pbn="${k}"]`);
      const sp = b?.querySelector(':scope > span:last-child');
      if (sp) sp.textContent = pair[idx];
    });
    syncDmLbl();
  }
  function pairPick(bn, en, isEn) { return isEn ? en : bn; }

  document.getElementById('palla-lang-toggle')?.addEventListener('click', () => {
    const cur = localStorage.getItem('palla_lang') || 'bn';
    applyLang(cur === 'bn' ? 'en' : 'bn');
  });

  // Boot saved language
  const savedLang = (() => { try { return localStorage.getItem('palla_lang') || 'bn'; } catch (e) { return 'bn'; } })();
  if (savedLang === 'en') setTimeout(() => applyLang('en'), 80);
  else setTimeout(syncDmLbl, 80);
})();

;
/*  */

(function enhancePallaMotionV16() {
  function upgradeIcons() {
    document.querySelectorAll('svg').forEach((svg) => {
      if (svg.closest('.katex, #db-spline-chart, #db-heatmap-grid, .palla-sav')) return;
      if (svg.id === 'db-spline-svg' || svg.classList.contains('putty-av-svg')) return;

      // Exact pathLength="100" for silky 0->100% fountain-pen stroke draws
      svg.querySelectorAll('.ic-sigma, .ic-graph-curve, .ic-shield-check, .ic-flow-edge').forEach((el) => {
        if (el.getAttribute('pathLength') !== '100') el.setAttribute('pathLength', '100');
      });

      // Tag Graph axes so they gently ground/rise alongside curve draw
      const dAll = Array.from(svg.children).map(k => k.getAttribute('d') || '').join(' ');
      if (dAll.includes('M3 3v18h18') && svg.children[0]) {
        svg.children[0].classList.add('ic-p', 'ic-graph-axis');
      }

      // Universal fallback: ensure NO interactive icon anywhere in the app is static!
      if (!svg.querySelector('.ic-p')) {
        const kids = Array.from(svg.children).filter(k => k.tagName !== 'defs' && k.tagName !== 'title');
        if (kids.length >= 1) kids[0].classList.add('ic-p', 'ic-gen-a');
        if (kids.length >= 2) kids[1].classList.add('ic-p', 'ic-gen-b');
        const host = svg.closest('button, a, label, .nav-item, .pbn-item, .db-card, .pv-kpi');
        if (host) host.classList.add('ic-host');
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(upgradeIcons, 90));
  } else {
    setTimeout(upgradeIcons, 90);
  }
  document.addEventListener('click', () => setTimeout(upgradeIcons, 140), { passive: true });
})();

;
/*  */

(function initPallaSilkV17() {
  function replayDashboardMotion() {
    // 1. Staggered Study Activity calendar cells (double-rAF — ZERO forced sync reflow!)
    const cells = document.querySelectorAll('#db-heatmap-grid .pv-heat-cell');
    cells.forEach((cell, idx) => {
      cell.style.setProperty('--hi', String(idx));
      cell.classList.remove('pm-enter');
    });
    const sp = document.getElementById('db-spline-chart');
    if (sp) sp.classList.remove('pm-spline-reveal');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cells.forEach((cell) => cell.classList.add('pm-enter'));
      if (sp) sp.classList.add('pm-spline-reveal');
    }));
    // 3. Re-ensure pathLength="100" on every Sigma, Graph Curve, Shield Check, Accuracy Tick
    document.querySelectorAll('.ic-sigma, .ic-graph-curve, .ic-shield-check, .ic-check-tick, .ic-flow-edge').forEach((el) => {
      el.setAttribute('pathLength', '100');
    });
    // 4. Tag Graph & Sigma inside Dashboard KPIs / Quick Access tiles too
    document.querySelectorAll('#view-dashboard svg').forEach((svg) => {
      const host = svg.closest('.pv-kpi, .db-card, button, a');
      if (host) host.classList.add('ic-host');
    });
  }

  // Initial load choreography
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(replayDashboardMotion, 180));
  } else {
    setTimeout(replayDashboardMotion, 180);
  }

  // Re-trigger smooth choreography on 7 দিন / 30 দিন / সব switches & nav back to Dashboard!
  document.addEventListener('click', (e) => {
    if (e.target.closest('.pv-seg-btn') || e.target.closest('[data-nav="dashboard"]') || e.target.closest('[data-pbn="dashboard"]')) {
      setTimeout(replayDashboardMotion, 60);
    }
  }, { passive: true });
})();

;
/*  */

(function initPallaFlowZoomV18() {
  function attachZoomToBoards() { return; // superseded by v19
    document.querySelectorAll('#fl-list .ft-board').forEach((board) => {
      if (board.dataset.fzReady === '1') return;
      const scroll = board.querySelector('.ft-scroll');
      const tree = scroll?.querySelector('.ft-tree');
      if (!scroll || !tree) return;
      board.dataset.fzReady = '1';

      // Wrap tree inside zoom stage so arrow-to-arrow geometry stays 100% locked!
      const stage = document.createElement('div');
      stage.className = 'ft-zoom-stage';
      scroll.insertBefore(stage, tree);
      stage.appendChild(tree);

      let scale = 1;
      const setScale = (next) => {
        scale = Math.max(0.45, Math.min(2.2, Math.round(next * 100) / 100));
        stage.style.transform = `scale(${scale})`;
        // Adjust stage container box height so scrollbars match scaled content cleanly
        const h = tree.offsetHeight;
        const w = tree.offsetWidth;
        if (h && w) {
          stage.style.width = w + 'px';
          stage.style.height = (h * scale) + 'px';
        }
        lbl.textContent = Math.round(scale * 100) + '%';
      };

      const bar = document.createElement('div');
      bar.className = 'ft-zoom-bar';
      bar.innerHTML = `
        <span class="ft-zoom-hint">২ আঙুলে পিঞ্চ জুম বা স্ক্রল করো</span>
        <div class="ft-zoom-ctrls">
          <button type="button" class="ft-zbtn" data-z="out" aria-label="জুম আউট">−</button>
          <span class="ft-zlbl">100%</span>
          <button type="button" class="ft-zbtn" data-z="in" aria-label="জুম ইন">+</button>
          <button type="button" class="ft-zbtn" data-z="fit" aria-label="স্ক্রিনে ফিট করো">ফিট</button>
        </div>
      `;
      const lbl = bar.querySelector('.ft-zlbl');
      scroll.parentNode.insertBefore(bar, scroll);

      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-z]');
        if (!b) return;
        const act = b.dataset.z;
        if (act === 'in') setScale(scale + 0.18);
        else if (act === 'out') setScale(scale - 0.18);
        else if (act === 'fit') {
          const avail = scroll.clientWidth - 10;
          const tw = tree.offsetWidth || 1;
          setScale(Math.min(1, avail / tw));
        }
      });

      // Smooth 2-finger pinch-to-zoom on Android / iOS!
      let startDist = 0;
      let startScale = 1;
      const dist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      scroll.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          startDist = dist(e.touches[0], e.touches[1]);
          startScale = scale;
        }
      }, { passive: true });
      scroll.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && startDist > 0) {
          e.preventDefault();
          const d = dist(e.touches[0], e.touches[1]);
          setScale(startScale * (d / startDist));
        }
      }, { passive: false });
      scroll.addEventListener('touchend', () => { startDist = 0; }, { passive: true });

      // On narrow mobile screens, auto-fit neatly so full chart is immediately visible!
      if (window.innerWidth < 768) {
        setTimeout(() => {
          const avail = scroll.clientWidth - 10;
          const tw = tree.offsetWidth || 1;
          if (tw > avail && avail > 120) setScale(Math.max(0.55, avail / tw));
        }, 120);
      }
    });
  }

  // Run on load, view switches, pill clicks, and DOM mutations inside #fl-list
  setTimeout(attachZoomToBoards, 180);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-nav="flow"], [data-pbn="flow"], [data-fl-pick], [data-go="flow"]')) {
      setTimeout(attachZoomToBoards, 120);
    }
  }, { passive: true });
  let _fzT = null;
  const obs = new MutationObserver(() => {
    clearTimeout(_fzT);
    _fzT = setTimeout(() => { obs.disconnect(); attachZoomToBoards(); if (fl) obs.observe(fl, { childList: true }); }, 120);
  });
  const fl = document.getElementById('fl-list');
  if (fl) obs.observe(fl, { childList: true });
})();

;
/*  */

(function initPallaV19MasterEngine() {
  /* =================================================================
     1. REUSABLE GESTURE & PINCH-TO-ZOOM ENGINE (Pointer + Touch + Wheel)
     - Midpoint-anchored 2-finger pinch zoom (stable point under fingers)
     - Smooth 2-finger pan + 1-finger pan (when alwaysPan or zoomed > 1.02)
     - Double-tap zoom/reset + 2-finger quick tap reset
     - Click guard so drags NEVER click nodes or quiz answer buttons
     - rAF-batched GPU translate3d + scale (zero layout thrash!)
     ================================================================= */
  function createViewportController(container, stage, opts = {}) {
    const minScale = opts.minScale ?? 0.4;
    const maxScale = opts.maxScale ?? 3.0;
    const alwaysPan = Boolean(opts.alwaysPan);
    const onChange = opts.onChange || (() => {});

    let state = { x: 0, y: 0, scale: opts.initialScale ?? 1 };
    let rafId = 0;
    let cachedRect = null;
    let stageBaseW = 0;
    let stageBaseH = 0;
    let dragged = false;
    let lastTapTime = 0;
    let lastTapPos = { x: 0, y: 0 };
    let inertiaRaf = 0;
    let velX = 0;
    let velY = 0;
    let lastMoveTime = 0;
    let lastMoveX = 0;
    let lastMoveY = 0;

    const stopInertia = (keepVel) => {
      if (inertiaRaf) { cancelAnimationFrame(inertiaRaf); inertiaRaf = 0; }
      if (!keepVel) { velX = 0; velY = 0; }
    };

    const startInertia = () => {
      stopInertia(true);
      const reduced = document.documentElement.classList.contains('shanto-mode') ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (reduced || !alwaysPan && state.scale <= 1.03) return;
      const speed = Math.hypot(velX, velY);
      if (speed < 0.8) return;
      setActiveLayer(true);
      const step = () => {
        velX *= 0.89;
        velY *= 0.89;
        if (Math.hypot(velX, velY) < 0.25) {
          stopInertia();
          setActiveLayer(false);
          return;
        }
        const panNext = clampPan(state.x + velX, state.y + velY, state.scale);
        if (panNext.x === state.x) velX = 0;
        if (panNext.y === state.y) velY = 0;
        state.x = panNext.x;
        state.y = panNext.y;
        flush();
        inertiaRaf = requestAnimationFrame(step);
      };
      inertiaRaf = requestAnimationFrame(step);
    };

    const pointers = new Map();
    let gesture = null;

    stage.style.transformOrigin = '0 0';
    container.style.touchAction = alwaysPan ? 'none' : 'pan-x pan-y pinch-zoom';

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const clampScale = (v) => clamp(v, minScale, maxScale);

    const refreshBounds = () => {
      cachedRect = container.getBoundingClientRect();
      stageBaseW = stage.scrollWidth || stage.offsetWidth || 1;
      stageBaseH = stage.scrollHeight || stage.offsetHeight || 1;
    };

    const clampPan = (nx, ny, ns) => {
      const cw = cachedRect ? cachedRect.width : (container.clientWidth || 320);
      const ch = cachedRect ? cachedRect.height : (container.clientHeight || 220);
      const sw = (stageBaseW || 1) * ns;
      const sh = (stageBaseH || 1) * ns;
      const margin = 48;
      let cx = nx;
      let cy = ny;
      if (sw <= cw) {
        cx = clamp(nx, (cw - sw) / 2 - margin, (cw - sw) / 2 + margin);
      } else {
        cx = clamp(nx, cw - sw - margin, margin);
      }
      if (sh <= ch) {
        cy = clamp(ny, (ch - sh) / 2 - margin, (ch - sh) / 2 + margin);
      } else {
        cy = clamp(ny, ch - sh - margin, margin);
      }
      return { x: cx, y: cy };
    };

    const flush = () => {
      rafId = 0;
      stage.style.setProperty('--pan-x', state.x.toFixed(2) + 'px');
      stage.style.setProperty('--pan-y', state.y.toFixed(2) + 'px');
      stage.style.setProperty('--zoom-scale', state.scale.toFixed(4));
      stage.style.transform = 'translate3d(var(--pan-x), var(--pan-y), 0) scale(var(--zoom-scale))';
      container.classList.toggle('is-zoomed', state.scale > 1.03 || alwaysPan);
      onChange({ ...state });
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const zoomAt = (newScale, sx, sy) => {
      const scaleNext = clampScale(newScale);
      const worldX = (sx - state.x) / state.scale;
      const worldY = (sy - state.y) / state.scale;
      const panNext = clampPan(sx - worldX * scaleNext, sy - worldY * scaleNext, scaleNext);
      state.x = panNext.x;
      state.y = panNext.y;
      state.scale = scaleNext;
      schedule();
    };

    const fit = (padding = 14, minReadable = 0) => {
      refreshBounds();
      const cw = cachedRect.width || 320;
      const ch = cachedRect.height || 220;
      const sw = stageBaseW || 1;
      const sh = stageBaseH || 1;
      const raw = Math.min(1, (cw - padding * 2) / sw, (ch - padding * 2) / sh);
      const ns = clampScale(minReadable > 0 ? Math.max(minReadable, raw) : raw);
      state.scale = ns;
      state.x = Math.max(padding / 2, (cw - sw * ns) / 2);
      state.y = raw < minReadable ? padding : Math.max(padding / 2, (ch - sh * ns) / 2);
      schedule();
    };

    const reset = () => {
      state = { x: 0, y: 0, scale: 1 };
      schedule();
    };

    const setActiveLayer = (on) => {
      stage.style.willChange = on ? 'transform' : 'auto';
      if (on) document.documentElement.setAttribute('data-gesturing', 'true');
      else document.documentElement.removeAttribute('data-gesturing');
      if (window.__pallaMarkInteract) window.__pallaMarkInteract(on);
    };

    const startGestureFromPointers = () => {
      refreshBounds();
      const pts = Array.from(pointers.values());
      if (pts.length === 1) {
        gesture = {
          mode: 'pan',
          sx: pts[0].x,
          sy: pts[0].y,
          startX: state.x,
          startY: state.y,
          startScale: state.scale,
          moved: false
        };
      } else if (pts.length >= 2) {
        const a = pts[0], b = pts[1];
        const midX = (a.x + b.x) / 2 - cachedRect.left;
        const midY = (a.y + b.y) / 2 - cachedRect.top;
        const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
        gesture = {
          mode: 'pinch',
          distStart: dist,
          scaleStart: state.scale,
          worldX: (midX - state.x) / state.scale,
          worldY: (midY - state.y) / state.scale,
          moved: false,
          startTime: performance.now()
        };
      }
    };

    const onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('button, input, select, textarea, a, [data-no-pan]')) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stopInertia();
      if (pointers.size === 1) {
        dragged = false;
        lastMoveTime = performance.now();
        lastMoveX = e.clientX;
        lastMoveY = e.clientY;
        velX = 0; velY = 0;
        setActiveLayer(true);
      }
      if (alwaysPan || state.scale > 1.03 || pointers.size >= 2) {
        try { container.setPointerCapture(e.pointerId); } catch (err) {}
      }
      startGestureFromPointers();
    };

    const onPointerMove = (e) => {
      if (!pointers.has(e.pointerId) || !gesture) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = Array.from(pointers.values());

      if (gesture.mode === 'pinch' && pts.length >= 2 && cachedRect) {
        const a = pts[0], b = pts[1];
        const distNow = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
        const focalX = (a.x + b.x) / 2 - cachedRect.left;
        const focalY = (a.y + b.y) / 2 - cachedRect.top;
        const scaleNext = clampScale(gesture.scaleStart * (distNow / gesture.distStart));
        const rawX = focalX - gesture.worldX * scaleNext;
        const rawY = focalY - gesture.worldY * scaleNext;
        const panNext = clampPan(rawX, rawY, scaleNext);
        if (Math.abs(distNow - gesture.distStart) > 3) {
          gesture.moved = true;
          dragged = true;
        }
        state.scale = scaleNext;
        state.x = panNext.x;
        state.y = panNext.y;
        schedule();
      } else if (gesture.mode === 'pan' && pts.length === 1 && (alwaysPan || state.scale > 1.03)) {
        const dx = pts[0].x - gesture.sx;
        const dy = pts[0].y - gesture.sy;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          gesture.moved = true;
          dragged = true;
        }
        const nowT = performance.now();
        const dt = Math.max(8, nowT - lastMoveTime);
        velX = Math.max(-36, Math.min(36, ((pts[0].x - lastMoveX) / dt) * 16));
        velY = Math.max(-36, Math.min(36, ((pts[0].y - lastMoveY) / dt) * 16));
        lastMoveTime = nowT;
        lastMoveX = pts[0].x;
        lastMoveY = pts[0].y;
        const panNext = clampPan(gesture.startX + dx, gesture.startY + dy, state.scale);
        state.x = panNext.x;
        state.y = panNext.y;
        schedule();
      }
    };

    const onPointerEnd = (e, cancelled) => {
      if (!pointers.has(e.pointerId)) return;
      try { container.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!cancelled && gesture && gesture.mode === 'pinch' && !gesture.moved && (performance.now() - gesture.startTime) < 250) {
        fit();
      } else if (!cancelled && pointers.size === 1 && gesture && gesture.mode === 'pan' && !gesture.moved) {
        const now = performance.now();
        const distTap = Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y);
        if (now - lastTapTime < 280 && distTap < 28) {
          refreshBounds();
          const sx = e.clientX - cachedRect.left;
          const sy = e.clientY - cachedRect.top;
          if (state.scale > 1.15) fit();
          else zoomAt(Math.min(maxScale, 1.9), sx, sy);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
          lastTapPos = { x: e.clientX, y: e.clientY };
        }
      }
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        const shouldGlide = !cancelled && gesture && gesture.mode === 'pan' && gesture.moved && (performance.now() - lastMoveTime) < 90;
        gesture = null;
        cachedRect = null;
        if (shouldGlide) startInertia();
        else setActiveLayer(false);
        setTimeout(() => { dragged = false; }, 40);
      } else {
        startGestureFromPointers();
      }
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerup', (e) => onPointerEnd(e, false), { passive: true });
    container.addEventListener('pointercancel', (e) => onPointerEnd(e, true), { passive: true });

    container.addEventListener('wheel', (e) => {
      refreshBounds();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        zoomAt(state.scale * factor, e.clientX - cachedRect.left, e.clientY - cachedRect.top);
      } else if (!alwaysPan && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1.5) {
        const next = clampPan(state.x - e.deltaX, state.y, state.scale);
        if (Math.abs(next.x - state.x) > 0.5) {
          e.preventDefault();
          state.x = next.x;
          schedule();
        }
      } else if (alwaysPan) {
        e.preventDefault();
        const panNext = clampPan(state.x - e.deltaX, state.y - e.deltaY, state.scale);
        state.x = panNext.x;
        state.y = panNext.y;
        schedule();
      }
    }, { passive: false });

    container.addEventListener('click', (e) => {
      if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; }
    }, true);

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => { cachedRect = null; });
      ro.observe(container);
    }

    return {
      getState: () => ({ ...state }),
      setState: (st) => {
        refreshBounds();
        const ns = clampScale(st.scale);
        const clamped = clampPan(st.x, st.y, ns);
        state = { x: clamped.x, y: clamped.y, scale: ns };
        schedule();
      },
      zoomBy: (delta) => {
        refreshBounds();
        const cx = (cachedRect.width || 300) / 2;
        const cy = (cachedRect.height || 200) / 2;
        zoomAt(state.scale + delta, cx, cy);
      },
      fit,
      reset,
      destroy: () => { if (ro) ro.disconnect(); if (rafId) cancelAnimationFrame(rafId); }
    };
  }
  window.PallaViewportEngine = createViewportController;

  /* =================================================================
     2. FLOWCHART ENGINE (Compact Mobile Default + Dedicated Fullscreen)
     ================================================================= */
  const fsOverlay = document.getElementById('ft-fs-overlay');
  const fsBody = document.getElementById('ft-fs-body');
  const fsTitle = document.getElementById('ft-fs-title');
  const fsLbl = document.getElementById('ft-fs-zlbl');
  let activeFsSession = null;

  function openFlowFullscreen(title, stageEl, inlineCtrl, inlineLbl) {
    if (!fsOverlay || !fsBody) return;
    const saved = inlineCtrl.getState();
    const homeParent = stageEl.parentNode;
    const placeholder = document.createComment('ft-stage-home');
    homeParent.insertBefore(placeholder, stageEl);

    fsTitle.textContent = title || 'ফ্লো চার্ট';
    fsBody.innerHTML = '';
    fsBody.appendChild(stageEl);
    fsOverlay.classList.add('is-open');
    document.documentElement.classList.add('ft-fs-open');

    const fsCtrl = createViewportController(fsBody, stageEl, {
      minScale: 0.35, maxScale: 3.2, alwaysPan: true,
      initialScale: saved.scale,
      onChange: (st) => { fsLbl.textContent = Math.round(st.scale * 100) + '%'; }
    });
    fsCtrl.setState(saved);
    activeFsSession = { stageEl, homeParent, placeholder, inlineCtrl, inlineLbl, fsCtrl };
  }

  function closeFlowFullscreen() {
    if (!activeFsSession) return;
    const { stageEl, homeParent, placeholder, inlineCtrl, inlineLbl, fsCtrl } = activeFsSession;
    const latest = fsCtrl.getState();
    homeParent.insertBefore(stageEl, placeholder);
    placeholder.remove();
    inlineCtrl.setState(latest);
    if (inlineLbl) inlineLbl.textContent = Math.round(latest.scale * 100) + '%';
    fsOverlay.classList.remove('is-open');
    document.documentElement.classList.remove('ft-fs-open');
    activeFsSession = null;
  }

  document.getElementById('ft-fs-exit')?.addEventListener('click', closeFlowFullscreen);
  document.getElementById('ft-fs-zin')?.addEventListener('click', () => activeFsSession?.fsCtrl.zoomBy(0.22));
  document.getElementById('ft-fs-zout')?.addEventListener('click', () => activeFsSession?.fsCtrl.zoomBy(-0.22));
  document.getElementById('ft-fs-zfit')?.addEventListener('click', () => activeFsSession?.fsCtrl.fit(18));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && activeFsSession) closeFlowFullscreen(); });

  function upgradeFlowBoardsV19() {
    if (window.innerWidth <= 640) return; // Mobile uses crisp vertical card-tree (zero zoom-canvas cutoff!)
    document.querySelectorAll('#fl-list .ft-board').forEach((board) => {
      if (board.dataset.v19Ready === '1') return;
      const oldScroll = board.querySelector('.ft-scroll');
      const tree = oldScroll?.querySelector('.ft-tree');
      if (tree) { tree.style.transform = ''; tree.style.width = ''; tree.style.height = ''; }
      if (!oldScroll || !tree) return;
      board.dataset.v19Ready = '1';

      // Remove old v18 zoom bar cleanly if present
      board.querySelector('.ft-zoom-bar')?.remove();

      const viewport = document.createElement('div');
      viewport.className = 'ft-viewport';
      const stage = document.createElement('div');
      stage.className = 'ft-canvas-stage';
      stage.appendChild(tree);
      viewport.appendChild(stage);
      oldScroll.replaceWith(viewport);

      const bar = document.createElement('div');
      bar.className = 'ft-zoom-bar';
      const titleTxt = board.querySelector('h3')?.textContent?.trim() || 'ফ্লো চার্ট';
      bar.innerHTML = `
        <span class="ft-zoom-hint">২ আঙুলে পিঞ্চ জুম / ডাবল-ট্যাপ রিসেট</span>
        <div class="ft-zoom-ctrls">
          <button type="button" class="ft-zbtn" data-vz="out" aria-label="জুম আউট">−</button>
          <span class="ft-zlbl">100%</span>
          <button type="button" class="ft-zbtn" data-vz="in" aria-label="জুম ইন">+</button>
          <button type="button" class="ft-zbtn" data-vz="fit" aria-label="ফিট">ফিট</button>
          <button type="button" class="ft-zbtn md:hidden" data-vz="exp" aria-label="বড় করো">বড়</button>
          <button type="button" class="ft-zbtn ft-zbtn-fs" data-vz="fs" aria-label="ফুলস্ক্রিন">⛶ ফুলস্ক্রিন</button>
        </div>
      `;
      board.insertBefore(bar, viewport);
      const lbl = bar.querySelector('.ft-zlbl');

      const ctrl = createViewportController(viewport, stage, {
        minScale: 0.35, maxScale: 3.0, alwaysPan: false,
        onChange: (st) => { lbl.textContent = Math.round(st.scale * 100) + '%'; }
      });

      setTimeout(() => ctrl.fit(12, window.innerWidth >= 768 ? 0.78 : 0), 80);

      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-vz]');
        if (!b) return;
        const a = b.dataset.vz;
        if (a === 'in') ctrl.zoomBy(0.2);
        else if (a === 'out') ctrl.zoomBy(-0.2);
        else if (a === 'fit') ctrl.fit(12);
        else if (a === 'exp') {
          const ex = viewport.classList.toggle('is-expanded');
          b.textContent = ex ? 'ছোট' : 'বড়';
          setTimeout(() => ctrl.fit(12), 60);
        } else if (a === 'fs') {
          openFlowFullscreen(titleTxt, stage, ctrl, lbl);
        }
      });
    });
  }

  /* =================================================================
     3. FORMULA VIEWER PINCH-TO-ZOOM + PAN + RESET
     ================================================================= */
  function attachFormulaZoom() {
    const fg = document.getElementById('formula-list-grid'); return; /* v22: keep native 60fps Android touch scroll on #formula-list-grid */
    if (!fg || fg.dataset.pzReady === '1') return;
    fg.dataset.pzReady = '1';
    const wrap = document.createElement('div');
    wrap.className = 'pv-pz-wrap';
    const barWrap = document.createElement('div');
    barWrap.className = 'flex items-center justify-end mb-2';
    barWrap.innerHTML = `<div class="pv-pz-bar"><button type="button" class="ft-zbtn" data-fpz="out">−</button><span class="ft-zlbl" id="fpz-lbl">100%</span><button type="button" class="ft-zbtn" data-fpz="in">+</button><button type="button" class="ft-zbtn" data-fpz="reset">রিসেট</button></div>`;
    fg.parentNode.insertBefore(barWrap, fg);
    fg.parentNode.insertBefore(wrap, fg);
    fg.classList.add('pv-pz-stage');
    wrap.appendChild(fg);
    const lbl = document.getElementById('fpz-lbl');
    const ctrl = createViewportController(wrap, fg, {
      minScale: 0.85, maxScale: 2.6, alwaysPan: false,
      onChange: (st) => { if (lbl) lbl.textContent = Math.round(st.scale * 100) + '%'; }
    });
    barWrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fpz]');
      if (!b) return;
      if (b.dataset.fpz === 'in') ctrl.zoomBy(0.2);
      else if (b.dataset.fpz === 'out') ctrl.zoomBy(-0.2);
      else ctrl.reset();
    });
  }

  /* =================================================================
     4. QUIZ QUESTION PINCH-TO-ZOOM + RESET (Answers stay stationary!)
     ================================================================= */
  function attachQuizZoom() {
    const qText = document.getElementById('battle-question-text');
    if (!qText || qText.dataset.pzReady === '1') return;
    qText.dataset.pzReady = '1';
    const wrap = document.createElement('div');
    wrap.className = 'pv-pz-wrap rounded-xl';
    const stage = document.createElement('div');
    stage.className = 'pv-pz-stage';
    const parent = qText.parentNode;
    parent.insertBefore(wrap, qText);
    stage.appendChild(qText);
    const qImg = document.getElementById('battle-question-image-wrap');
    if (qImg && qImg.parentNode === parent) stage.appendChild(qImg);
    wrap.appendChild(stage);

    const bar = document.createElement('div');
    bar.className = 'flex items-center justify-end';
    bar.innerHTML = `<div class="pv-pz-bar"><button type="button" class="ft-zbtn" data-qpz="out" aria-label="জুম কমাও">−</button><span class="ft-zlbl" id="qpz-lbl">100%</span><button type="button" class="ft-zbtn" data-qpz="in" aria-label="জুম বাড়াও">+</button><button type="button" class="ft-zbtn" data-qpz="reset" aria-label="জুম রিসেট">রিসেট</button></div>`;
    const zoomSlot = document.getElementById('battle-q-zoom-slot');
    if (zoomSlot) {
      zoomSlot.innerHTML = '';
      zoomSlot.appendChild(bar);
    } else {
      parent.insertBefore(bar, wrap);
    }
    const lbl = document.getElementById('qpz-lbl');
    const ctrl = createViewportController(wrap, stage, {
      minScale: 0.95, maxScale: 2.4, alwaysPan: false,
      onChange: (st) => { if (lbl) lbl.textContent = Math.round(st.scale * 100) + '%'; }
    });
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qpz]');
      if (!b) return;
      if (b.dataset.qpz === 'in') ctrl.zoomBy(0.2);
      else if (b.dataset.qpz === 'out') ctrl.zoomBy(-0.2);
      else ctrl.reset();
    });
  }

  // Boot & re-run safely on navigation
  const bootAll = () => { upgradeFlowBoardsV19(); attachFormulaZoom(); attachQuizZoom(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bootAll, 220));
  else setTimeout(bootAll, 220);

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-nav="flow"], [data-pbn="flow"], [data-fl-pick], [data-go="flow"]')) {
      setTimeout(upgradeFlowBoardsV19, 140);
    }
    if (e.target.closest('[data-nav="formulas"], [data-pbn="formulas"]')) {
      setTimeout(attachFormulaZoom, 140);
    }
  }, { passive: true });
})();

;
/*  */

(function initPallaBackRouterV20() {
  const VIEW_LABELS = {
    dashboard: 'ড্যাশবোর্ড',
    home: 'ব্যাটেল ও কুইজ',
    qbank: 'প্রশ্ন ব্যাংক',
    formulas: 'সূত্র ভান্ডার',
    flow: 'ফ্লো চার্ট',
    graphs: 'গ্রাফ ভান্ডার',
    rooms: 'চলমান রুম',
    'saved-quizzes': 'সেভ করা কুইজ',
    history: 'হিস্টোরি',
    profiles: 'প্রোফাইল',
    admin: 'অ্যাডমিন',
    battle: 'পরীক্ষা/ব্যাটেল',
    lobby: 'লবি',
    victory: 'ফলাফল'
  };
  const VALID_VIEWS = Object.keys(VIEW_LABELS);
  const navStack = [];
  let handlingPop = false;
  let seqIdx = 0;

  const getCurrentView = () => {
    const vis = document.querySelector('#app-main > section.view-section:not(.hidden)');
    if (vis && vis.id && vis.id.startsWith('view-')) return vis.id.replace('view-', '');
    return 'dashboard';
  };
  const getScrollY = () => Math.max(0, Math.round(window.scrollY || document.documentElement.scrollTop || 0));
  const labelFor = (entryOrView) => {
    if (!entryOrView) return 'আগের পেজ';
    if (typeof entryOrView === 'string') return VIEW_LABELS[entryOrView] || 'আগের পেজ';
    return entryOrView.label || VIEW_LABELS[entryOrView.viewId] || 'আগের পেজ';
  };

  const syncBackButtons = (viewId) => {
    const cur = viewId || getCurrentView();
    const prevEntry = navStack.length >= 2 ? navStack[navStack.length - 2] : null;
    const mobBtn = document.getElementById('mobile-back-dash-btn');
    if (mobBtn) {
      const showMob = Boolean(cur && cur !== 'dashboard') || Boolean(prevEntry);
      mobBtn.classList.toggle('is-shown', showMob);
      const lbl = prevEntry ? labelFor(prevEntry) : 'ড্যাশবোর্ড';
      mobBtn.setAttribute('aria-label', `${lbl}-এ ফিরে যাও`);
      mobBtn.setAttribute('title', `${lbl}-এ ফিরে যাও`);
      const span = mobBtn.querySelector('span');
      if (span) span.textContent = lbl;
    }
    const fBtn = document.getElementById('formula-return-btn');
    if (fBtn) {
      const showF = cur === 'formulas' && Boolean(prevEntry);
      fBtn.classList.toggle('hidden', !showF);
      fBtn.classList.toggle('inline-flex', showF);
      if (showF) fBtn.innerHTML = `<span>← ${labelFor(prevEntry)}</span>`;
    }
    const pill = document.getElementById('palla-return-to-exam-pill');
    if (pill && cur !== 'formulas') {
      pill.classList.add('hidden');
    }
  };

  const closeTopOverlay = () => {
    // 1. Dedicated Flowchart Fullscreen overlay
    const ftFs = document.getElementById('ft-fs-overlay');
    if (ftFs && ftFs.classList.contains('is-open')) {
      document.getElementById('ft-fs-exit')?.click();
      return true;
    }
    // 2. Formula Fullscreen mode
    if (document.documentElement.classList.contains('formula-fullscreen-mode')) {
      document.getElementById('formula-fs-exit-btn')?.click();
      return true;
    }
    // 3. Any open modal (profile, pwa guide, game toggles, confirm, etc.)
    const modals = ['confirm-modal', 'profile-modal', 'pwa-guide-modal', 'game-toggles-modal', 'custom-chat-modal'];
    for (const id of modals) {
      const m = document.getElementById(id);
      if (m && !m.classList.contains('hidden')) {
        m.classList.add('hidden');
        return true;
      }
    }
    // 4. Mobile sidebar drawer
    const sb = document.getElementById('sidebar');
    if (sb && !sb.classList.contains('-translate-x-full') && window.innerWidth < 1024) {
      document.getElementById('close-sidebar-btn')?.click();
      return true;
    }
    return false;
  };

  const restoreScrollAndHighlight = (y, qId) => {
    const sy = Math.max(0, Number(y || 0));
    const apply = () => {
      if (qId && window.PallaQBankUI && typeof window.PallaQBankUI.highlightCard === 'function') {
        const hit = window.PallaQBankUI.highlightCard(qId);
        if (hit) return;
      }
      if (sy > 0) window.scrollTo({ top: sy, behavior: 'auto' });
    };
    requestAnimationFrame(() => setTimeout(apply, 75));
  };

  // Seed clean history root so Back inside sub-views ALWAYS returns to the ACTUAL previous page first!
  try {
    const initHash = (window.location.hash || '').replace('#', '').trim();
    const startView = VALID_VIEWS.includes(initHash) ? initHash : 'dashboard';
    navStack.push({ idx: 0, viewId: 'dashboard', scrollTop: 0, label: '', qId: '' });
    history.replaceState({ pallaIdx: 0, pallaView: 'dashboard', pallaScroll: 0, root: true }, '', '#dashboard');
    if (startView !== 'dashboard') {
      seqIdx = 1;
      navStack.push({ idx: 1, viewId: startView, scrollTop: 0, label: '', qId: '' });
      history.pushState({ pallaIdx: 1, pallaView: startView, pallaScroll: 0 }, '', '#' + startView);
    }
    setTimeout(() => syncBackButtons(getCurrentView()), 120);
  } catch (e) {}

  // Hook directly called from INSIDE module showView() (catches 100% of internal & external navigations!)
  window.__pallaBeforeViewChange = (prevView, nextView, opts) => {
    if (handlingPop || (opts && opts.fromPop) || prevView === nextView) return;
    const curY = (opts && Number.isFinite(opts.returnScrollTop)) ? Math.round(opts.returnScrollTop) : getScrollY();
    if (!navStack.length) {
      navStack.push({ idx: seqIdx, viewId: prevView, scrollTop: curY, label: '', qId: '' });
    }
    const top = navStack[navStack.length - 1];
    if (top && top.viewId === prevView) {
      top.scrollTop = curY;
      if (opts && opts.returnLabel) top.customLabel = String(opts.returnLabel);
      if (opts && opts.returnQId) top.qId = String(opts.returnQId);
      try {
        history.replaceState({
          ...(history.state || {}),
          pallaIdx: top.idx,
          pallaView: prevView,
          pallaScroll: curY,
          pallaLabel: top.customLabel || '',
          pallaQId: top.qId || ''
        }, '', '#' + prevView);
      } catch (e) {}
    }
  };

  window.__pallaAfterViewChange = (prevView, nextView, opts) => {
    if (!handlingPop && !(opts && opts.fromPop) && prevView !== nextView) {
      seqIdx++;
      const entry = { idx: seqIdx, viewId: nextView, scrollTop: 0, label: '', qId: '' };
      navStack.push(entry);
      if (navStack.length > 40) navStack.shift();
      try {
        history.pushState({
          pallaIdx: entry.idx,
          pallaView: nextView,
          pallaScroll: 0,
          pallaFromView: prevView,
          pallaFromQId: (opts && opts.returnQId) || '',
          pallaFromScroll: (opts && Number.isFinite(opts.returnScrollTop)) ? Math.round(opts.returnScrollTop) : 0
        }, '', '#' + nextView);
      } catch (e) {}
      if (!(opts && opts.preserveScroll) && !(opts && opts.fromJump)) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
    syncBackButtons(nextView);
  };

  // Back-compat wrapper on window.showView in case external caller uses it
  const patchShowView = () => {
    if (typeof window.showView !== 'function' || window.showView.__pallaV20) return;
    const orig = window.showView;
    const wrapped = function(viewId, opts) {
      const res = orig.apply(this, [viewId, opts]);
      syncBackButtons(String(viewId || 'dashboard').replace(/^view-/, ''));
      return res;
    };
    wrapped.__pallaV20 = true;
    window.showView = wrapped;
  };
  patchShowView();
  document.addEventListener('DOMContentLoaded', patchShowView);
  setTimeout(patchShowView, 300);

  const goBack = () => {
    if (closeTopOverlay()) { syncBackButtons(getCurrentView()); return true; }
    if (navStack.length >= 2) {
      try {
        history.back();
        return true;
      } catch (e) {}
    }
    if (getCurrentView() !== 'dashboard' && typeof window.showView === 'function') {
      window.showView('dashboard');
      return true;
    }
    return false;
  };

  // Mobile header Back button -> returns to ACTUAL previous page (not blindly Dashboard!)
  document.getElementById('mobile-back-dash-btn')?.addEventListener('click', () => { goBack(); });
  // Formula view Hero Back button
  document.getElementById('formula-return-btn')?.addEventListener('click', () => { goBack(); });

  // Also push overlay history token when opening modals or Flowchart fullscreen
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-vz="fs"]') || t.closest('#formula-fullscreen-btn') || t.closest('#open-profile-switcher-btn') || t.closest('#sidebar-pwa-install-btn')) {
      try { history.pushState({ pallaOverlay: true, pallaIdx: seqIdx, pallaView: getCurrentView(), pallaScroll: getScrollY() }, ''); } catch (err) {}
    }
    if (t.closest('[data-nav], [data-pbn], [data-go]')) {
      setTimeout(() => syncBackButtons(getCurrentView()), 60);
    }
  }, { passive: true });

  // BROWSER / ANDROID HARDWARE BACK BUTTON / iOS SWIPE-BACK HANDLER
  window.addEventListener('popstate', (e) => {
    // 1. Close topmost open modal/fullscreen/drawer first (never leave page!)
    if (closeTopOverlay()) {
      syncBackButtons(getCurrentView());
      return;
    }
    const st = e.state || {};
    const curView = getCurrentView();
    const hasStateView = st.pallaView && VALID_VIEWS.includes(st.pallaView);
    const targetIdx = Number.isFinite(st.pallaIdx) ? st.pallaIdx : -1;

    // Align navStack strictly to the popped history entry!
    let poppedFrame = null;
    if (targetIdx >= 0) {
      while (navStack.length > 1 && navStack[navStack.length - 1].idx > targetIdx) {
        poppedFrame = navStack.pop();
      }
    } else if (navStack.length > 1) {
      poppedFrame = navStack.pop();
    }

    const topNow = navStack[navStack.length - 1] || null;
    const targetView = hasStateView ? st.pallaView : (topNow ? topNow.viewId : 'dashboard');
    const targetScroll = Number.isFinite(st.pallaScroll) ? st.pallaScroll : (topNow ? topNow.scrollTop : 0);
    const targetQId = st.pallaQId || (topNow ? topNow.qId : '') || '';

    if (targetView !== curView) {
      handlingPop = true;
      if (typeof window.showView === 'function') {
        window.showView(targetView, { fromPop: true });
      }
      handlingPop = false;
      restoreScrollAndHighlight(targetScroll, targetQId);
    } else if (targetScroll > 0 || targetQId) {
      restoreScrollAndHighlight(targetScroll, targetQId);
    }
    syncBackButtons(getCurrentView());
  });

  window.PallaRouter = {
    getCurrentView,
    closeTopOverlay,
    syncMobileBackBtn: syncBackButtons,
    canGoBack: () => navStack.length >= 2,
    getPrevLabel: () => (navStack.length >= 2 ? labelFor(navStack[navStack.length - 2]) : 'ড্যাশবোর্ড'),
    goBack,
    getStack: () => navStack.slice()
  };
})();

;
/* id="palla-v22-engine-js" */

  (function () {
    'use strict';

    /* =================================================================
       1. PallaLocalDB — IndexedDB + In-Memory LaTeX & Topic Cache
       ================================================================= */
    const DB_NAME = 'palla_local_cache_v1';
    const STORE_MATH = 'math_cache';
    const STORE_META = 'meta_cache';
    const MEM_LIMIT = 650;
    const mathMem = new Map();
    const pendingWrites = new Map();
    let idb = null;
    let flushTimer = null;

    function openDb() {
      return new Promise((resolve) => {
        if (idb) return resolve(idb);
        if (!window.indexedDB) return resolve(null);
        try {
          const req = window.indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = (ev) => {
            const db = ev.target.result;
            if (!db.objectStoreNames.contains(STORE_MATH)) db.createObjectStore(STORE_MATH);
            if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META);
          };
          req.onsuccess = (ev) => { idb = ev.target.result; resolve(idb); };
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }

    function flushPendingWrites() {
      flushTimer = null;
      if (!pendingWrites.size || !idb) return;
      try {
        const tx = idb.transaction(STORE_MATH, 'readwrite');
        const store = tx.objectStore(STORE_MATH);
        let written = 0;
        for (const [k, v] of pendingWrites.entries()) {
          store.put(v, k);
          written++;
          if (written >= 80) break;
        }
        const delKeys = Array.from(pendingWrites.keys()).slice(0, written);
        delKeys.forEach((k) => pendingWrites.delete(k));
        if (pendingWrites.size) scheduleFlush();
      } catch (e) {
        pendingWrites.clear();
      }
    }

    function scheduleFlush() {
      if (flushTimer) return;
      if (typeof window.requestIdleCallback === 'function') {
        flushTimer = window.requestIdleCallback(flushPendingWrites, { timeout: 1200 });
      } else {
        flushTimer = setTimeout(flushPendingWrites, 180);
      }
    }

    window.PallaLocalDB = {
      getMathMem(key) {
        return mathMem.get(key) || null;
      },
      setMath(key, html) {
        if (!key || !html) return;
        if (mathMem.size >= MEM_LIMIT) {
          const firstKey = mathMem.keys().next().value;
          if (firstKey !== undefined) mathMem.delete(firstKey);
        }
        mathMem.set(key, html);
        if (idb) {
          pendingWrites.set(key, html);
          scheduleFlush();
        }
      },
      async setMeta(key, val) {
        try { localStorage.setItem('palla_meta_' + key, JSON.stringify(val)); } catch (e) {}
        const db = await openDb();
        if (!db) return;
        try {
          const tx = db.transaction(STORE_META, 'readwrite');
          tx.objectStore(STORE_META).put(val, key);
        } catch (e) {}
      },
      async warmup() {
        const db = await openDb();
        if (!db) return;
        try {
          const tx = db.transaction(STORE_MATH, 'readonly');
          const store = tx.objectStore(STORE_MATH);
          const req = store.openCursor();
          let loaded = 0;
          req.onsuccess = (ev) => {
            const cur = ev.target.result;
            if (!cur || loaded >= 320) return;
            if (typeof cur.key === 'string' && typeof cur.value === 'string' && !mathMem.has(cur.key)) {
              mathMem.set(cur.key, cur.value);
              loaded++;
            }
            cur.continue();
          };
        } catch (e) {}
      },
      stats() {
        return { memCount: mathMem.size, pending: pendingWrites.size, idbOpen: Boolean(idb) };
      }
    };

    // Warm up IndexedDB math cache lazily after initial paint
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => window.PallaLocalDB.warmup(), { timeout: 1500 });
    } else {
      setTimeout(() => window.PallaLocalDB.warmup(), 500);
    }

    /* =================================================================
       2. Smart Scroll-Aware Topic Jump Bar (Peek & Hide State Machine)
          - Strictly { passive: true } + requestAnimationFrame
          - ZERO getBoundingClientRect() or DOM reads/writes inside scroll
          - Animates ONLY #formula-chrome-stack translate3d(0, calc(-1 * var(--chrome-offset-px)), 0)
       ================================================================= */
    const jumpBarState = {
      shown: true,
      lastY: 0,
      downAccum: 0,
      upAccum: 0,
      rafPending: false,
      activeKey: ''
    };

    function getJumpBarEl() { return document.getElementById('formula-docked-jump-header'); }

    function setJumpBarShown(nextShown) {
      jumpBarState.shown = nextShown;
      if (window.PallaJumpHeaderController) {
        if (nextShown) window.PallaJumpHeaderController.reveal();
        else window.PallaJumpHeaderController.hide();
      }
    }

    function updateJumpBarTop() { if (window.__pallaUpdateJumpBarTop) window.__pallaUpdateJumpBarTop(); }

    /* v27: scroll state owned solely by PallaJumpBarEngine */

    /* v23: replaced by unified PallaScrollAdapter rAF controller (zero duplicate scroll listeners) */

    /* v27: resize handled by consolidated PallaJumpBarEngine */

    /* =================================================================
       3. PallaFormulaVirtual — Chunked Lazy Mounting + IntersectionObserver
       ================================================================= */
    let activeObserver = null;
    let activeCtx = null;

    function bnNum(n) {
      return String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
    }

    function refreshJumpChips() {
      const bar = getJumpBarEl();
      const track = document.getElementById('formula-topic-jump-track');
      if (!bar || !track) return;
      if (!activeCtx || !activeCtx.groups || activeCtx.groups.length < 2) {
        bar.classList.add('hidden');
        return;
      }
      bar.classList.remove('hidden');
      const frag = document.createDocumentFragment();

      activeCtx.groups.forEach((grp, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isMounted = idx < activeCtx.mountedCount;
        btn.className = 'ftjb-chip' +
          (grp.key === jumpBarState.activeKey ? ' active' : '') +
          (!isMounted ? ' deferred' : '');
        btn.dataset.jumpKey = grp.key;
        const chPrefix = (grp.chNum && grp.chNum < 99) ? (bnNum(grp.chNum) + '. ') : '';
        btn.textContent = chPrefix + (grp.topic || 'টপিক');
        frag.appendChild(btn);
      });
      track.innerHTML = '';
      track.appendChild(frag);
      if (window.PallaJumpHeaderController) window.PallaJumpHeaderController.sync();
    }

    /* v32: extra top metadata row permanently deleted */

    function markChipsMounted(upTo) {
      const track = document.getElementById('formula-topic-jump-track');
      if (!track || !activeCtx) return;
      const chips = track.querySelectorAll('.ftjb-chip');
      chips.forEach((c, idx) => {
        if (idx < upTo) c.classList.remove('deferred');
      });
    }

    function setActiveChip(key) {
      jumpBarState.activeKey = key;
      const track = document.getElementById('formula-topic-jump-track');
      if (!track) return;
      let activeEl = null;
      track.querySelectorAll('.ftjb-chip').forEach((c) => {
        const hit = c.dataset.jumpKey === key;
        c.classList.toggle('active', hit);
        if (hit) activeEl = c;
      });
      if (activeEl) {
        const targetLeft = activeEl.offsetLeft - (track.clientWidth - activeEl.offsetWidth) / 2;
        track.scrollLeft = Math.max(0, targetLeft);
      }
    }

    function disconnectObserver() {
      if (activeObserver) {
        try { activeObserver.disconnect(); } catch (e) {}
        activeObserver = null;
      }
    }

    function updateSentinel() {
      if (!activeCtx) return;
      const { gridEl, groups, mountedCount } = activeCtx;
      let sent = document.getElementById('formula-virtual-sentinel');
      const remaining = groups.length - mountedCount;
      if (remaining <= 0) {
        if (sent) sent.remove();
        disconnectObserver();
        return;
      }
      if (!sent) {
        sent = document.createElement('div');
        sent.id = 'formula-virtual-sentinel';
        sent.innerHTML = '<button type="button" class="formula-load-more-btn" id="formula-load-more-btn"></button>';
        gridEl.appendChild(sent);
        sent.querySelector('#formula-load-more-btn')?.addEventListener('click', () => {
          mountNextChunk(activeCtx.chunkSize + 2);
        });
      } else {
        gridEl.appendChild(sent);
      }
      const btn = sent.querySelector('#formula-load-more-btn');
      if (btn) btn.textContent = 'আরো টপিক দেখো (' + bnNum(remaining) + 'টি বাকি)';
    }

    function mountRange(startIdx, endIdx) {
      if (!activeCtx) return;
      const { gridEl, groups, renderGroupHtml, onGroupMounted } = activeCtx;
      const clampedEnd = Math.min(groups.length, endIdx);
      if (clampedEnd <= startIdx) return;

      const sent = document.getElementById('formula-virtual-sentinel');
      const holder = document.createElement('div');
      let html = '';
      for (let i = startIdx; i < clampedEnd; i++) {
        html += renderGroupHtml(groups[i]);
      }
      holder.innerHTML = html;
      const newNodes = Array.from(holder.children);
      const frag = document.createDocumentFragment();
      newNodes.forEach((n) => frag.appendChild(n));
      if (sent && sent.parentNode === gridEl) {
        gridEl.insertBefore(frag, sent);
      } else {
        gridEl.appendChild(frag);
      }
      activeCtx.mountedCount = clampedEnd;
      markChipsMounted(clampedEnd);
      updateSentinel();

      // Typeset ONLY newly mounted nodes using IndexedDB + memory cache
      newNodes.forEach((blk, offset) => {
        if (typeof onGroupMounted === 'function') {
          onGroupMounted(blk, groups[startIdx + offset]);
        }
      });
    }

    function mountNextChunk(count) {
      if (!activeCtx) return;
      mountRange(activeCtx.mountedCount, activeCtx.mountedCount + (count || activeCtx.chunkSize));
    }

    function bindObserver() {
      disconnectObserver();
      if (!activeCtx || activeCtx.mountedCount >= activeCtx.groups.length) return;
      const sent = document.getElementById('formula-virtual-sentinel');
      if (!sent || typeof IntersectionObserver !== 'function') return;
      activeObserver = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (document.documentElement.getAttribute('data-gesturing') === 'true') {
          setTimeout(() => mountNextChunk(activeCtx.chunkSize), 180);
          return;
        }
        mountNextChunk(activeCtx.chunkSize);
      }, { rootMargin: '900px 0px' });
      activeObserver.observe(sent);
    }

    function mountTopicByKey(key) {
      if (!activeCtx || !key) return null;
      const targetIdx = activeCtx.groups.findIndex((g) => g.key === key);
      if (targetIdx === -1) return null;
      if (targetIdx >= activeCtx.mountedCount) {
        mountRange(activeCtx.mountedCount, targetIdx + 1);
        bindObserver();
      }
      const el = activeCtx.gridEl.querySelector(`.formula-topic-block[data-topic-key="${CSS && CSS.escape ? CSS.escape(key) : key.replace(/"/g, '')}"]`);
      return el;
    }

    window.PallaFormulaVirtual = {
      mount(opts) {
        disconnectObserver();
        const initialCount = 2;
        const chunkSize = 2;
        activeCtx = {
          gridEl: opts.gridEl,
          groups: opts.groups || [],
          mode: opts.mode || 'table',
          renderGroupHtml: opts.renderGroupHtml,
          onGroupMounted: opts.onGroupMounted,
          mountedCount: 0,
          chunkSize
        };
        opts.gridEl.innerHTML = '';
        jumpBarState.activeKey = activeCtx.groups[0]?.key || '';
        mountRange(0, Math.min(initialCount, activeCtx.groups.length));
        refreshJumpChips();
        if (window.PallaBreadcrumb && typeof window.PallaBreadcrumb.sync === 'function') window.PallaBreadcrumb.sync();
        bindObserver();
      },
      clear() {
        disconnectObserver();
        activeCtx = null;
        const bar = getJumpBarEl();
        if (bar) bar.classList.add('hidden');
      },
      mountTopicByKey,
      getGroups() {
        return activeCtx ? activeCtx.groups : [];
      },
      getMountedCount() {
        return activeCtx ? activeCtx.mountedCount : 0;
      },
      stats() {
        return activeCtx ? { total: activeCtx.groups.length, mounted: activeCtx.mountedCount } : { total: 0, mounted: 0 };
      }
    };

    function handleJumpChipClick(ev) {
      const chip = ev.target && ev.target.closest ? ev.target.closest('#formula-topic-jump-track .ftjb-chip') : null;
      if (!chip) return;
      const key = chip.dataset.jumpKey;
      if (!key) return;
      if (window.PallaJumpToTopic) {
        window.PallaJumpToTopic(key);
        return;
      }
      if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(1200, key);
      setActiveChip(key);
      const targetEl = mountTopicByKey(key);
      if (window.PallaJumpBarEngine) {
        window.PallaJumpBarEngine.jumpTo(targetEl, key);
      } else if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
    window.__pallaSetActiveJumpChip = setActiveChip;
    document.addEventListener('click', handleJumpChipClick, true);

    /* =================================================================
       4. Settings Toggles: শান্ত মোড & লোকাল/অফলাইন CPU মোড + Manual Sync
       ================================================================= */
    function styleToggleBtn(btn, isOn) {
      if (!btn) return;
      btn.textContent = isOn ? 'চালু' : 'বন্ধ';
      if (isOn) {
        btn.className = 'btn-fx px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 border border-emerald-400/45 bg-emerald-500/20 text-emerald-200';
      } else {
        btn.className = 'btn-fx px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 border border-[#252A3B] bg-[#151823] text-slate-300';
      }
    }

    function syncV22ToggleUI() {
      const smBtn = document.getElementById('toggle-shanto-mode');
      const cpuBtn = document.getElementById('toggle-cpu-first-mode');
      const lbl = document.getElementById('cpu-sync-status-lbl');
      const smOn = document.documentElement.classList.contains('shanto-mode');
      const cpuOn = typeof window.__pallaIsCpuFirst === 'function' ? window.__pallaIsCpuFirst() : true;
      styleToggleBtn(smBtn, smOn);
      styleToggleBtn(cpuBtn, cpuOn);
      if (lbl) {
        const dbSt = window.PallaLocalDB ? window.PallaLocalDB.stats() : { memCount: 0 };
        lbl.textContent = cpuOn
          ? 'লোকাল CPU-ফার্স্ট সক্রিয় • ক্যাশড গণিত: ' + bnNum(dbSt.memCount)
          : 'লাইভ ক্লাউড সিঙ্ক অনুমোদিত • ক্যাশড গণিত: ' + bnNum(dbSt.memCount);
      }
    }

    function wireV22Controls() {
      const smBtn = document.getElementById('toggle-shanto-mode');
      const cpuBtn = document.getElementById('toggle-cpu-first-mode');
      const syncBtn = document.getElementById('manual-cloud-sync-btn');
      if (smBtn && !smBtn.dataset.v22Bound) {
        smBtn.dataset.v22Bound = '1';
        smBtn.addEventListener('click', () => {
          const next = !document.documentElement.classList.contains('shanto-mode');
          document.documentElement.classList.toggle('shanto-mode', next);
          try { localStorage.setItem('palla_shanto_mode', next ? '1' : '0'); } catch (e) {}
          syncV22ToggleUI();
          if (typeof showToast === 'function') {
            showToast(next ? 'শান্ত মোড চালু হয়েছে (জিরো অ্যানিমেশন)' : 'শান্ত মোড বন্ধ — স্মুথ অ্যানিমেশন চালু', 'info');
          }
        });
      }
      if (cpuBtn && !cpuBtn.dataset.v22Bound) {
        cpuBtn.dataset.v22Bound = '1';
        cpuBtn.addEventListener('click', () => {
          const curr = typeof window.__pallaIsCpuFirst === 'function' ? window.__pallaIsCpuFirst() : true;
          const next = !curr;
          try { localStorage.setItem('palla_cpu_first', next ? '1' : '0'); } catch (e) {}
          syncV22ToggleUI();
          if (!next && typeof subscribeToSharedFormulasMeta === 'function') {
            subscribeToSharedFormulasMeta(true);
          }
          if (typeof showToast === 'function') {
            showToast(next ? 'লোকাল/অফলাইন CPU মোড চালু (অটো-পোলিং বন্ধ)' : 'ম্যানুয়াল/লাইভ সিঙ্ক মোড চালু', 'info');
          }
        });
      }
      if (syncBtn && !syncBtn.dataset.v22Bound) {
        syncBtn.dataset.v22Bound = '1';
        syncBtn.addEventListener('click', async () => {
          const orig = syncBtn.textContent;
          syncBtn.textContent = 'সিঙ্ক হচ্ছে…';
          syncBtn.disabled = true;
          try {
            if (typeof fetchAndMergeSharedFormulas === 'function') await fetchAndMergeSharedFormulas(true);
            if (typeof fetchAndMergeSharedGraphs === 'function') await fetchAndMergeSharedGraphs(true);
            if (typeof showToast === 'function') showToast('ম্যানুয়াল সিঙ্ক সম্পন্ন!', 'success');
          } catch (e) {
            if (typeof showToast === 'function') showToast('অফলাইন/ক্যাশ মোডেই চলবে — নেটওয়ার্ক পাওয়া যায়নি।', 'info');
          } finally {
            syncBtn.textContent = orig;
            syncBtn.disabled = false;
            syncV22ToggleUI();
          }
        });
      }
      syncV22ToggleUI();
    }

    // Respect live OS prefers-reduced-motion changes when user hasn't forced a choice
    if (window.matchMedia) {
      try {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = (e) => {
          try {
            if (localStorage.getItem('palla_shanto_mode') === null) {
              document.documentElement.classList.toggle('shanto-mode', e.matches);
              syncV22ToggleUI();
            }
          } catch (err) {}
        };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
      } catch (e) {}
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wireV22Controls, { once: true });
    } else {
      wireV22Controls();
    }
    // Keep status fresh whenever Settings modal opens
    document.addEventListener('click', (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('#open-game-toggles-btn, #mobile-settings-btn, [data-open-toggles]')) {
        setTimeout(syncV22ToggleUI, 60);
      }
    }, { passive: true });
  })();
  
;
/* id="palla-v24-compositor-js" */

  (function () {
    'use strict';

    let interacting = false;
    let interactTimer = 0;

    window.__pallaMarkInteract = function (active) {
      clearTimeout(interactTimer);
      if (active) {
        interacting = true;
      } else {
        interactTimer = setTimeout(() => { interacting = false; }, 160);
      }
    };
    window.__pallaIsInteracting = function () { return interacting; };

    /* Duplicate scroll listener removed: palla-v33-chrome-controller-js owns unified scroll tracking */

    let spyObserver = null;
    let spyResizeObserver = null;
    let spyLockedUntil = 0;
    let spyLockedKey = '';

    window.__pallaLockScrollSpy = function (durationMs, key) {
      spyLockedUntil = performance.now() + Math.max(0, durationMs || 700);
      window.__pallaSpyLockedUntil = spyLockedUntil;
      if (key) spyLockedKey = key;
    };
    window.__pallaUnlockScrollSpy = function () {
      spyLockedUntil = 0;
      window.__pallaSpyLockedUntil = 0;
      spyLockedKey = '';
    };

    function centerActiveChip(chip) {
      const track = document.getElementById('formula-topic-jump-track');
      if (!track || !chip) return;
      const targetLeft = chip.offsetLeft - (track.clientWidth - chip.offsetWidth) / 2;
      try {
        track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
      } catch (e) {
        track.scrollLeft = Math.max(0, targetLeft);
      }
    }

    function bindTopicScrollSpy() {
      if (spyObserver) { try { spyObserver.disconnect(); } catch (e) {} spyObserver = null; }
      const grid = document.getElementById('formula-list-grid');
      const track = document.getElementById('formula-topic-jump-track');
      if (!grid || !track || typeof IntersectionObserver !== 'function') return;
      const blocks = grid.querySelectorAll('.formula-topic-block[data-topic-key]');
      if (!blocks.length) return;

      spyObserver = new IntersectionObserver((entries) => {
        if (performance.now() < spyLockedUntil) return;
        if (interacting) {
          requestAnimationFrame(() => {
            if (performance.now() < spyLockedUntil) return;
            applySpyEntries(entries, track);
          });
          return;
        }
        applySpyEntries(entries, track);
      }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });

      blocks.forEach((b) => spyObserver.observe(b));
      /* Duplicate ResizeObserver removed: palla-v33-chrome-controller-js owns debounced resize sync */
    }

    function applySpyEntries(entries, track) {
      if (performance.now() < spyLockedUntil) return;
      let best = null;
      for (const en of entries) {
        if (en.isIntersecting) {
          if (!best || en.boundingClientRect.top < best.boundingClientRect.top) best = en;
        }
      }
      if (!best) return;
      const key = best.target.dataset.topicKey;
      if (!key) return;
      const chips = track.querySelectorAll('.ftjb-chip');
      let matched = null;
      chips.forEach((c) => {
        const hit = c.dataset.jumpKey === key;
        c.classList.toggle('active', hit);
        if (hit) matched = c;
      });
      if (matched) {
        centerActiveChip(matched);
      }
      if (window.PallaBreadcrumb && typeof window.PallaBreadcrumb.onSpyTopic === 'function') {
        window.PallaBreadcrumb.onSpyTopic(key);
      }
    }

    const gridMo = new MutationObserver(() => {
      requestAnimationFrame(bindTopicScrollSpy);
    });

    function initSpy() {
      const grid = document.getElementById('formula-list-grid');
      if (grid) {
        gridMo.observe(grid, { childList: true });
        bindTopicScrollSpy();
      }
    }

    window.PallaPerfAudit = {
      measureFPS(durationMs = 1500) {
        return new Promise((resolve) => {
          const deltas = [];
          let last = performance.now();
          const start = last;
          function tick(now) {
            deltas.push(now - last);
            last = now;
            if (now - start < durationMs) {
              requestAnimationFrame(tick);
            } else {
              deltas.shift();
              deltas.sort((a, b) => a - b);
              const avg = deltas.reduce((a, b) => a + b, 0) / (deltas.length || 1);
              const p95 = deltas[Math.floor(deltas.length * 0.95)] || avg;
              resolve({
                frames: deltas.length,
                avgMs: +avg.toFixed(2),
                p95Ms: +p95.toFixed(2),
                estFPS: +(1000 / (avg || 16.6)).toFixed(1),
                meets60Hz: p95 <= 16.67,
                meets90Hz: p95 <= 11.11,
                meets120Hz: p95 <= 8.33
              });
            }
          }
          requestAnimationFrame(tick);
        });
      },
      watchLongTasks(callback) {
        if (!('PerformanceObserver' in window)) return null;
        const po = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => callback({ name: entry.name, duration: +entry.duration.toFixed(1) }));
        });
        try { po.observe({ entryTypes: ['longtask'] }); } catch (e) { return null; }
        return po;
      },
      scanControls(rootSelector = '#formula-fs-bar') {
        const root = document.querySelector(rootSelector);
        if (!root) return { error: 'root_not_found' };
        const btns = Array.from(root.querySelectorAll('button, a, [role="button"]')).filter((el) => el.offsetParent !== null);
        const rects = btns.map((el) => ({ id: el.id || el.textContent.trim().slice(0, 14), r: el.getBoundingClientRect() }));
        const overlaps = [];
        const smallTargets = [];
        const tightGaps = [];
        rects.forEach((a) => {
          if (a.r.width < 43.5 || a.r.height < 43.5) {
            smallTargets.push({ id: a.id, w: Math.round(a.r.width), h: Math.round(a.r.height) });
          }
        });
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const A = rects[i].r, B = rects[j].r;
            const overlap = !(A.right <= B.left + 0.5 || B.right <= A.left + 0.5 || A.bottom <= B.top + 0.5 || B.bottom <= A.top + 0.5);
            if (overlap) overlaps.push([rects[i].id, rects[j].id]);
            else {
              const gapX = Math.max(0, Math.max(A.left - B.right, B.left - A.right));
              const gapY = Math.max(0, Math.max(A.top - B.bottom, B.top - A.bottom));
              const dist = Math.hypot(gapX, gapY);
              if (dist < 7.5) tightGaps.push({ pair: [rects[i].id, rects[j].id], gap: +dist.toFixed(1) });
            }
          }
        }
        return {
          viewport: { w: window.innerWidth, h: window.innerHeight },
          rootOverflow: root.scrollWidth > root.clientWidth,
          visibleControls: rects.length,
          overlaps,
          tightGaps,
          smallTargets
        };
      },
      auditTheme() {
        const isLight = document.documentElement.classList.contains('light-mode');
        const bodyBg = getComputedStyle(document.body).backgroundColor;
        const jbar = document.getElementById('formula-docked-jump-header');
        const fsBar = document.getElementById('formula-fs-bar');
        return {
          theme: isLight ? 'light' : 'dark',
          bodyBg,
          jumperTouchAction: jbar ? getComputedStyle(jbar.querySelector('.ftjb-track') || jbar).touchAction : null,
          fsBarGrid: fsBar ? getComputedStyle(fsBar).gridTemplateColumns : null
        };
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSpy, { once: true });
    } else {
      initSpy();
    }
  })();
  
;
/* id="palla-v26-menu-portal-js" */

  (function () {
    'use strict';

    let sbPlaceholder = null;
    let isPortaled = false;
    let cachedDrawerW = 300;
    let snapClearTimer = 0;

    function isReducedMotion() {
      return document.documentElement.classList.contains('shanto-mode') ||
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function cacheDrawerWidth() {
      const sb = document.getElementById('sidebar');
      const fallback = Math.min(Math.round((window.innerWidth || 360) * 0.88), 320);
      cachedDrawerW = (sb && sb.offsetWidth > 40) ? sb.offsetWidth : fallback;
      return cachedDrawerW;
    }

    function ensureTopLevel() {
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      if (!sb) return;
      const isMobile = window.innerWidth < 1024;
      if (isMobile && !isPortaled && sb.parentNode !== document.body) {
        sbPlaceholder = document.createComment('palla-sidebar-slot');
        sb.parentNode.insertBefore(sbPlaceholder, sb);
        if (ov && ov.parentNode !== document.body) document.body.appendChild(ov);
        document.body.appendChild(sb);
        isPortaled = true;
      } else if (!isMobile && isPortaled && sbPlaceholder && sbPlaceholder.parentNode) {
        sbPlaceholder.parentNode.insertBefore(sb, sbPlaceholder);
        sbPlaceholder.remove();
        sbPlaceholder = null;
        isPortaled = false;
      }
      if (ov && ov.parentNode !== document.body) {
        document.body.appendChild(ov);
      }
      if (isMobile) cacheDrawerWidth();
    }

    function clearInlineDragStyles() {
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      if (sb) {
        sb.classList.remove('is-drawer-dragging');
        sb.style.transition = '';
        sb.style.transform = '';
      }
      if (ov) {
        ov.classList.remove('is-drawer-dragging');
        ov.style.transition = '';
        ov.style.opacity = '';
        ov.style.pointerEvents = '';
      }
    }

    function setDragProgress(rawProgress) {
      if (window.innerWidth >= 1024) return;
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      if (!sb) return;
      ensureTopLevel();
      const w = cachedDrawerW || cacheDrawerWidth();
      const p = Math.max(0, Math.min(1, Number(rawProgress) || 0));
      const tx = -w * (1 - p);
      sb.classList.add('is-drawer-dragging');
      sb.style.transition = 'none';
      sb.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
      if (ov) {
        ov.classList.remove('hidden');
        ov.classList.add('is-drawer-dragging');
        ov.style.transition = 'none';
        ov.style.opacity = p.toFixed(3);
      }
    }

    function applyOpenState() {
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      const instant = isReducedMotion();
      clearTimeout(snapClearTimer);
      if (sb) {
        sb.classList.remove('-translate-x-full', 'hidden', 'is-drawer-dragging');
        sb.classList.add('is-drawer-open', 'translate-x-0');
        sb.style.transition = instant ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)';
        sb.style.transform = 'translate3d(0, 0, 0)';
      }
      if (ov) {
        ov.classList.remove('hidden', 'is-drawer-dragging');
        ov.classList.add('is-overlay-open');
        ov.style.transition = instant ? 'none' : 'opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)';
        ov.style.opacity = '1';
      }
      document.documentElement.classList.add('menu-drawer-open');
      snapClearTimer = setTimeout(clearInlineDragStyles, instant ? 0 : 220);
    }

    function resetOverlays() {
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      const instant = isReducedMotion();
      clearTimeout(snapClearTimer);
      if (sb) {
        sb.classList.remove('is-drawer-open', 'translate-x-0', 'is-drawer-dragging');
        if (window.innerWidth < 1024) {
          sb.classList.add('-translate-x-full');
          sb.style.transition = instant ? 'none' : '';
          sb.style.transform = '';
        } else {
          sb.style.transition = '';
          sb.style.transform = '';
        }
      }
      if (ov) {
        ov.classList.remove('is-overlay-open', 'is-drawer-dragging');
        ov.style.transition = '';
        ov.style.opacity = '';
        ov.style.pointerEvents = '';
        ov.classList.add('hidden');
      }
      document.documentElement.classList.remove('menu-drawer-open');
      const fsMore = document.getElementById('formula-fs-more-menu');
      if (fsMore) fsMore.classList.add('hidden');
      if (window.PallaBreadcrumb && typeof window.PallaBreadcrumb.close === 'function') {
        window.PallaBreadcrumb.close();
      }
      if (window.PallaColPopover && typeof window.PallaColPopover.close === 'function') {
        window.PallaColPopover.close();
      }
    }

    /* ---- 1:1 Finger-Tracking Mobile Drawer Gesture (< 1024px) ----
       - Open: start within left edge (<= 28px), swipe right
       - Close: while open, swipe left anywhere
       - ZERO getBoundingClientRect() in gesture handlers
       - Passive listeners + transition:none + translate3d + linear overlay opacity */
    const drag = {
      active: false,
      locked: false,
      canceled: false,
      mode: '', // 'open' | 'close'
      startX: 0,
      startY: 0,
      lastX: 0,
      lastT: 0,
      samples: [],
      progress: 0,
      rafId: 0
    };

    function flushDragFrame() {
      drag.rafId = 0;
      if (!drag.active || !drag.locked) return;
      setDragProgress(drag.progress);
    }

    function onTouchStart(e) {
      if (window.innerWidth >= 1024) return;
      if (!e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const isOpen = document.documentElement.classList.contains('menu-drawer-open');
      if (!isOpen) {
        if (t.clientX > 28) return;
        if (document.documentElement.classList.contains('formula-fullscreen-mode')) return;
        if (document.documentElement.classList.contains('ft-fs-open')) return;
        drag.mode = 'open';
      } else {
        drag.mode = 'close';
      }
      clearTimeout(snapClearTimer);
      cacheDrawerWidth();
      drag.active = true;
      drag.locked = false;
      drag.canceled = false;
      drag.startX = t.clientX;
      drag.startY = t.clientY;
      drag.lastX = t.clientX;
      drag.lastT = performance.now();
      drag.samples = [{ x: t.clientX, t: drag.lastT }];
      drag.progress = isOpen ? 1 : 0;
    }

    function onTouchMove(e) {
      if (!drag.active || drag.canceled || !e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - drag.startX;
      const dy = t.clientY - drag.startY;
      if (!drag.locked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.15) {
          drag.canceled = true;
          drag.active = false;
          return;
        }
        if (drag.mode === 'open' && dx <= 0) {
          drag.canceled = true;
          drag.active = false;
          return;
        }
        if (drag.mode === 'close' && dx >= 0) {
          drag.canceled = true;
          drag.active = false;
          return;
        }
        drag.locked = true;
        ensureTopLevel();
      }
      const w = cachedDrawerW || 300;
      drag.progress = drag.mode === 'open'
        ? Math.max(0, Math.min(1, dx / w))
        : Math.max(0, Math.min(1, 1 + dx / w));
      const now = performance.now();
      drag.lastX = t.clientX;
      drag.lastT = now;
      drag.samples.push({ x: t.clientX, t: now });
      if (drag.samples.length > 6) drag.samples.shift();
      if (!drag.rafId) drag.rafId = requestAnimationFrame(flushDragFrame);
    }

    function onTouchEnd() {
      if (!drag.active) return;
      const wasLocked = drag.locked;
      const p = drag.progress;
      let vx = 0;
      if (drag.samples.length >= 2) {
        const first = drag.samples[0];
        const last = drag.samples[drag.samples.length - 1];
        const dt = Math.max(1, last.t - first.t);
        vx = (last.x - first.x) / dt; // px/ms
      }
      drag.active = false;
      drag.locked = false;
      drag.canceled = false;
      if (drag.rafId) { cancelAnimationFrame(drag.rafId); drag.rafId = 0; }
      if (!wasLocked) return;

      const shouldOpen = vx > 0.32 || (vx > -0.32 && p >= 0.45);
      if (shouldOpen) {
        applyOpenState();
      } else {
        const sb = document.getElementById('sidebar');
        const ov = document.getElementById('sidebar-overlay');
        const instant = isReducedMotion();
        if (sb) {
          sb.classList.remove('is-drawer-open', 'translate-x-0', 'is-drawer-dragging');
          sb.classList.add('-translate-x-full');
          sb.style.transition = instant ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
          sb.style.transform = 'translate3d(-100%, 0, 0)';
        }
        if (ov) {
          ov.classList.remove('is-overlay-open', 'is-drawer-dragging');
          ov.style.transition = instant ? 'none' : 'opacity 160ms cubic-bezier(0.22, 1, 0.36, 1)';
          ov.style.opacity = '0';
        }
        document.documentElement.classList.remove('menu-drawer-open');
        snapClearTimer = setTimeout(() => {
          if (ov && !document.documentElement.classList.contains('menu-drawer-open')) ov.classList.add('hidden');
          clearInlineDragStyles();
        }, instant ? 0 : 190);
      }
    }

    window.PallaMenuPortal = {
      ensureTopLevel,
      resetOverlays,
      setDragProgress,
      openDrawer: applyOpenState,
      getDrawerWidth: () => cachedDrawerW
    };
    window.PallaResetOverlays = resetOverlays;

    function boot() {
      ensureTopLevel();
      const sb = document.getElementById('sidebar');
      const ov = document.getElementById('sidebar-overlay');
      if (sb && ov && sb.classList.contains('-translate-x-full')) {
        ov.classList.remove('is-overlay-open');
        ov.classList.add('hidden');
      }

      document.addEventListener('touchstart', onTouchStart, { passive: true });
      document.addEventListener('touchmove', onTouchMove, { passive: true });
      document.addEventListener('touchend', onTouchEnd, { passive: true });
      document.addEventListener('touchcancel', onTouchEnd, { passive: true });

      document.getElementById('sidebar-overlay')?.addEventListener('click', () => {
        resetOverlays();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.documentElement.classList.contains('menu-drawer-open')) {
          resetOverlays();
        }
      });

      document.getElementById('sidebar')?.addEventListener('click', (e) => {
        const nav = e.target && e.target.closest ? e.target.closest('.nav-btn, [data-view]') : null;
        if (nav && window.innerWidth < 1024) {
          setTimeout(resetOverlays, 40);
        }
      }, { passive: true });

      window.addEventListener('resize', () => {
        ensureTopLevel();
        if (window.innerWidth >= 1024) {
          clearInlineDragStyles();
          const ov2 = document.getElementById('sidebar-overlay');
          if (ov2) { ov2.classList.remove('is-overlay-open'); ov2.classList.add('hidden'); }
          document.documentElement.classList.remove('menu-drawer-open');
        }
      }, { passive: true });

      window.addEventListener('popstate', () => {
        if (document.documentElement.classList.contains('menu-drawer-open')) resetOverlays();
      }, { passive: true });

      document.addEventListener('fullscreenchange', () => {
        resetOverlays();
      }, { passive: true });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  })();
  
;
/* id="palla-v33-chrome-controller-js" */

  (function () {
    'use strict';

    const root = document.documentElement;

    /* ---- A. Unified Active Scroller Detector (window OR nested scroll container) ---- */
    function resolveScrollRoot() {
      const vf = document.getElementById('view-formulas');
      let node = vf;
      while (node && node !== document.body && node !== document.documentElement) {
        try {
          const cs = getComputedStyle(node);
          if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
            return node;
          }
        } catch (e) {}
        node = node.parentElement;
      }
      return window;
    }

    function getScrollMetrics(el) {
      if (!el || el === window) {
        const docEl = document.scrollingElement || root;
        return {
          scrollTop: window.scrollY || docEl.scrollTop || 0,
          scrollHeight: docEl.scrollHeight || 0,
          clientHeight: window.innerHeight || docEl.clientHeight || 0,
          isWindow: true
        };
      }
      return {
        scrollTop: el.scrollTop || 0,
        scrollHeight: el.scrollHeight || 0,
        clientHeight: el.clientHeight || 0,
        isWindow: false
      };
    }
    window.PallaScrollAdapter = { resolveScrollRoot, getScrollMetrics };

    /* ---- B. Top-Level Body Portals (immune to ancestor overflow clip) ---- */
    let portaled = false;
    function ensurePortaled() {
      let stack = document.getElementById('formula-chrome-stack');
      if (!stack) {
        stack = document.createElement('div');
        stack.id = 'formula-chrome-stack';
        stack.setAttribute('aria-label', 'সূত্র নেভিগেশন ও টেবিল হেডার');
        document.body.appendChild(stack);
      } else if (stack.parentNode !== document.body) {
        document.body.appendChild(stack);
      }
      const fsBarEl = document.getElementById('formula-fs-bar');
      const chipBar = document.getElementById('formula-docked-jump-header');
      const tblBar = document.getElementById('formula-table-sticky-hdr');
      const shield = document.getElementById('immersive-fs-top-shield');
      const track = document.getElementById('formula-topic-jump-track');
      const fsTitle = document.getElementById('formula-fs-title');
      if (!portaled) {
        if (shield && shield.parentNode !== stack) stack.appendChild(shield);
        if (fsBarEl && fsBarEl.parentNode !== stack) stack.appendChild(fsBarEl);
        if (chipBar && chipBar.parentNode !== stack) stack.appendChild(chipBar);
        if (tblBar && tblBar.parentNode !== stack) stack.appendChild(tblBar);
        if (chipBar || tblBar || fsBarEl) portaled = true;
      }
      // Unified bar: re-parent single live #formula-fs-breadcrumb into #formula-fs-title (FS) or #fdjh-bc-slot (Normal / Immersive-FS)
      const isFsNow = root.classList.contains('formula-fullscreen-mode');
      const bcSlot = document.getElementById('fdjh-bc-slot');
      if (window.PallaBreadcrumb && typeof window.PallaBreadcrumb.ensureMounted === 'function') {
        if (isFsNow && fsTitle) window.PallaBreadcrumb.ensureMounted(fsTitle);
        else if (!isFsNow && bcSlot) window.PallaBreadcrumb.ensureMounted(bcSlot);
      }
      if (chipBar && !chipBar.__fdjhWired) {
        chipBar.__fdjhWired = true;
        const vt = document.getElementById('fdjh-view-toggle-btn');
        const fo = document.getElementById('fdjh-fs-open-btn');
        const ex = document.getElementById('fdjh-exit-imm-btn');
        if (vt) vt.addEventListener('click', () => {
          const fsVt = document.getElementById('formula-fs-view-toggle');
          if (fsVt) fsVt.click();
        });
        if (fo) fo.addEventListener('click', () => {
          const fsBtn = document.getElementById('formula-fullscreen-btn');
          if (fsBtn) fsBtn.click();
        });
        if (ex) ex.addEventListener('click', () => {
          const pill = document.getElementById('fs-exit-fullscreen-btn');
          if (pill) pill.click();
          else if (typeof toggleFullscreenMode === 'function') toggleFullscreenMode();
        });
      }
      const vtLbl = document.getElementById('fdjh-view-toggle-btn');
      const fsVtSrc = document.getElementById('formula-fs-view-toggle');
      if (vtLbl && fsVtSrc && fsVtSrc.textContent) vtLbl.textContent = fsVtSrc.textContent.trim();
      return { stack, fsBarEl, chipBar, tblBar, shield, track };
    }

    function isFormulaOpen() {
      const vf = document.getElementById('view-formulas');
      return Boolean(vf && !vf.classList.contains('hidden'));
    }

    function isShownEl(el) {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    }

    /* ---- C. Single State Machine (DOWN = SHOW, UP = HIDE; ZERO pinned override!) ---- */
    window.PallaChromeConfig = window.PallaChromeConfig || {
      sensitivity: 1.0,
      deadzonePx: 0,
      settleDelayMs: 260,
      snapRatio: 0.45
    };
    const st = {
      chromeVisible: false,
      tblVisible: false,
      lastY: 0,
      downAccum: 0,
      upAccum: 0,
      scroller: window,
      rafId: 0,
      gestTimer: 0,
      activeBlock: null,
      activeTableScroll: null,
      lastSig: '',
      cachedTopOffset: 0,
      cachedChipH: 36,
      cachedTblH: 34,
      geomRaf: 0,
      resizing: null
    };

    function setGesturing(on) {
      clearTimeout(st.gestTimer);
      if (on) {
        root.setAttribute('data-gesturing', 'true');
        if (window.__pallaMarkInteract) window.__pallaMarkInteract(true);
      } else {
        st.gestTimer = setTimeout(() => {
          root.removeAttribute('data-gesturing');
          if (window.__pallaMarkInteract) window.__pallaMarkInteract(false);
        }, 160);
      }
    }

    function measureGeometryNow() {
      st.geomRaf = 0;
      const { stack, chipBar, tblBar, shield: shEl } = ensurePortaled();
      const vw = window.innerWidth || root.clientWidth || 360;
      const isFormulaFs = root.classList.contains('formula-fullscreen-mode');
      const isImmersiveFs = root.classList.contains('immersive-fullscreen') && !root.classList.contains('in-battle-active');
      const fsBar = document.getElementById('formula-fs-bar');
      const mobHdr = document.getElementById('mobile-top-header');
      const expBtn = document.getElementById('desktop-expand-sidebar-btn');
      const fsPill = document.getElementById('fullscreen-home-pill');
      const hero = document.getElementById('formula-hero-header');
      const filterCard = document.getElementById('formula-filter-card');

      let topOffset = 0;
      let stackTop = 0;
      let topPad = 0;
      let leftOffset = 0;
      let padL = 8;
      let padR = 8;
      let noTopHdr = false;

      if (isFormulaFs) {
        const fsH = (fsBar && fsBar.offsetHeight > 0) ? Math.round(fsBar.offsetHeight) : 46;
        stackTop = 0;
        topOffset = fsH;
        leftOffset = 0;
        root.style.setProperty('--fs-bar-h', fsH + 'px');
      } else {
        root.style.setProperty('--fs-bar-h', '0px');
        if (vw >= 1024) {
          const sb = document.getElementById('sidebar');
          if (sb && !sb.classList.contains('pc-collapsed') && isShownEl(sb)) {
            const sr = sb.getBoundingClientRect();
            if (sr.right > 20 && sr.left >= -2) leftOffset = Math.round(sr.right);
          }
        }
        if (isImmersiveFs) {
          stackTop = 0;
          const pillShown = isShownEl(fsPill);
          if (vw < 1024 && pillShown) {
            const pr = fsPill.getBoundingClientRect();
            topPad = Math.max(0, Math.round(pr.bottom + 4));
            topOffset = 0;
            noTopHdr = true;
          } else {
            topPad = 0;
            topOffset = 0;
            noTopHdr = true;
            if (leftOffset === 0 && vw >= 1024 && isShownEl(expBtn)) {
              const er = expBtn.getBoundingClientRect();
              padL = Math.max(42, Math.ceil(er.right + 8));
            }
          }
        } else {
          if (vw < 1024) {
            if (isShownEl(mobHdr)) {
              const hr = mobHdr.getBoundingClientRect();
              topOffset = Math.max(0, Math.round(hr.bottom > 0 ? hr.bottom : hr.height));
            } else {
              noTopHdr = true;
            }
          } else if (leftOffset === 0 && isShownEl(expBtn)) {
            const er = expBtn.getBoundingClientRect();
            padL = Math.max(48, Math.ceil(er.right + 8));
          }
        }
      }

      if (noTopHdr) root.setAttribute('data-no-top-hdr', '1');
      else root.removeAttribute('data-no-top-hdr');

      const heroHidden = !hero || !isShownEl(hero);
      const filterHidden = !filterCard || !isShownEl(filterCard);
      root.classList.toggle('formula-chrome-collapsed', isFormulaOpen() && heroHidden && filterHidden);

      if (!isImmersiveFs) stackTop = topOffset;
      st.cachedTopOffset = topOffset;
      st.cachedStackTop = stackTop;
      st.cachedLeftOffset = leftOffset;
      st.cachedTopPad = topPad;
      st.cachedIsFs = isFormulaFs;
      st.cachedIsImmFs = isImmersiveFs;
      st.els = { stack, chipBar, tblBar };
      root.style.setProperty('--fcs-top', stackTop + 'px');
      root.style.setProperty('--fcs-left', leftOffset + 'px');
      root.style.setProperty('--sidebar-w', leftOffset + 'px');
      root.setAttribute('data-formulas-open', isFormulaOpen() ? '1' : '0');
      root.style.setProperty('--fcs-top-pad', isImmersiveFs && topPad > 0 ? topPad + 'px' : 'env(safe-area-inset-top, 0px)');
      root.style.setProperty('--active-header-h', topOffset + 'px');
      root.style.setProperty('--active-top-offset', topOffset + 'px');
      root.style.setProperty('--mobile-header-h', (vw < 1024 ? topOffset : 0) + 'px');
      root.style.setProperty('--jumper-top', topOffset + 'px');

      const openNow = isFormulaOpen();
      if (stack) {
        stack.classList.toggle('hidden', !openNow);
      }
      if (shEl) {
        shEl.classList.toggle('hidden', !(isImmersiveFs && openNow));
      }
      if (chipBar) {
        const expDocked = !isFormulaFs && vw >= 1024 && leftOffset === 0 && isShownEl(expBtn);
        chipBar.classList.toggle('has-docked-menu-btn', expDocked);
        chipBar.style.setProperty('--fdjh-pad-l', padL + 'px');
        chipBar.style.setProperty('--fdjh-pad-r', padR + 'px');
        const ch = chipBar.offsetHeight;
        if (ch > 0) st.cachedChipH = Math.round(ch);
      }
      root.style.setProperty('--chip-bar-h', (st.cachedChipH || 34) + 'px');
      if (tblBar && !tblBar.classList.contains('hidden') && tblBar.offsetHeight > 0) {
        st.cachedTblH = Math.round(tblBar.offsetHeight);
      }
      const fsBarH = (isFormulaFs && fsBar && fsBar.offsetHeight > 0) ? Math.round(fsBar.offsetHeight) : 0;
      const stackH = stack && openNow ? Math.max(isFormulaFs ? fsBarH : (st.cachedChipH || 34), Math.round(stack.offsetHeight)) : (st.cachedChipH || 34);
      st.cachedStackH = stackH;
      st.cachedFsBarH = fsBarH;
      const sm = getScrollMetrics(st.scroller);
      st.cachedMaxScrollY = Math.max(0, (sm.scrollHeight || 0) - (sm.clientHeight || 0));
      root.style.setProperty('--chrome-stack-h', (isFormulaFs && openNow ? (fsBarH || 46) : 0) + 'px');
      const ribbonH = (st.chromeVisible && openNow) ? (isFormulaFs ? fsBarH : st.cachedChipH) : 0;
      root.style.setProperty('--jump-header-h', ribbonH + 'px');
      root.style.setProperty('--jump-ribbon-h', ribbonH + 'px');
    }

    function syncGeometry() {
      if (window.__pallaIsScrolling || root.classList.contains('is-scrolling') || root.getAttribute('data-gesturing') === 'true') {
        if (!st.geomRaf) {
          st.geomRaf = requestAnimationFrame(() => { st.geomRaf = 0; });
        }
        return;
      }
      if (!st.geomRaf) st.geomRaf = requestAnimationFrame(measureGeometryNow);
    }
    window.__pallaUpdateJumpBarTop = syncGeometry;

    function applyChromeVisibility(showChips, showTbl) {
      const { stack, chipBar, tblBar } = ensurePortaled();
      const open = isFormulaOpen();
      if (!open) { showChips = false; showTbl = false; }
      if (!st.activeBlock) showTbl = false;

      st.chromeVisible = showChips;
      st.tblVisible = showTbl;

      if (tblBar) {
        tblBar.classList.toggle('hidden', !open || !st.activeBlock || !showTbl);
        tblBar.classList.toggle('ftsh-visible', showTbl);
      }
      if (chipBar) {
        chipBar.classList.toggle('fdjh-visible', showChips);
      }
      const isFsNow = root.classList.contains('formula-fullscreen-mode');
      const rowH = isFsNow ? (st.cachedFsBarH || 46) : (st.cachedChipH || 34);
      const T = showTbl ? (st.cachedTblH || 34) : 0;
      const topPad = (root.classList.contains('immersive-fullscreen') && !isFsNow) ? (st.cachedTopPad || 0) : 0;
      const stackH = Math.max(rowH, topPad + rowH + T);
      st.cachedStackH = stackH;
      // 1:1 offsetPx convention: 0 = fully visible, stackH = fully hidden above top edge
      st.offsetPx = showChips ? 0 : stackH;
      st.pullPx = showChips ? stackH : 0;

      if (stack) {
        stack.classList.toggle('hidden', !open);
        stack.classList.remove('fcs-pe-none');
        stack.style.transition = 'none';
        stack.style.setProperty('--chrome-offset-px', st.offsetPx + 'px');
        stack.style.transform = `translate3d(0, ${-st.offsetPx}px, 0)`;
        stack.style.opacity = '1';
        stack.classList.toggle('fcs-visible', showChips);
        st.lastHideTbl = undefined;
        st.lastVisTbl = undefined;
        st.lastVisChip = undefined;
        st.lastAppliedOffset = st.offsetPx;
        st.lastPeNone = undefined;
        st.lastStackVis = showChips;
        st.lastStackTrans = 'none';
      }
      const ribbonH = showChips ? rowH : 0;
      root.style.setProperty('--palla-bar-vis-h', ribbonH + 'px');
      root.style.setProperty('--jump-header-h', ribbonH + 'px');
      root.style.setProperty('--jump-ribbon-h', ribbonH + 'px');
    }

    /* ---- D. Synced Customizable Table Column Header Bar (Widths + 14px Resizers + Hide/Restore) ---- */
    function hasHiddenColumns() {
      try {
        if (typeof FORMULA_COL_KEYS !== 'undefined' && typeof state !== 'undefined' && state.formulaCols) {
          return FORMULA_COL_KEYS.some((k) => state.formulaCols[k]?.visible === false);
        }
      } catch (e) {}
      return false;
    }

    function syncColumnsFromBlock(block) {
      const { tblBar } = ensurePortaled();
      const inner = document.getElementById('ftsh-inner');
      const mask = document.getElementById('ftsh-scroll-mask');
      const restoreBtn = document.getElementById('ftsh-restore-cols-btn');
      if (!tblBar || !inner || !mask || !block) return;
      const tbl = block.querySelector('.formula-book-table');
      const scrollWrap = block.querySelector('.formula-table-scroll');
      if (!tbl || !scrollWrap) {
        st.activeBlock = null;
        applyChromeVisibility(st.chromeVisible, false);
        return;
      }
      const ths = Array.from(tbl.querySelectorAll('thead th'));
      if (!ths.length) return;
      const thRects = ths.map((th) => th.getBoundingClientRect());
      // Skip measuring zero-width hidden/unlaid-out tables
      if (!thRects[0] || thRects[thRects.length - 1].right - thRects[0].left < 60) return;

      const mRect = mask.getBoundingClientRect();
      const scL = scrollWrap.scrollLeft || 0;
      // Exact fractional X where col 0 begins inside #ftsh-scroll-mask when scrollLeft === 0
      const baseOffsetX = (thRects[0].left - mRect.left) + scL;
      st.activeTblBaseOffsetX = baseOffsetX;
      // Keep mask.scrollLeft at 0 so GPU translate3d is the single source of horizontal sync (zero double-scroll!)
      if (mask.scrollLeft !== 0) mask.scrollLeft = 0;

      // Exact border-to-border widths (adjacent left edges prevent cumulative rounding drift!)
      const widths = thRects.map((r, i) => {
        const nextL = (i < thRects.length - 1) ? thRects[i + 1].left : r.right;
        return Math.max(24, nextL - r.left);
      });
      const keys = ths.map((th) => th.dataset.colKey || '');
      const labels = ths.map((th) => {
        const inn = th.querySelector('.th-inner');
        return (inn ? inn.textContent : th.textContent || '').replace(/×/g, '').trim();
      });
      const structSig = keys.join('|') + '::' + labels.join('|');
      const geomSig = structSig + '::' + baseOffsetX.toFixed(1) + '::' + widths.map((w) => w.toFixed(1)).join(',');
      if (geomSig !== st.lastSig) {
        const needRebuild = structSig !== st.lastStructSig || inner.children.length !== labels.length;
        st.lastSig = geomSig;
        st.lastStructSig = structSig;
        if (needRebuild) {
          const frag = document.createDocumentFragment();
          labels.forEach((lbl, i) => {
            const key = keys[i];
            const cell = document.createElement('div');
            cell.className = 'ftsh-cell';
            cell.dataset.colKey = key;
            cell.style.width = widths[i].toFixed(2) + 'px';

            const span = document.createElement('span');
            span.className = 'ftsh-lbl';
            span.textContent = lbl;
            cell.appendChild(span);

            if (key) {
              const hideBtn = document.createElement('button');
              hideBtn.type = 'button';
              hideBtn.className = 'ftsh-hide-btn';
              hideBtn.dataset.ftshHide = key;
              hideBtn.title = lbl + ' কলাম লুকাও';
              hideBtn.setAttribute('aria-label', lbl + ' কলাম লুকাও');
              hideBtn.textContent = '×';
              cell.appendChild(hideBtn);
            }

            if (i < labels.length - 1 && key && keys[i + 1]) {
              const resizer = document.createElement('div');
              resizer.className = 'ftsh-resizer';
              resizer.dataset.ftshResize = key;
              resizer.dataset.ftshRight = keys[i + 1];
              resizer.title = 'কলামের প্রস্থ বদলাও';
              cell.appendChild(resizer);
            }
            frag.appendChild(cell);
          });
          inner.innerHTML = '';
          inner.appendChild(frag);
        } else {
          // Fast in-place width update (zero DOM recreation!)
          for (let i = 0; i < widths.length; i++) {
            const cell = inner.children[i];
            if (cell) cell.style.width = widths[i].toFixed(2) + 'px';
          }
        }
      }

      if (restoreBtn) {
        restoreBtn.classList.toggle('hidden', !hasHiddenColumns());
      }

      if (st.activeTableScroll !== scrollWrap) {
        st.activeTableScroll = scrollWrap;
      }
      onHorizScroll(scrollWrap);
    }

    function onHorizScroll(targetWrap) {
      const inner = document.getElementById('ftsh-inner');
      const sw = targetWrap && targetWrap.scrollLeft !== undefined ? targetWrap : st.activeTableScroll;
      if (!inner || !sw) return;
      const mask = document.getElementById('ftsh-scroll-mask');
      if (mask && mask.scrollLeft !== 0) mask.scrollLeft = 0;
      const x = (st.activeTblBaseOffsetX || 0) - (sw.scrollLeft || 0);
      inner.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    }

    // Single capture-phase horizontal scroll listener catches EVERY .formula-table-scroll immediately (zero lag / frozen header!)
    let anyHorizBound = false;
    let lastTouchSw = null;
    function bindGlobalHorizSync() {
      if (anyHorizBound) return;
      anyHorizBound = true;
      const vf = document.getElementById('view-formulas') || document;
      vf.addEventListener('scroll', (e) => {
        const t = e.target;
        if (!t || !t.classList || !t.classList.contains('formula-table-scroll')) return;
        const inner = document.getElementById('ftsh-inner');
        if (!inner) return;
        const blk = t.closest('.formula-topic-block');
        if (blk && blk !== st.activeBlock) {
          st.activeBlock = blk;
          st.activeTableScroll = t;
          st.lastSig = '';
          syncColumnsFromBlock(blk);
          return;
        }
        st.activeTableScroll = t;
        onHorizScroll(t);
      }, { passive: true, capture: true });

      // Instant frame-level tracking while a thumb drags horizontally inside a formula table on mobile
      vf.addEventListener('touchstart', (e) => {
        const t = e.target && e.target.closest ? e.target.closest('.formula-table-scroll') : null;
        lastTouchSw = t || null;
        if (t) {
          const blk = t.closest('.formula-topic-block');
          if (blk && blk !== st.activeBlock) {
            st.activeBlock = blk;
            st.activeTableScroll = t;
            st.lastSig = '';
            syncColumnsFromBlock(blk);
          } else {
            st.activeTableScroll = t;
          }
        }
      }, { passive: true });
      vf.addEventListener('touchmove', () => {
        if (!lastTouchSw) return;
        onHorizScroll(lastTouchSw);
      }, { passive: true });
      const clrTouchSw = () => { lastTouchSw = null; };
      window.addEventListener('touchend', clrTouchSw, { passive: true });
      window.addEventListener('touchcancel', clrTouchSw, { passive: true });
    }

    function rebuildBlockCache() {
      const grid = document.getElementById('formula-list-grid');
      if (!grid || !isFormulaOpen()) { st.blockCache = []; return; }
      const sc = st.scroller;
      const baseScroll = (!sc || sc === window) ? (window.pageYOffset || root.scrollTop || 0) : (sc.scrollTop || 0);
      const srTop = (!sc || sc === window) ? 0 : sc.getBoundingClientRect().top;
      const blocks = grid.querySelectorAll('.formula-topic-block');
      const next = [];
      blocks.forEach((b, idx) => {
        const hasTable = Boolean(b.querySelector('.formula-book-table'));
        const r = b.getBoundingClientRect();
        next.push({
          el: b,
          key: b.dataset.topicKey || '',
          idx,
          hasTable,
          top: (r.top - srTop) + baseScroll,
          bottom: (r.bottom - srTop) + baseScroll
        });
      });
      st.blockCache = next;
    }

    function pickActiveTableBlockFromCache(rawY) {
      const cache = st.blockCache || [];
      if (!cache.length) return null;
      const isFsNow = root.classList.contains('formula-fullscreen-mode');
      const rowH = isFsNow ? (st.cachedFsBarH || 46) : (st.cachedChipH || 36);
      const probeY = rawY + (isFsNow ? 0 : (st.cachedTopOffset || 0)) + rowH + 10;
      for (let i = 0; i < cache.length; i++) {
        const c = cache[i];
        if (!c.hasTable) continue;
        // Skip sticking tblBar over the very top of block 0 (avoids double header & -34px overlap)
        if (c.idx === 0 && rawY <= 6) return null;
        if (c.top <= probeY && c.bottom > probeY + 42) return c.el;
      }
      return null;
    }

    function pickActiveTableBlock() {
      const grid = document.getElementById('formula-list-grid');
      if (!grid || !isFormulaOpen()) return null;
      const blocks = grid.querySelectorAll('.formula-topic-block');
      const probeY = (root.classList.contains('formula-fullscreen-mode') ? 0 : st.cachedTopOffset) + st.cachedChipH + 14;
      for (let idx = 0; idx < blocks.length; idx++) {
        const b = blocks[idx];
        if (!b.querySelector('.formula-book-table')) continue;
        const r = b.getBoundingClientRect();
        if (idx === 0 && (window.pageYOffset || 0) <= 6) return null;
        if (r.top <= probeY && r.bottom > probeY + 42) return b;
      }
      return null;
    }

    function scheduleIdleBlockSync() {
      clearTimeout(st.idleSyncTimer);
      st.idleSyncTimer = setTimeout(() => {
        st.idleSyncTimer = 0;
        if (!isFormulaOpen() || st.isProgrammaticJump || st.resizing) return;
        rebuildBlockCache();
        const sm = getScrollMetrics(st.scroller);
        st.cachedMaxScrollY = Math.max(0, (sm.scrollHeight || 0) - (sm.clientHeight || 0));
        const blk = pickActiveTableBlockFromCache(sm.scrollTop || 0);
        if (blk && blk !== st.activeBlock) {
          st.activeBlock = blk;
          st.lastSig = '';
          syncColumnsFromBlock(blk);
        } else if (blk && blk === st.activeBlock && st.tblVisible) {
          syncColumnsFromBlock(blk);
        } else if (!blk && st.activeBlock) {
          st.activeBlock = null;
        }
        if (st.pendingRoSync) {
          st.pendingRoSync = false;
          measureGeometryNow();
        }
      }, 150);
    }

    /* ---- E. Strict Direction-Aware Scroll Step (ZERO getBoundingClientRect() in scroll/touchmove!) ---- */
    let scrollingFlag = false;
    function markScrollingActive() {
      if (!scrollingFlag) {
        scrollingFlag = true;
        window.__pallaIsScrolling = true;
        if (window.__pallaMarkInteract) window.__pallaMarkInteract(true);
      }
      clearTimeout(st.scrollingTimer);
      st.scrollingTimer = setTimeout(() => {
        scrollingFlag = false;
        window.__pallaIsScrolling = false;
        if (window.__pallaMarkInteract) window.__pallaMarkInteract(false);
        scheduleIdleBlockSync();
      }, 120);
    }

    function cancelSettle() {
      if (st.settleTimer) {
        clearTimeout(st.settleTimer);
        st.settleTimer = 0;
      }
    }

    function scheduleSettle() {
      cancelSettle();
      if (st.isTouchActive) return;
      const cfg = window.PallaChromeConfig || { settleDelayMs: 260, snapRatio: 0.45 };
      st.settleTimer = setTimeout(() => {
        st.settleTimer = 0;
        if (st.isTouchActive || !isFormulaOpen()) return;
        const maxHide = st.cachedStackH || 46;
        if (st.offsetPx <= 0.5 || st.offsetPx >= maxHide - 0.5) return;
        const ratio = st.offsetPx / Math.max(1, maxHide);
        const target = ratio >= (cfg.snapRatio ?? 0.45) ? maxHide : 0;
        const { stack } = ensurePortaled();
        st.offsetPx = target;
        if (stack) {
          const reduced = root.classList.contains('shanto-mode') ||
            (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          stack.style.transition = reduced ? 'none' : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)';
          stack.style.setProperty('--chrome-offset-px', target + 'px');
          stack.style.transform = `translate3d(0, ${-target}px, 0)`;
          const isFullyHidden = target >= maxHide - 1;
          stack.classList.toggle('fcs-pe-none', isFullyHidden);
          st.lastPeNone = isFullyHidden;
          st.lastAppliedOffset = target;
          st.lastStackTrans = reduced ? 'none' : 'ease';
        }
      }, cfg.settleDelayMs ?? 260);
    }

    function readRawScrollY(sc) {
      if (!sc || sc === window) return window.scrollY;
      return sc.scrollTop || 0;
    }

    function stepFrame() {
      st.rafId = 0;
      if (!isFormulaOpen()) {
        st.activeBlock = null;
        applyChromeVisibility(false, false);
        return;
      }
      if (st.isProgrammaticJump) return;

      const { stack, chipBar, tblBar } = st.els || ensurePortaled();
      const rawY = readRawScrollY(st.scroller);
      // Ignore only negative iOS rubber-band overscroll (never stall on stale maxScrollY!)
      if (rawY < 0) return;

      const dyRaw = rawY - (typeof st.lastY === 'number' ? st.lastY : rawY);
      st.lastY = rawY;

      const isFsNow = st.cachedIsFs !== undefined ? st.cachedIsFs : root.classList.contains('formula-fullscreen-mode');
      const rowH = isFsNow ? (st.cachedFsBarH || 46) : (st.cachedChipH || 40);

      // Track the ACTUAL .formula-book-table currently scrolled under #formula-chrome-stack (from cached bounds — zero scroll reflow!)
      let hasTbl = false;
      if (!st.blockCache || !st.blockCache.length) rebuildBlockCache();
      let blk = pickActiveTableBlockFromCache(rawY);
      if (!blk && rawY > 140) {
        // Fallback: last cached table block whose top is above probeY
        const probeY = rawY + (isFsNow ? 0 : (st.cachedTopOffset || 0)) + rowH + 12;
        const cache = st.blockCache || [];
        for (let i = cache.length - 1; i >= 0; i--) {
          if (cache[i].hasTable && cache[i].top <= probeY) { blk = cache[i].el; break; }
        }
        if (!blk) {
          const vf = document.getElementById('view-formulas');
          const firstTbl = vf ? vf.querySelector('.formula-book-table') : null;
          blk = firstTbl ? firstTbl.closest('.formula-topic-block') : null;
        }
      }
      const zoomState = window.PallaZoomEngine ? window.PallaZoomEngine.state() : null;
      const isZoomLocked = Boolean(zoomState && (zoomState.pinching || zoomState.scale > 1.02));

      if (blk && tblBar) {
        hasTbl = true;
        if (blk !== st.activeBlock) {
          st.activeBlock = blk;
          st.lastSig = '';
          st.pendingTblSync = true;
        }
      } else {
        st.activeBlock = null;
      }

      // Clean, rock-solid auto-hide: BOTH Row 1 + Synced Table Header glide UP/DOWN TOGETHER as ONE stack!
      if (window.Scrollinger) {
        st.chromeVisible = !root.classList.contains('scroll-jump');
      } else if (isZoomLocked || rawY <= 16) {
        st.chromeVisible = true;
        st.downAccum = 0;
        st.upAccum = 0;
      } else if (dyRaw > 0) {
        st.downAccum = (st.downAccum || 0) + dyRaw;
        st.upAccum = 0;
        if (st.downAccum > 14 && rawY > 56) st.chromeVisible = false;
      } else if (dyRaw < 0) {
        st.upAccum = (st.upAccum || 0) + (-dyRaw);
        st.downAccum = 0;
        if (st.upAccum > 8) st.chromeVisible = true;
      }

      const visible = Boolean(st.chromeVisible);
      const showTblNow = hasTbl && rawY > 140;
      st.tblVisible = showTblNow && visible;
      const tblH = showTblNow ? (st.cachedTblH || 34) : 0;
      const totalH = rowH + tblH;
      st.offsetPx = visible ? 0 : (totalH + 8);

      const keySig = `${visible ? 1 : 0}_${showTblNow ? 1 : 0}_${tblH}`;
      if (keySig !== st.lastAppliedOffset) {
        st.lastAppliedOffset = keySig;
        if (tblBar) {
          tblBar.classList.toggle('hidden', !showTblNow);
          tblBar.classList.toggle('ftsh-visible', showTblNow && visible);
        }
        if (chipBar && !isFsNow && st.lastVisChip !== visible) {
          st.lastVisChip = visible;
          chipBar.classList.toggle('fdjh-visible', visible);
        }
        if (stack) {
          stack.classList.add('fcs-auto-anim');
          stack.classList.toggle('fcs-pe-none', !visible);
          stack.classList.toggle('fcs-visible', visible);
          stack.style.transform = visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, -108%, 0)';
        }
        root.style.setProperty('--palla-bar-vis-h', visible ? `${totalH}px` : '0px');
        root.style.setProperty('--jump-header-h', visible ? `${rowH}px` : '0px');
        root.style.setProperty('--jump-ribbon-h', visible ? `${rowH}px` : '0px');
      }
      // Re-measure column divider positions ONLY when active block changed and bar is visible (zero thrash per scroll tick!)
      if (st.pendingTblSync && showTblNow && st.activeBlock) {
        st.pendingTblSync = false;
        try { syncColumnsFromBlock(st.activeBlock); } catch (e) {}
      }
    }

    function cancelProgrammaticJump() {
      if (st.jumpRafId) { cancelAnimationFrame(st.jumpRafId); st.jumpRafId = 0; }
      if (Array.isArray(st.jumpTimers)) {
        st.jumpTimers.forEach((id) => clearTimeout(id));
        st.jumpTimers = [];
      }
      if (st.jumpCheckTimer) { clearTimeout(st.jumpCheckTimer); st.jumpCheckTimer = 0; }
      if (st.isProgrammaticJump) {
        st.isProgrammaticJump = false;
        if (window.__pallaUnlockScrollSpy) window.__pallaUnlockScrollSpy();
      }
    }

    function onActiveScroll() {
      cancelSettle();
      markScrollingActive();
      if (!st.rafId) st.rafId = requestAnimationFrame(stepFrame);
    }

    function onGestureStart() {
      st.isTouchActive = true;
      cancelSettle();
      cancelProgrammaticJump();
    }

    function onGestureMove() {
      cancelSettle();
      markScrollingActive();
    }

    function onGestureEnd() {
      st.isTouchActive = false;
      scheduleSettle();
    }

    function onWheelPassive() {
      cancelSettle();
      cancelProgrammaticJump();
      markScrollingActive();
    }

    let globalGestBound = false;
    function bindScroller() {
      if (scrollingFlag) return;
      const next = resolveScrollRoot();
      if (st.scroller !== next) {
        try { st.scroller.removeEventListener('scroll', onActiveScroll); } catch (e) {}
        st.scroller = next;
        st.lastY = readRawScrollY(next);
      }
      try { st.scroller.addEventListener('scroll', onActiveScroll, { passive: true }); } catch (e) {}
      if (!globalGestBound) {
        globalGestBound = true;
        window.addEventListener('wheel', onWheelPassive, { passive: true });
        window.addEventListener('touchstart', onGestureStart, { passive: true });
        window.addEventListener('touchmove', onGestureMove, { passive: true });
        window.addEventListener('touchend', onGestureEnd, { passive: true });
        window.addEventListener('touchcancel', onGestureEnd, { passive: true });
        const clearStuckFlags = () => {
          scrollingFlag = false;
          root.classList.remove('is-scrolling');
          root.removeAttribute('data-gesturing');
          if (window.__pallaMarkInteract) window.__pallaMarkInteract(false);
          const sEl = st.els && st.els.stack;
          if (sEl && (st.offsetPx || 0) < (st.cachedStackH || 46) - 1) {
            sEl.classList.remove('fcs-pe-none');
            st.lastPeNone = false;
          }
        };
        window.addEventListener('pointerup', clearStuckFlags, { passive: true });
        window.addEventListener('blur', clearStuckFlags, { passive: true });
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') clearStuckFlags();
        }, { passive: true });
        window.addEventListener('pointerdown', (e) => {
          cancelSettle();
          if (!(e.target && e.target.closest && e.target.closest('#formula-topic-jump-track .ftjb-chip'))) {
            cancelProgrammaticJump();
          }
        }, { passive: true });
        window.addEventListener('keydown', (e) => {
          if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
            cancelProgrammaticJump();
          }
        }, { passive: true });
      }
    }

    function scrollActiveTo(topPx) {
      const sm = getScrollMetrics(st.scroller);
      const maxY = Math.max(0, (sm.scrollHeight || 0) - (sm.clientHeight || 0));
      const target = Math.max(0, Math.min(maxY, topPx));
      if (st.scroller === window) window.scrollTo({ top: target, behavior: 'auto' });
      else st.scroller.scrollTop = target;
      return target;
    }

    function computeTargetScrollY(targetEl, clearance) {
      const sm = getScrollMetrics(st.scroller);
      if (st.scroller === window) {
        return targetEl.getBoundingClientRect().top + (sm.scrollTop || 0) - clearance;
      }
      const sr = st.scroller.getBoundingClientRect();
      const tr = targetEl.getBoundingClientRect();
      return (sm.scrollTop || 0) + (tr.top - sr.top) - clearance;
    }

    function jumpTo(targetEl, topicKey) {
      if (!targetEl && topicKey && window.PallaFormulaVirtual) {
        targetEl = window.PallaFormulaVirtual.mountTopicByKey(topicKey);
      }
      if (!targetEl) return;
      cancelProgrammaticJump();
      cancelSettle();
      clearTimeout(st.idleSyncTimer);
      bindScroller();
      measureGeometryNow();
      const isFsNow = root.classList.contains('formula-fullscreen-mode');
      const grid = document.getElementById('formula-list-grid');
      const firstBlock = grid ? grid.querySelector('.formula-topic-block') : null;
      const isFirstBlock = Boolean(firstBlock && (targetEl === firstBlock || (topicKey && firstBlock.dataset?.topicKey === topicKey)));
      const blk = (!isFirstBlock && targetEl.querySelector?.('.formula-book-table')) ? targetEl : null;
      st.activeBlock = blk;
      if (blk) { st.lastSig = ''; syncColumnsFromBlock(blk); }
      applyChromeVisibility(true, Boolean(blk));
      const { stack } = ensurePortaled();
      if (stack) stack.classList.remove('fcs-pe-none');

      const reduced = root.classList.contains('shanto-mode') ||
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const key = topicKey || targetEl.dataset?.topicKey || '';
      const rowH = isFsNow ? (st.cachedFsBarH || 46) : (st.cachedChipH || 36);
      const tblH = blk ? (st.cachedTblH || 34) : 0;
      const topOff = isFsNow ? 0 : (st.cachedTopOffset || 0);
      const clearance = topOff + rowH + tblH;

      window.Scrollinger?.holdJump();
      st.isProgrammaticJump = true;
      st.jumpTimers = [];
      if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(reduced ? 750 : 1800, key);

      const resolveTarget = () => {
        if (targetEl && targetEl.isConnected) return targetEl;
        if (key) {
          const esc = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(key) : key.replace(/"/g, '');
          return document.querySelector(`.formula-topic-block[data-topic-key="${esc}"]`);
        }
        return null;
      };

      const postSettleVerify = (isFinal) => {
        const curEl = resolveTarget();
        if (!curEl || st.isTouchActive) {
          cancelProgrammaticJump();
          return;
        }
        const desiredY = Math.max(0, computeTargetScrollY(curEl, clearance));
        const curY = getScrollMetrics(st.scroller).scrollTop;
        const delta = desiredY - curY;
        if (Math.abs(delta) > 2) {
          scrollActiveTo(desiredY);
        }
        st.lastY = getScrollMetrics(st.scroller).scrollTop;
        st.offsetPx = 0;
        applyChromeVisibility(true, Boolean(blk));
        if (isFinal) {
          rebuildBlockCache();
          cancelProgrammaticJump();
        }
      };

      const schedulePostSettlePasses = () => {
        const delays = [90, 280, 600, 950];
        delays.forEach((d, idx) => {
          const tid = setTimeout(() => postSettleVerify(idx === delays.length - 1), d);
          st.jumpTimers.push(tid);
        });
      };

      requestAnimationFrame(() => {
        const startEl = resolveTarget();
        if (!startEl) { cancelProgrammaticJump(); return; }
        const startY = getScrollMetrics(st.scroller).scrollTop;
        const targetY = Math.max(0, computeTargetScrollY(startEl, clearance));
        const delta = targetY - startY;

        if (reduced || Math.abs(delta) < 2) {
          scrollActiveTo(targetY);
          st.lastY = getScrollMetrics(st.scroller).scrollTop;
          schedulePostSettlePasses();
          return;
        }

        const dur = Math.max(320, Math.min(420, 320 + Math.min(100, Math.abs(delta) * 0.04)));
        const t0 = performance.now();
        if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(dur + 750, key);

        const tick = (now) => {
          if (!st.isProgrammaticJump) return;
          const liveEl = resolveTarget();
          if (!liveEl) { cancelProgrammaticJump(); return; }
          const p = Math.max(0, Math.min(1, (now - t0) / dur));
          const eased = 1 - Math.pow(1 - p, 3);
          const curTarget = Math.max(0, computeTargetScrollY(liveEl, clearance));
          scrollActiveTo(startY + (curTarget - startY) * eased);
          st.lastY = getScrollMetrics(st.scroller).scrollTop;
          if (p < 1) {
            st.jumpRafId = requestAnimationFrame(tick);
          } else {
            st.jumpRafId = 0;
            postSettleVerify(false);
            schedulePostSettlePasses();
          }
        };
        st.jumpRafId = requestAnimationFrame(tick);
      });
    }

    function jumpToTopic(topicKey) {
      if (!topicKey) return;
      if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(1800, topicKey);
      if (window.__pallaSetActiveJumpChip) window.__pallaSetActiveJumpChip(topicKey);
      const targetEl = window.PallaFormulaVirtual ? window.PallaFormulaVirtual.mountTopicByKey(topicKey) : null;
      if (targetEl) {
        jumpTo(targetEl, topicKey);
      }
    }
    window.PallaJumpToTopic = jumpToTopic;

    /* ---- F. 14px Column Resize Pointer Events & Hide/Restore Delegation (Independent v92) ---- */
    document.addEventListener('pointerdown', (e) => {
      const handle = e.target && e.target.closest ? e.target.closest('.ftsh-resizer') : null;
      if (!handle || !st.activeBlock) return;
      const tbl = st.activeBlock.querySelector('.formula-book-table');
      if (!tbl) return;
      const leftKey = handle.dataset.ftshResize;
      const leftCell = handle.closest('.ftsh-cell');
      if (!leftKey || !leftCell) return;

      e.preventDefault();
      e.stopPropagation();
      const allThs = Array.from(tbl.querySelectorAll('thead th[data-col-key]'));
      const topicCols = {};
      let startTotalW = 0;
      allThs.forEach((cell) => {
        const ck = cell.dataset.colKey;
        const cw = Math.round(cell.getBoundingClientRect().width);
        if (ck) {
          topicCols[ck] = cw;
          tbl.style.setProperty(`--fcol-${ck}`, `${cw}px`);
          startTotalW += cw;
        }
      });
      const startLeftW = topicCols[leftKey] || Math.max(42, Math.round(leftCell.getBoundingClientRect().width));
      const fallbackMeta = {
        serial:  { min: 58,  max: 140 },
        visual:  { min: 96,  max: 420 },
        latex:   { min: 190, max: 900 },
        vars:    { min: 120, max: 600 },
        unit:    { min: 72,  max: 320 },
        actions: { min: 76,  max: 240 }
      };
      const colMeta = (typeof FORMULA_COL_META !== 'undefined' && FORMULA_COL_META[leftKey]) || fallbackMeta[leftKey];
      const minW = colMeta ? colMeta.min : 42;
      const maxW = Math.max(startLeftW, colMeta ? colMeta.max : 760);
      tbl.dataset.exactW = '1';
      tbl.style.width = startTotalW + 'px';
      const inner = leftCell.closest('.ftsh-inner');
      st.resizing = {
        pointerId: e.pointerId,
        handle,
        tbl,
        inner,
        leftKey,
        leftCell,
        topicCols,
        startX: e.clientX,
        startLeftW,
        startTotalW,
        minW,
        maxW,
        lastLeftW: startLeftW,
        lastTotalW: startTotalW,
        rafId: 0
      };
      handle.classList.add('is-resizing');
      setGesturing(true);
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });

    document.addEventListener('pointermove', (e) => {
      const rs = st.resizing;
      if (!rs || e.pointerId !== rs.pointerId) return;
      const dx = e.clientX - rs.startX;
      const nextL = Math.max(rs.minW, Math.min(rs.maxW, Math.round(rs.startLeftW + dx)));
      const nextTotalW = rs.startTotalW + (nextL - rs.startLeftW);
      rs.lastLeftW = nextL;
      rs.lastTotalW = nextTotalW;
      if (!rs.rafId) {
        rs.rafId = requestAnimationFrame(() => {
          rs.rafId = 0;
          rs.leftCell.style.width = nextL + 'px';
          if (rs.inner) rs.inner.style.width = nextTotalW + 'px';
          rs.tbl.style.setProperty(`--fcol-${rs.leftKey}`, nextL + 'px');
          rs.tbl.style.width = nextTotalW + 'px';
          rs.tbl.dataset.exactW = '1';
        });
      }
    });

    const endResize = (e) => {
      const rs = st.resizing;
      if (!rs || (e && e.pointerId !== rs.pointerId)) return;
      try { rs.handle.releasePointerCapture(rs.pointerId); } catch (err) {}
      rs.handle.classList.remove('is-resizing');
      if (rs.rafId) cancelAnimationFrame(rs.rafId);
      rs.leftCell.style.width = rs.lastLeftW + 'px';
      if (rs.inner) rs.inner.style.width = rs.lastTotalW + 'px';
      rs.tbl.style.setProperty(`--fcol-${rs.leftKey}`, rs.lastLeftW + 'px');
      rs.tbl.style.width = rs.lastTotalW + 'px';
      try {
        const tk = rs.tbl.dataset.topicKey || '';
        if (tk && typeof state !== 'undefined') {
          state.formulaTopicColOverrides = state.formulaTopicColOverrides || {};
          rs.topicCols[rs.leftKey] = rs.lastLeftW;
          state.formulaTopicColOverrides[tk] = { exact: true, cols: rs.topicCols };
          if (typeof saveFormulaPrefs === 'function') saveFormulaPrefs();
        }
      } catch (err) {}
      const blk = st.activeBlock;
      const tbl = rs.tbl;
      st.resizing = null;
      st.lastSig = '';
      setGesturing(false);
      if (typeof renderFormulaQuickColsBar === 'function') {
        try { renderFormulaQuickColsBar(); } catch (err) {}
      }
      if (tbl && typeof fitFormulaEquationsToCells === 'function') {
        try { fitFormulaEquationsToCells(tbl); } catch (err) {}
      }
      if (blk) syncColumnsFromBlock(blk);
    };
    document.addEventListener('pointerup', endResize);
    document.addEventListener('pointercancel', endResize);

    // Hide column & Quick Restore delegation
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const hideBtn = t.closest('.ftsh-hide-btn');
      if (hideBtn) {
        const key = hideBtn.dataset.ftshHide;
        if (!key) return;
        e.stopPropagation();
        if (typeof setFormulaColVisible === 'function') {
          setFormulaColVisible(key, false);
        } else {
          st.activeBlock?.querySelector(`.th-hide-col-btn[data-hide-col="${key}"]`)?.click();
        }
        setTimeout(() => { st.lastSig = ''; syncAll(); }, 40);
        return;
      }
      if (t.closest('#ftsh-restore-cols-btn')) {
        e.stopPropagation();
        if (typeof resetFormulaColsToDefault === 'function') {
          resetFormulaColsToDefault();
        } else {
          document.getElementById('formula-quick-cols-reset-btn')?.click();
        }
        setTimeout(() => { st.lastSig = ''; syncAll(); }, 40);
      }
    });

    /* ---- G. Fullscreen Overflow Menu (⋮) & Proxy Clicks ---- */
    function initFsOverflowMenu() {
      const moreBtn = document.getElementById('formula-fs-more-btn');
      const menu = document.getElementById('formula-fs-more-menu');
      if (!moreBtn || !menu || moreBtn.dataset.v32Bound) return;
      moreBtn.dataset.v32Bound = '1';
      const closeMenu = () => { menu.classList.add('hidden'); moreBtn.setAttribute('aria-expanded', 'false'); };
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!menu.classList.contains('hidden')) closeMenu();
        else { syncGeometry(); menu.classList.remove('hidden'); moreBtn.setAttribute('aria-expanded', 'true'); }
      });
      menu.addEventListener('click', (e) => {
        const item = e.target && e.target.closest ? e.target.closest('[data-proxy-fs]') : null;
        if (!item) return;
        const targetId = item.dataset.proxyFs;
        closeMenu();
        document.getElementById(targetId)?.click();
      });
      document.addEventListener('click', (e) => {
        if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== moreBtn) closeMenu();
      }, { passive: true });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    }

    /* ---- H. Service Worker controllerchange Guard (Single Reload, Zero Loop) ---- */
    function initSwUpdateGuard() {
      if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
      if (window.__pallaSwGuardBound) return;
      window.__pallaSwGuardBound = true;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || window.__pallaSwReloading) return;
        try {
          const last = Number(sessionStorage.getItem('palla_sw_reloaded_at') || 0);
          if (Date.now() - last < 15000) return;
          sessionStorage.setItem('palla_sw_reloaded_at', String(Date.now()));
        } catch (e) {}
        window.__pallaSwReloading = true;
        window.location.reload();
      });
      const checkUpdate = () => {
        navigator.serviceWorker.getRegistration().then((reg) => {
          if (!reg) return;
          if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) nw.postMessage('SKIP_WAITING');
            });
          });
          if (reg.update) reg.update().catch(() => {});
        }).catch(() => {});
      };
      checkUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      }, { passive: true });
    }

    // Do NOT trigger global data-gesturing style recalc on ordinary 1-finger taps/scrolls!
    // (Only 2-finger pinch-zoom and column drag resizers opt into data-gesturing="true".)

    const ro = (typeof ResizeObserver === 'function')
      ? new ResizeObserver(() => {
          if (root.classList.contains('is-scrolling') || st.isProgrammaticJump) {
            st.pendingRoSync = true;
            return;
          }
          if (st.activeBlock && st.tblVisible && !st.resizing) {
            st.lastSig = '';
            syncColumnsFromBlock(st.activeBlock);
          }
          rebuildBlockCache();
          syncGeometry();
        })
      : null;

    let lastMoRootSig = '';
    const getRootLayoutSig = () => (
      (root.classList.contains('formula-fullscreen-mode') ? '1' : '0') +
      (root.classList.contains('immersive-fullscreen') ? '1' : '0') +
      (root.classList.contains('in-battle-active') ? '1' : '0') +
      (root.classList.contains('light-mode') ? '1' : '0') +
      (root.classList.contains('menu-drawer-open') ? '1' : '0')
    );
    let moRaf = 0;
    const mo = new MutationObserver((mutations) => {
      // Ignore pure scroll-state class toggles (is-scrolling / formula-chrome-collapsed) — kills 98% MutationObserver loop!
      let relevant = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.target === root) {
          const nextSig = getRootLayoutSig();
          if (nextSig !== lastMoRootSig) {
            lastMoRootSig = nextSig;
            relevant = true;
          }
        } else {
          relevant = true;
        }
      }
      if (!relevant) return;
      if (scrollingFlag) return;
      if (!moRaf) {
        moRaf = requestAnimationFrame(() => {
          moRaf = 0;
          if (scrollingFlag) return;
          bindScroller();
          syncGeometry();
          if (!isFormulaOpen()) applyChromeVisibility(false, false);
        });
      }
    });

    function syncAll() {
      ensurePortaled();
      bindScroller();
      syncGeometry();
      if (!isFormulaOpen()) {
        st.activeBlock = null;
        applyChromeVisibility(false, false);
      } else if (st.tblVisible && st.activeBlock) {
        syncColumnsFromBlock(st.activeBlock);
      }
    }

    function boot() {
      ensurePortaled();
      bindScroller();
      bindGlobalHorizSync();
      syncGeometry();
      initFsOverflowMenu();
      initSwUpdateGuard();
      const grid = document.getElementById('formula-list-grid');
      if (ro && grid) ro.observe(grid);
      const sbEl = document.getElementById('sidebar');
      if (ro && sbEl) ro.observe(sbEl);
      try {
        lastMoRootSig = getRootLayoutSig();
        mo.observe(root, { attributes: true, attributeFilter: ['class'] });
        ['view-formulas', 'sidebar', 'mobile-top-header', 'formula-fs-bar', 'desktop-expand-sidebar-btn', 'fullscreen-home-pill'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
        });
      } catch (e) {}
      window.addEventListener('resize', () => requestAnimationFrame(syncAll), { passive: true });
      window.addEventListener('orientationchange', () => setTimeout(syncAll, 120), { passive: true });
      document.addEventListener('fullscreenchange', () => setTimeout(syncAll, 60), { passive: true });
    }


    /* ---- Desktop Top-Edge Hover Reveal (clientY <= 48px, 220ms leave grace) ---- */
    st.hoverActive = false;
    let hoverLeaveTimer = 0;
    const fineHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
    if (fineHover && fineHover.matches) {
      document.addEventListener('pointermove', (e) => {
        if (!isFormulaOpen()) return;
        const isAnyFs = root.classList.contains('formula-fullscreen-mode') ||
          (root.classList.contains('immersive-fullscreen') && !root.classList.contains('in-battle-active'));
        if (!isAnyFs) return;
        if (e.clientY <= 48) {
          clearTimeout(hoverLeaveTimer);
          if (!st.hoverActive || !st.chromeVisible) {
            st.hoverActive = true;
            measureGeometryNow();
            const blk = pickActiveTableBlock();
            if (blk) { st.activeBlock = blk; st.lastSig = ''; syncColumnsFromBlock(blk); }
            applyChromeVisibility(true, Boolean(blk));
          }
        } else if (st.hoverActive && e.clientY > 120) {
          clearTimeout(hoverLeaveTimer);
          hoverLeaveTimer = setTimeout(() => {
            st.hoverActive = false;
            const { scrollTop: y } = getScrollMetrics(st.scroller);
            if (y > 16) applyChromeVisibility(false, false);
          }, 220);
        }
      }, { passive: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();

    function inspect() {
      const { chipBar, tblBar } = ensurePortaled();
      const fsBar = document.getElementById('formula-fs-bar');
      const m = getScrollMetrics(st.scroller);
      const rOf = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width) };
      };
      return {
        scroller: m.isWindow ? 'window' : (st.scroller.id || st.scroller.tagName),
        scrollTop: Math.round(m.scrollTop),
        chromeVisible: st.chromeVisible,
        tblVisible: st.tblVisible,
        fsBarRect: rOf(fsBar),
        jumpChipsRect: rOf(chipBar),
        tableHdrRect: rOf(tblBar),
        offsetPx: st.offsetPx,
        isScrolling: Boolean(window.__pallaIsScrolling || root.classList.contains('is-scrolling')),
        chromeTransition: (() => { const s = document.getElementById('formula-chrome-stack'); return s ? s.style.transition : ''; })(),
        chromeOffsetPx: (() => { const s = document.getElementById('formula-chrome-stack'); return s ? s.style.getPropertyValue('--chrome-offset-px') : ''; })(),
        stackRect: (() => { const s = document.getElementById('formula-chrome-stack'); if (!s) return null; const r = s.getBoundingClientRect(); return { top: Math.round(r.top), bot: Math.round(r.bottom), h: Math.round(r.height) }; })(),
        activeTopOffset: getComputedStyle(root).getPropertyValue('--active-top-offset').trim(),
        mobileHeaderH: getComputedStyle(root).getPropertyValue('--mobile-header-h').trim(),
        cols: document.querySelectorAll('#ftsh-inner .ftsh-cell').length,
        resizers: document.querySelectorAll('#ftsh-inner .ftsh-resizer').length,
        hideBtns: document.querySelectorAll('#ftsh-inner .ftsh-hide-btn').length
      };
    }

    const api = {
      sync: syncAll,
      jumpTo,
      jumpToTopic,
      isProgrammaticJump: () => st.isProgrammaticJump,
      cancelJump: cancelProgrammaticJump,
      step: stepFrame,
      reveal: () => {
        measureGeometryNow();
        const blk = pickActiveTableBlock();
        if (blk) { st.activeBlock = blk; st.lastSig = ''; syncColumnsFromBlock(blk); }
        applyChromeVisibility(true, Boolean(blk));
      },
      syncHeader: () => {
        rebuildBlockCache();
        const sm = getScrollMetrics(st.scroller);
        const blk = pickActiveTableBlockFromCache(sm.scrollTop || 0) || st.activeBlock || pickActiveTableBlock();
        if (blk) {
          st.activeBlock = blk;
          st.lastSig = '';
          syncColumnsFromBlock(blk);
        }
      },
      hide: () => applyChromeVisibility(false, false),
      state: inspect,
      inspect
    };
    window.PallaFormulaChromeController = api;
    window.PallaFormulaChrome = api;
    window.PallaJumpHeaderController = api;
    window.PallaJumpBarEngine = api;
    window.PallaStickyTableHdr = api;
  })();
  
;
/* id="palla-v42-breadcrumb-js" */

  (function () {
    'use strict';

    const SUBJ_LBL = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'গণিত' };
    const PAPER_LBL = { '1': '১ম পত্র', '2': '২য় পত্র' };
    const bn = (n) => String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
    const bnPad = (n) => (n && n < 99) ? bn(n).padStart(2, '০') : '';

    const bs = {
      subject: '',
      paper: '',
      chapterKey: '',
      topicId: '',
      topicTitle: '',
      openSeg: '',
      isJumping: false,
      jumpRaf: 0,
      settleTimer: 0
    };

    function getGroups() {
      return (window.PallaFormulaVirtual && typeof window.PallaFormulaVirtual.getGroups === 'function')
        ? (window.PallaFormulaVirtual.getGroups() || [])
        : [];
    }
    function getMountedCount() {
      return (window.PallaFormulaVirtual && typeof window.PallaFormulaVirtual.getMountedCount === 'function')
        ? window.PallaFormulaVirtual.getMountedCount()
        : 0;
    }
    function getSubjects(groups) {
      const seen = [];
      for (const g of groups) { if (g.subject && !seen.includes(g.subject)) seen.push(g.subject); }
      return seen;
    }
    function getPapers(groups, subj) {
      const seen = [];
      for (const g of groups) {
        if ((!subj || g.subject === subj) && g.paper && !seen.includes(g.paper)) seen.push(g.paper);
      }
      return seen.sort();
    }
    function getChapters(groups, subj, paper) {
      return groups.filter((g) => (!subj || g.subject === subj) && (!paper || g.paper === paper));
    }
    function ensureSelectionValid(groups) {
      if (!groups.length) return null;
      let grp = groups.find((g) => g.key === bs.chapterKey) || null;
      if (!grp) {
        const subjs = getSubjects(groups);
        if (!subjs.includes(bs.subject)) bs.subject = subjs[0] || '';
        const papers = getPapers(groups, bs.subject);
        if (!papers.includes(bs.paper)) bs.paper = papers[0] || '';
        const chs = getChapters(groups, bs.subject, bs.paper);
        grp = chs[0] || groups[0];
        bs.chapterKey = grp.key;
        bs.subject = grp.subject;
        bs.paper = grp.paper;
      } else {
        bs.subject = grp.subject;
        bs.paper = grp.paper;
      }
      const items = Array.isArray(grp.items) ? grp.items : [];
      const item = items.find((it) => it.id === bs.topicId) || items[0] || null;
      bs.topicId = item ? item.id : '';
      bs.topicTitle = item ? (item.title || 'সূত্র') : (grp.topic || 'টপিক');
      return { grp, item, items };
    }
    function ensureBarEl(hostEl) {
      const isFs = document.documentElement.classList.contains('formula-fullscreen-mode');
      const host = hostEl || (isFs
        ? document.getElementById('formula-fs-title')
        : (document.getElementById('fdjh-bc-slot') || document.getElementById('formula-fs-title')));
      if (!host) return null;
      let bar = document.getElementById('formula-fs-breadcrumb');
      if (!bar) {
        bar = document.createElement('nav');
        bar.id = 'formula-fs-breadcrumb';
        bar.setAttribute('aria-label', 'সূত্র পাথ জাম্পার');
        bar.innerHTML =
          '<button type="button" class="fbc-seg" data-fbc-seg="subject"><span class="fbc-seg-txt"></span><span class="fbc-chev">⌄</span></button>' +
          '<span class="fbc-sep" aria-hidden="true">›</span>' +
          '<button type="button" class="fbc-seg" data-fbc-seg="paper"><span class="fbc-seg-txt"></span><span class="fbc-chev">⌄</span></button>' +
          '<span class="fbc-sep" aria-hidden="true">›</span>' +
          '<button type="button" class="fbc-seg" data-fbc-seg="chapter"><span class="fbc-seg-txt"></span><span class="fbc-chev">⌄</span></button>' +
          '<span class="fbc-sep" aria-hidden="true">›</span>' +
          '<button type="button" class="fbc-seg" data-fbc-seg="topic"><span class="fbc-seg-txt"></span><span class="fbc-chev">⌄</span></button>';
      }
      if (bar.parentNode !== host) {
        host.textContent = '';
        host.appendChild(bar);
      }
      return bar;
    }
    function ensurePopover() {
      let pop = document.getElementById('formula-fbc-popover');
      if (!pop) {
        pop = document.createElement('div');
        pop.id = 'formula-fbc-popover';
        pop.className = 'hidden';
        pop.setAttribute('role', 'listbox');
        document.body.appendChild(pop);
      } else if (pop.parentNode !== document.body) {
        document.body.appendChild(pop);
      }
      return pop;
    }
    function renderBar() {
      const host = document.documentElement.classList.contains('formula-fullscreen-mode')
        ? document.getElementById('formula-fs-title')
        : (document.getElementById('fdjh-bc-slot') || document.getElementById('formula-fs-title'));
      const bar = ensureBarEl(host);
      if (!bar) return;
      const groups = getGroups();
      const sel = ensureSelectionValid(groups);
      if (!sel) return;
      const chNum = bnPad(sel.grp.chNum);
      const labels = {
        subject: SUBJ_LBL[bs.subject] || bs.subject || 'বিষয়',
        paper: PAPER_LBL[bs.paper] || (bs.paper + ' পত্র'),
        chapter: (chNum ? chNum + '. ' : '') + (sel.grp.topic || 'অধ্যায়'),
        topic: (bs.topicTitle || 'টপিক').replace(/^\s*\d+[\.\)]\s*/, '')
      };
      bar.querySelectorAll('.fbc-seg').forEach((btn) => {
        const s = btn.dataset.fbcSeg;
        const txt = btn.querySelector('.fbc-seg-txt');
        if (txt) txt.textContent = labels[s] || '';
        btn.title = labels[s] || '';
        btn.classList.toggle('is-open', bs.openSeg === s);
      });
    }
    function closePopover() {
      bs.openSeg = '';
      const pop = document.getElementById('formula-fbc-popover');
      if (pop && !pop.classList.contains('hidden')) {
        const instant = document.documentElement.classList.contains('shanto-mode') ||
          Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (instant) {
          pop.classList.remove('is-closing');
          pop.classList.add('hidden');
        } else {
          pop.classList.add('is-closing');
          clearTimeout(pop.__closeTid);
          pop.__closeTid = setTimeout(() => {
            if (!bs.openSeg) { pop.classList.add('hidden'); pop.classList.remove('is-closing'); }
          }, 165);
        }
      }
      const bar = document.getElementById('formula-fs-breadcrumb');
      if (bar) bar.querySelectorAll('.fbc-seg.is-open').forEach((b) => b.classList.remove('is-open'));
    }
    function positionPopover(pop, segBtn) {
      const r = segBtn.getBoundingClientRect();
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 800;
      const popW = Math.min(300, Math.max(196, vw - 16));
      const left = Math.max(8, Math.min(vw - popW - 8, Math.round(r.left)));
      const top = Math.max(4, Math.min(vh - 180, Math.round(r.bottom + 5)));
      pop.style.width = popW + 'px';
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }
    function openPopover(seg) {
      const groups = getGroups();
      const sel = ensureSelectionValid(groups);
      const bar = ensureBarEl();
      if (!bar || !sel) return;
      if (bs.openSeg === seg) { closePopover(); return; }
      const segBtn = bar.querySelector(`.fbc-seg[data-fbc-seg="${seg}"]`);
      if (!segBtn) return;

      bs.openSeg = seg;
      const pop = ensurePopover();
      pop.innerHTML = '';
      const hdr = document.createElement('div');
      hdr.className = 'fbc-pop-hdr';
      const frag = document.createDocumentFragment();
      const mountedCount = getMountedCount();

      if (seg === 'chapter' || seg === 'topic') {
        const sWrap = document.createElement('div');
        sWrap.style.cssText = 'padding:2px 4px 5px;border-bottom:1px solid #1e293b;margin-bottom:3px;';
        const sInp = document.createElement('input');
        sInp.type = 'search';
        sInp.placeholder = seg === 'chapter' ? 'অধ্যায় খুঁজো…' : 'টপিক বা সূত্র খুঁজো…';
        sInp.setAttribute('aria-label', sInp.placeholder);
        sInp.style.cssText = 'width:100%;height:30px;padding:0 8px;border-radius:7px;border:1px solid #334155;background:#141a28;color:#f1f5f9;font-size:11.5px;outline:none;box-sizing:border-box;';
        if (document.documentElement.classList.contains('light-mode')) {
          sWrap.style.borderBottomColor = '#e2e8f0';
          sInp.style.borderColor = '#cbd5e1';
          sInp.style.background = '#f8fafc';
          sInp.style.color = '#0f172a';
        }
        sInp.addEventListener('input', () => {
          const q = sInp.value.trim().toLowerCase();
          pop.querySelectorAll('.fbc-opt').forEach((b) => {
            b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? 'flex' : 'none';
          });
        });
        sInp.addEventListener('click', (ev) => ev.stopPropagation());
        sWrap.appendChild(sInp);
        frag.appendChild(sWrap);
      }

      if (seg === 'subject') {
        hdr.textContent = 'বিষয় নির্বাচন করো';
        frag.appendChild(hdr);
        getSubjects(groups).forEach((subj) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fbc-opt' + (subj === bs.subject ? ' is-active' : '');
          btn.dataset.fbcPickSubj = subj;
          btn.innerHTML = `<span class="fbc-opt-lbl">${SUBJ_LBL[subj] || subj}</span><span class="fbc-opt-meta">${bn(groups.filter((g) => g.subject === subj).length)} অধ্যায়</span>`;
          frag.appendChild(btn);
        });
      } else if (seg === 'paper') {
        hdr.textContent = (SUBJ_LBL[bs.subject] || 'বিষয়') + ' • পত্র';
        frag.appendChild(hdr);
        getPapers(groups, bs.subject).forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fbc-opt' + (p === bs.paper ? ' is-active' : '');
          btn.dataset.fbcPickPaper = p;
          btn.innerHTML = `<span class="fbc-opt-lbl">${PAPER_LBL[p] || (p + ' পত্র')}</span><span class="fbc-opt-meta">${bn(getChapters(groups, bs.subject, p).length)} অধ্যায়</span>`;
          frag.appendChild(btn);
        });
      } else if (seg === 'chapter') {
        hdr.textContent = `${SUBJ_LBL[bs.subject] || ''} • ${PAPER_LBL[bs.paper] || ''}`;
        frag.appendChild(hdr);
        getChapters(groups, bs.subject, bs.paper).forEach((g) => {
          const isDef = groups.indexOf(g) >= mountedCount;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fbc-opt' + (g.key === bs.chapterKey ? ' is-active' : '') + (isDef ? ' is-deferred' : '');
          btn.dataset.fbcPickChapter = g.key;
          const num = bnPad(g.chNum);
          btn.innerHTML = `<span class="fbc-opt-lbl">${num ? num + '. ' : ''}${g.topic || 'অধ্যায়'}</span><span class="fbc-opt-meta">${bn((g.items || []).length)}টি</span>`;
          frag.appendChild(btn);
        });
      } else if (seg === 'topic') {
        hdr.textContent = `${bnPad(sel.grp.chNum) ? bnPad(sel.grp.chNum) + '. ' : ''}${sel.grp.topic || 'টপিক'}`;
        frag.appendChild(hdr);
        sel.items.forEach((it, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fbc-opt' + (it.id === bs.topicId ? ' is-active' : '');
          btn.dataset.fbcPickTopic = it.id;
          btn.dataset.fbcTopicCh = sel.grp.key;
          const tLabel = (it.title || ('সূত্র ' + bn(idx + 1))).replace(/\s+/g, ' ').trim();
          btn.innerHTML = `<span class="fbc-opt-lbl">${bn(idx + 1)}. ${tLabel}</span>`;
          frag.appendChild(btn);
        });
      }

      pop.appendChild(frag);
      positionPopover(pop, segBtn);
      clearTimeout(pop.__closeTid);
      pop.classList.remove('hidden', 'is-closing');
      renderBar();
    }
    function cancelBcJump() {
      if (bs.jumpRaf) { cancelAnimationFrame(bs.jumpRaf); bs.jumpRaf = 0; }
      if (bs.settleTimer) { clearTimeout(bs.settleTimer); bs.settleTimer = 0; }
      if (bs.isJumping) {
        bs.isJumping = false;
        if (window.__pallaUnlockScrollSpy) window.__pallaUnlockScrollSpy();
      }
    }
    function jumpToFormulaItem(formulaId, chapterKey) {
      cancelBcJump();
      if (window.PallaFormulaChromeController && window.PallaFormulaChromeController.cancelJump) {
        window.PallaFormulaChromeController.cancelJump();
      }
      const esc = (v) => (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(v) : String(v).replace(/"/g, '');
      const chEl = window.PallaFormulaVirtual ? window.PallaFormulaVirtual.mountTopicByKey(chapterKey) : null;
      if (!chEl) return;

      const rowEl = chEl.querySelector(`[data-formula-id="${esc(formulaId)}"]`) || chEl;
      const isFs = document.documentElement.classList.contains('formula-fullscreen-mode');
      const fsBar = document.getElementById('formula-fs-bar');
      const tblBar = document.getElementById('formula-table-sticky-hdr');
      const stack = document.getElementById('formula-chrome-stack');
      if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(1500, chapterKey);
      if (window.PallaFormulaChromeController && window.PallaFormulaChromeController.reveal) {
        window.PallaFormulaChromeController.reveal();
      }
      const hasTbl = Boolean(rowEl.closest('.formula-book-table'));
      const stackH = stack ? Math.ceil(stack.getBoundingClientRect().height || 0) : 0;
      const rowH = isFs ? Math.max((fsBar && fsBar.offsetHeight) || 46, stackH) : Math.max(46, stackH);
      const tblH = hasTbl ? ((tblBar && tblBar.offsetHeight) || 34) : 0;
      const clearance = (hasTbl ? (rowH + tblH) : (rowH + 14));
      const reduced = document.documentElement.classList.contains('shanto-mode') ||
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      window.Scrollinger?.holdJump();
      bs.isJumping = true;
      const highlightGroup = (fid) => {
        document.querySelectorAll('.fbc-highlight-row').forEach((n) => n.classList.remove('fbc-highlight-row'));
        if (!fid) return;
        const nodes = chEl.querySelectorAll(`[data-formula-id="${esc(fid)}"]`);
        nodes.forEach((n) => n.classList.add('fbc-highlight-row'));
        setTimeout(() => nodes.forEach((n) => n.classList.remove('fbc-highlight-row')), 1150);
      };
      const getTargetY = () => {
        const liveRow = chEl.querySelector(`[data-formula-id="${esc(formulaId)}"]`) || chEl;
        return Math.max(0, liveRow.getBoundingClientRect().top + (window.pageYOffset || 0) - clearance);
      };
      const finish = () => {
        if (stack) {
          stack.style.transition = 'none';
          stack.style.setProperty('--chrome-offset-px', '0px');
          stack.style.transform = 'translate3d(0, 0, 0)';
        }
        highlightGroup(formulaId);
        bs.settleTimer = setTimeout(() => {
          const d2 = getTargetY();
          if (Math.abs(d2 - (window.pageYOffset || 0)) > 24) {
            window.scrollTo({ top: d2, behavior: 'auto' });
          }
          cancelBcJump();
        }, 180);
      };

      requestAnimationFrame(() => {
        const startY = window.pageYOffset || 0;
        // Measure target ONCE outside rAF loop (ZERO getBoundingClientRect per frame!)
        const targetY = getTargetY();
        const delta = targetY - startY;
        if (reduced || Math.abs(delta) < 2) {
          window.scrollTo({ top: targetY, behavior: 'auto' });
          finish();
          return;
        }
        const dur = Math.max(280, Math.min(380, 280 + Math.min(100, Math.abs(delta) * 0.035)));
        const t0 = performance.now();
        const tick = (now) => {
          if (!bs.isJumping) return;
          const p = Math.max(0, Math.min(1, (now - t0) / dur));
          const eased = 1 - Math.pow(1 - p, 3);
          window.scrollTo({ top: startY + delta * eased, behavior: 'auto' });
          if (p < 1) {
            bs.jumpRaf = requestAnimationFrame(tick);
          } else {
            bs.jumpRaf = 0;
            finish();
          }
        };
        bs.jumpRaf = requestAnimationFrame(tick);
      });
    }
    function selectSubject(subj) {
      const groups = getGroups();
      bs.subject = subj;
      const papers = getPapers(groups, subj);
      bs.paper = papers[0] || '';
      const chs = getChapters(groups, subj, bs.paper);
      if (chs[0]) {
        bs.chapterKey = chs[0].key;
        const firstIt = (chs[0].items || [])[0];
        bs.topicId = firstIt ? firstIt.id : '';
        bs.topicTitle = firstIt ? firstIt.title : '';
      }
      renderBar();
      closePopover();
    }
    function selectPaper(paper) {
      const groups = getGroups();
      bs.paper = paper;
      const chs = getChapters(groups, bs.subject, paper);
      if (chs[0]) {
        bs.chapterKey = chs[0].key;
        const firstIt = (chs[0].items || [])[0];
        bs.topicId = firstIt ? firstIt.id : '';
        bs.topicTitle = firstIt ? firstIt.title : '';
      }
      renderBar();
      closePopover();
    }
    function selectChapter(key) {
      const groups = getGroups();
      const grp = groups.find((g) => g.key === key);
      if (!grp) return;
      bs.subject = grp.subject;
      bs.paper = grp.paper;
      bs.chapterKey = grp.key;
      const firstIt = (grp.items || [])[0];
      bs.topicId = firstIt ? firstIt.id : '';
      bs.topicTitle = firstIt ? firstIt.title : '';
      closePopover();
      renderBar();
      if (window.__pallaLockScrollSpy) window.__pallaLockScrollSpy(2200, key);
      if (window.PallaJumpToTopic) window.PallaJumpToTopic(key);
    }
    function selectTopic(formulaId, chapterKey) {
      const groups = getGroups();
      const grp = groups.find((g) => g.key === chapterKey);
      if (!grp) return;
      const it = (grp.items || []).find((x) => x.id === formulaId);
      bs.subject = grp.subject;
      bs.paper = grp.paper;
      bs.chapterKey = grp.key;
      bs.topicId = it ? it.id : formulaId;
      bs.topicTitle = it ? it.title : '';
      closePopover();
      renderBar();
      jumpToFormulaItem(formulaId, chapterKey);
    }
    function onSpyTopic(key) {
      if (bs.openSeg || bs.isJumping) return;
      if (performance.now() < (window.__pallaSpyLockedUntil || 0)) return;
      const groups = getGroups();
      const grp = groups.find((g) => g.key === key);
      if (!grp) return;
      bs.subject = grp.subject;
      bs.paper = grp.paper;
      bs.chapterKey = grp.key;
      const firstIt = (grp.items || [])[0];
      bs.topicId = firstIt ? firstIt.id : '';
      bs.topicTitle = firstIt ? firstIt.title : '';
      renderBar();
    }

    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const seg = t.closest('#formula-fs-breadcrumb .fbc-seg');
      if (seg) { e.stopPropagation(); openPopover(seg.dataset.fbcSeg); return; }
      const optS = t.closest('#formula-fbc-popover [data-fbc-pick-subj]');
      if (optS) { e.stopPropagation(); selectSubject(optS.dataset.fbcPickSubj); return; }
      const optP = t.closest('#formula-fbc-popover [data-fbc-pick-paper]');
      if (optP) { e.stopPropagation(); selectPaper(optP.dataset.fbcPickPaper); return; }
      const optC = t.closest('#formula-fbc-popover [data-fbc-pick-chapter]');
      if (optC) { e.stopPropagation(); selectChapter(optC.dataset.fbcPickChapter); return; }
      const optT = t.closest('#formula-fbc-popover [data-fbc-pick-topic]');
      if (optT) { e.stopPropagation(); selectTopic(optT.dataset.fbcPickTopic, optT.dataset.fbcTopicCh); return; }
      if (bs.openSeg && !t.closest('#formula-fbc-popover')) closePopover();
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && bs.openSeg) { e.stopPropagation(); closePopover(); }
    }, true);

    ['wheel', 'touchstart'].forEach((evt) => {
      window.addEventListener(evt, cancelBcJump, { passive: true });
    });

    window.PallaBreadcrumb = {
      ensureMounted(hostEl) { ensureBarEl(hostEl); renderBar(); },
      sync: renderBar,
      open: openPopover,
      close: closePopover,
      selectSubject,
      selectPaper,
      selectChapter,
      selectTopic,
      onSpyTopic,
      state: () => ({ ...bs })
    };
  })();
  
;
/* id="palla-v44-pinch-zoom-js" */

  (function () {
    'use strict';

    /* ---- 1. Fixed Opaque Column Popover for Fullscreen Mode ---- */
    const colPop = { open: false, closeTid: 0 };
    function isInstant() {
      return document.documentElement.classList.contains('shanto-mode') ||
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function ensureColPopover() {
      let el = document.getElementById('formula-col-popover');
      if (!el) {
        el = document.createElement('div');
        el.id = 'formula-col-popover';
        el.className = 'hidden';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'কলাম কাস্টমাইজ');
        document.body.appendChild(el);
      } else if (el.parentNode !== document.body) {
        document.body.appendChild(el);
      }
      return el;
    }
    function closeColPopover() {
      colPop.open = false;
      const el = document.getElementById('formula-col-popover');
      const btn = document.getElementById('formula-fs-studio-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (!el || el.classList.contains('hidden')) return;
      if (isInstant()) {
        el.classList.remove('is-closing');
        el.classList.add('hidden');
      } else {
        el.classList.add('is-closing');
        clearTimeout(colPop.closeTid);
        colPop.closeTid = setTimeout(() => {
          if (!colPop.open) { el.classList.add('hidden'); el.classList.remove('is-closing'); }
        }, 165);
      }
    }
    function openColPopover(anchorBtn) {
      if (window.PallaBreadcrumb) window.PallaBreadcrumb.close();
      const api = window.PallaFormulaColsAPI;
      const cols = api ? api.getCols() : [];
      const el = ensureColPopover();
      el.innerHTML = '<div class="fbc-pop-hdr">কলাম দেখাও / লুকাও</div>';
      cols.forEach((c) => {
        const lbl = document.createElement('label');
        lbl.className = 'fcp-row';
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = c.visible !== false;
        chk.dataset.colToggleKey = c.key;
        const sp = document.createElement('span');
        sp.textContent = c.label || c.key;
        lbl.appendChild(chk);
        lbl.appendChild(sp);
        el.appendChild(lbl);
      });
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'fcp-reset-btn';
      resetBtn.textContent = 'সব কলাম ও মাপ রিসেট';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (api) api.reset();
        openColPopover(anchorBtn);
      });
      el.appendChild(resetBtn);

      const r = (anchorBtn || document.getElementById('formula-fs-studio-btn'))?.getBoundingClientRect() || { left: 16, bottom: 52 };
      const vw = window.innerWidth || 360;
      const w = Math.min(240, vw - 16);
      el.style.width = w + 'px';
      el.style.left = Math.max(8, Math.min(vw - w - 8, Math.round(r.left))) + 'px';
      el.style.top = Math.max(4, Math.round(r.bottom + 6)) + 'px';
      clearTimeout(colPop.closeTid);
      el.classList.remove('hidden', 'is-closing');
      colPop.open = true;
      if (anchorBtn) anchorBtn.setAttribute('aria-expanded', 'true');
    }
    document.addEventListener('change', (e) => {
      const k = e.target && e.target.dataset ? e.target.dataset.colToggleKey : '';
      if (!k || !window.PallaFormulaColsAPI) return;
      window.PallaFormulaColsAPI.setVisible(k, e.target.checked);
    });
    document.addEventListener('click', (e) => {
      if (!colPop.open) return;
      const t = e.target;
      if (t && t.closest && (t.closest('#formula-col-popover') || t.closest('#formula-fs-studio-btn'))) return;
      closeColPopover();
    }, true);
    window.PallaColPopover = {
      toggle(btn) { if (colPop.open) closeColPopover(); else openColPopover(btn); },
      open: openColPopover,
      close: closeColPopover,
      isOpen: () => colPop.open
    };

    /* ---- 2. Ultra-Smooth 120Hz GPU Pinch-Zoom, Pan & Inertia Engine (Fullscreen Formula Sheet) ---- */
    const MIN_S = 0.75, MAX_S = 3.0;
    const pz = {
      scale: 1, tx: 0, ty: 0,
      pinching: false, panning: false,
      startDist: 0, startScale: 1, startTx: 0, startTy: 0,
      startMidX: 0, startMidY: 0,
      panStartX: 0, panStartY: 0,
      lastMoveX: 0, lastMoveY: 0, lastMoveT: 0,
      vx: 0, vy: 0, inertiaRaf: 0,
      rafId: 0, lastTapT: 0, lastTapX: 0, lastTapY: 0,
      resetTid: 0, willChangeTid: 0,
      cachedW: 360, cachedH: 800
    };
    const clampS = (s) => Math.max(MIN_S, Math.min(MAX_S, s));
    const isFs = () => document.documentElement.classList.contains('formula-fullscreen-mode');
    const getGrid = () => document.getElementById('formula-list-grid');
    const getPill = () => document.getElementById('formula-zoom-pill');

    function cacheViewportSize() {
      pz.cachedW = window.innerWidth || document.documentElement.clientWidth || 360;
      pz.cachedH = window.innerHeight || document.documentElement.clientHeight || 800;
    }
    cacheViewportSize();
    window.addEventListener('resize', cacheViewportSize, { passive: true });
    window.addEventListener('orientationchange', cacheViewportSize, { passive: true });

    function clampPan(tx, ty, s) {
      if (s <= 1.01) return { tx: 0, ty: 0 };
      const vw = pz.cachedW;
      const vh = pz.cachedH;
      const maxRight = vw * 0.18;
      const minLeft = -(vw * (s - 1)) - vw * 0.18;
      const maxDown = vh * 0.35;
      const minUp = -(vh * Math.min(s * 1.4, 4.0));
      return {
        tx: Math.max(minLeft, Math.min(maxRight, tx)),
        ty: Math.max(minUp, Math.min(maxDown, ty))
      };
    }
    function stopInertia() {
      if (pz.inertiaRaf) { cancelAnimationFrame(pz.inertiaRaf); pz.inertiaRaf = 0; }
      pz.vx = 0; pz.vy = 0;
    }
    function syncActivePanClass() {
      const grid = getGrid();
      if (!grid) return;
      const active = pz.pinching || pz.panning || pz.scale > 1.01;
      grid.classList.toggle('pz-active-pan', active);
    }
    function syncPill() {
      const pill = getPill();
      if (!pill) return;
      const zoomed = Math.abs(pz.scale - 1) > 0.015;
      pill.classList.toggle('hidden', !zoomed);
      if (zoomed) pill.textContent = Math.round(pz.scale * 100) + '%';
    }
    function applyTransform(animate) {
      const grid = getGrid();
      if (!grid) return;
      clearTimeout(pz.resetTid);
      clearTimeout(pz.willChangeTid);
      if (Math.abs(pz.scale - 1) <= 0.015 && Math.abs(pz.tx) < 1 && Math.abs(pz.ty) < 1) {
        pz.scale = 1; pz.tx = 0; pz.ty = 0;
      } else {
        const clamped = clampPan(pz.tx, pz.ty, pz.scale);
        pz.tx = clamped.tx; pz.ty = clamped.ty;
      }
      grid.style.transformOrigin = '0 0';
      grid.style.transition = (animate && !isInstant()) ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      if (pz.scale === 1 && pz.tx === 0 && pz.ty === 0) {
        grid.style.transform = '';
        grid.style.willChange = 'auto';
        pz.willChangeTid = setTimeout(() => {
          try { window.PallaFormulaChrome?.syncHeader?.(); } catch (e) {}
        }, animate ? 240 : 40);
      } else {
        grid.style.willChange = 'transform';
        grid.style.transform = `translate3d(${pz.tx.toFixed(2)}px, ${pz.ty.toFixed(2)}px, 0) scale(${pz.scale.toFixed(4)})`;
      }
      if (animate && !isInstant()) {
        pz.resetTid = setTimeout(() => { grid.style.transition = 'none'; }, 240);
      }
      syncActivePanClass();
      syncPill();
      // Keep top bar + zoom pill visible whenever zoomed in so user always has 1-tap reset!
      if (pz.scale > 1.02 && window.PallaFormulaChrome?.reveal) {
        const stNow = window.PallaFormulaChrome.state?.();
        if (stNow && !stNow.chromeVisible) window.PallaFormulaChrome.reveal();
      }
    }
    function scheduleApply() {
      if (!pz.rafId) {
        pz.rafId = requestAnimationFrame(() => { pz.rafId = 0; applyTransform(false); });
      }
    }
    function setZoomAt(nextScale, midX, midY, animate) {
      stopInertia();
      const target = clampS(nextScale);
      const ratio = target / (pz.scale || 1);
      pz.tx = midX - (midX - pz.tx) * ratio;
      pz.ty = midY - (midY - pz.ty) * ratio;
      pz.scale = target;
      if (target <= 1.015 && Math.abs(target - 1) <= 0.03) { pz.scale = 1; pz.tx = 0; pz.ty = 0; }
      applyTransform(Boolean(animate));
    }
    function resetZoom(animate) {
      stopInertia();
      pz.scale = 1; pz.tx = 0; pz.ty = 0;
      applyTransform(Boolean(animate));
    }
    function startInertia() {
      if (isInstant() || pz.scale <= 1.01) return;
      if (Math.hypot(pz.vx, pz.vy) < 0.08) return;
      let prevT = performance.now();
      const step = (now) => {
        const dt = Math.min(40, Math.max(1, now - prevT));
        prevT = now;
        const decay = Math.exp(-0.0055 * dt);
        pz.vx *= decay;
        pz.vy *= decay;
        pz.tx += pz.vx * dt;
        pz.ty += pz.vy * dt;
        applyTransform(false);
        if (Math.hypot(pz.vx, pz.vy) >= 0.03 && !pz.pinching && !pz.panning) {
          pz.inertiaRaf = requestAnimationFrame(step);
        } else {
          pz.inertiaRaf = 0;
        }
      };
      pz.inertiaRaf = requestAnimationFrame(step);
    }

    function dist(t0, t1) { return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY); }
    function mid(t0, t1) { return { x: (t0.clientX + t1.clientX) / 2, y: (t0.clientY + t1.clientY) / 2 }; }
    function isInsideGrid(target) { return Boolean(target && target.closest && target.closest('#formula-list-grid')); }
    function isInteractive(target) { return Boolean(target && target.closest && target.closest('button, a, input, select, textarea, summary, [role="button"], .ftjb-chip, #formula-chrome-stack')); }

    document.addEventListener('touchstart', (e) => {
      if (!isFs() || !isInsideGrid(e.target)) return;
      stopInertia();
      cacheViewportSize();
      if (e.touches.length === 2) {
        pz.pinching = true;
        pz.panning = false;
        pz.startDist = Math.max(10, dist(e.touches[0], e.touches[1]));
        const m = mid(e.touches[0], e.touches[1]);
        pz.startMidX = m.x; pz.startMidY = m.y;
        pz.startScale = pz.scale; pz.startTx = pz.tx; pz.startTy = pz.ty;
        document.documentElement.setAttribute('data-gesturing', 'true');
        syncActivePanClass();
      } else if (e.touches.length === 1 && pz.scale > 1.01 && !isInteractive(e.target)) {
        const t = e.touches[0];
        pz.panning = true;
        pz.panStartX = t.clientX - pz.tx;
        pz.panStartY = t.clientY - pz.ty;
        pz.lastMoveX = t.clientX;
        pz.lastMoveY = t.clientY;
        pz.lastMoveT = performance.now();
        pz.vx = 0; pz.vy = 0;
        syncActivePanClass();
      } else if (e.touches.length === 1 && !isInteractive(e.target)) {
        const now = performance.now();
        const t = e.touches[0];
        if (now - pz.lastTapT < 280 && Math.hypot(t.clientX - pz.lastTapX, t.clientY - pz.lastTapY) < 28) {
          pz.lastTapT = 0;
          if (pz.scale > 1.05) resetZoom(true);
          else setZoomAt(1.8, t.clientX, t.clientY, true);
        } else {
          pz.lastTapT = now; pz.lastTapX = t.clientX; pz.lastTapY = t.clientY;
        }
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!isFs()) return;
      if (pz.pinching && e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        const d = dist(e.touches[0], e.touches[1]);
        const m = mid(e.touches[0], e.touches[1]);
        const nextS = clampS(pz.startScale * (d / pz.startDist));
        const ratio = nextS / (pz.startScale || 1);
        pz.scale = nextS;
        pz.tx = m.x - (pz.startMidX - pz.startTx) * ratio;
        pz.ty = m.y - (pz.startMidY - pz.startTy) * ratio;
        scheduleApply();
      } else if (pz.panning && e.touches.length === 1 && pz.scale > 1.01) {
        if (e.cancelable) e.preventDefault(); // Prevent native page scroll fighting zoomed JS pan!
        const t = e.touches[0];
        const now = performance.now();
        const dt = Math.max(1, now - pz.lastMoveT);
        pz.vx = (t.clientX - pz.lastMoveX) / dt;
        pz.vy = (t.clientY - pz.lastMoveY) / dt;
        pz.lastMoveX = t.clientX;
        pz.lastMoveY = t.clientY;
        pz.lastMoveT = now;
        pz.tx = t.clientX - pz.panStartX;
        pz.ty = t.clientY - pz.panStartY;
        scheduleApply();
      }
    }, { passive: false });

    const endTouchZoom = () => {
      const wasPanning = pz.panning;
      if (pz.pinching) {
        pz.pinching = false;
        document.documentElement.removeAttribute('data-gesturing');
        if (Math.abs(pz.scale - 1) <= 0.05) resetZoom(true);
        else if (pz.scale < 1) resetZoom(true);
      }
      pz.panning = false;
      syncActivePanClass();
      if (wasPanning && pz.scale > 1.01) startInertia();
    };
    document.addEventListener('touchend', endTouchZoom, { passive: true });
    document.addEventListener('touchcancel', endTouchZoom, { passive: true });
    window.addEventListener('blur', endTouchZoom, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') endTouchZoom();
    }, { passive: true });

    // Desktop trackpad pinch (wheel + ctrlKey)
    window.addEventListener('wheel', (e) => {
      if (!isFs() || !e.ctrlKey || !isInsideGrid(e.target)) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.01);
      setZoomAt(pz.scale * factor, e.clientX, e.clientY, false);
    }, { passive: false });

    // Double-click toggle on desktop formula sheet
    document.addEventListener('dblclick', (e) => {
      if (!isFs() || !isInsideGrid(e.target) || isInteractive(e.target)) return;
      if (pz.scale > 1.05) resetZoom(true);
      else setZoomAt(1.6, e.clientX, e.clientY, true);
    });

    // Zoom pill tap resets to 1x smoothly
    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('#formula-zoom-pill')) {
        resetZoom(true);
      }
    });

    // Auto-reset zoom when leaving fullscreen
    const moFs = new MutationObserver(() => {
      if (!isFs() && pz.scale !== 1) resetZoom(false);
    });
    moFs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    window.PallaZoomEngine = {
      setZoom: setZoomAt,
      reset: resetZoom,
      getScale: () => pz.scale,
      state: () => ({ scale: +pz.scale.toFixed(3), tx: +pz.tx.toFixed(1), ty: +pz.ty.toFixed(1), pinching: pz.pinching })
    };
  })();
  
;
/* id="palla-v45-qb-bridge-js" */

  (function () {
    'use strict';

    const SUBJ_LBL = { physics: 'পদার্থবিজ্ঞান', chemistry: 'রসায়ন', math: 'গণিত' };
    const PAPER_LBL = { '1': '১ম পত্র', '2': '২য় পত্র' };
    const UNI_PRESETS = ['BUET', 'KUET', 'RUET', 'BUTEX', 'DU (ক)', 'মেডিকেল (MBBS/BDS)', 'CKRUET', 'GST', 'অন্যান্য'];
    const YEAR_PRESETS = ['2025-26', '2024-25', '2023-24', '2022-23', '2021-22', '2020-21', '2019-20'];
    const bn = (n) => String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    /* ---- Cached Formula Dataset Reader (Lazy, Zero Duplicate Storage) ---- */
    let cachedFormulaData = null;
    function getAllFormulas() {
      const store = window.PallaStore && typeof window.PallaStore.getAllFormulas === 'function' ? window.PallaStore.getAllFormulas() : [];
      if (store && store.length) return store;
      const api = window.PallaQBankAPI;
      const live = (api && typeof api.getFormulas === 'function') ? api.getFormulas() : [];
      if (live && live.length) return live;
      if (cachedFormulaData) return cachedFormulaData;
      return cachedFormulaData || [];
    }

    function getFormulaHierarchy() {
      const all = getAllFormulas();
      const subjSet = new Set();
      const tree = {};
      for (const f of all) {
        const s = f.subject || 'physics';
        const p = String(f.paper || '1');
        const ch = f.topic || 'অনির্ধারিত';
        subjSet.add(s);
        tree[s] = tree[s] || {};
        tree[s][p] = tree[s][p] || {};
        tree[s][p][ch] = tree[s][p][ch] || [];
        tree[s][p][ch].push(f);
      }
      return { subjects: Array.from(subjSet), tree, all };
    }

    function normalizeYear(y) {
      const s = String(y || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).trim();
      const m = s.match(/(20\d{2})\s*[-–/]\s*(\d{2,4})/);
      if (m) return `${m[1]}-${m[2].slice(-2)}`;
      const m2 = s.match(/(\d{2})\s*[-–/]\s*(\d{2})/);
      if (m2) return `20${m2[1]}-${m2[2]}`;
      const m3 = s.match(/20\d{2}/);
      return m3 ? m3[0] : s;
    }

    /* ---- Inverted Index for Question Bank (Zero Duplicate Records) ---- */
    const qbState = {
      subject: 'all', paper: 'all', chapter: 'all', topic: 'all',
      university: 'all', year: 'all',
      openPop: '',
      idx: null
    };

    function getItemTopics(q) {
      const arr = Array.isArray(q.topics) ? q.topics : [];
      if (arr.length) return arr;
      return [{ subject: '', paper: '', chapter: '', topic: 'অনির্ধারিত' }];
    }

    function getItemExams(q) {
      const arr = Array.isArray(q.exams) ? q.exams : [];
      if (arr.length) return arr;
      const ref = String(q.reference || '');
      if (!ref) return [];
      let uni = '';
      for (const u of ['BUET', 'KUET', 'RUET', 'BUTEX', 'CKRUET', 'GST', 'DU', 'MAT', 'মেডিকেল']) {
        if (ref.toUpperCase().includes(u.toUpperCase())) { uni = u === 'DU' ? 'DU (ক)' : (u === 'MAT' ? 'মেডিকেল (MBBS/BDS)' : u); break; }
      }
      const yr = normalizeYear(ref);
      return (uni || yr) ? [{ university: uni, year: yr, unit: '' }] : [];
    }

    function rebuildIndex() {
      const items = window.PallaQBankAPI ? window.PallaQBankAPI.getAll() : [];
      const maps = {
        subject: new Map(), paper: new Map(), chapter: new Map(), topic: new Map(),
        university: new Map(), year: new Map(), formulaId: new Map()
      };
      const add = (m, k, id) => {
        if (!k) return;
        const key = String(k).trim();
        if (!key) return;
        if (!m.has(key)) m.set(key, new Set());
        m.get(key).add(id);
      };
      for (const q of items) {
        getItemTopics(q).forEach((t) => {
          add(maps.subject, t.subject, q.id);
          add(maps.paper, t.paper, q.id);
          add(maps.chapter, t.chapter, q.id);
          add(maps.topic, t.topic, q.id);
        });
        getItemExams(q).forEach((ex) => {
          add(maps.university, ex.university, q.id);
          if (ex.year) add(maps.year, normalizeYear(ex.year), q.id);
        });
        (q.formulaIds || []).forEach((fid) => add(maps.formulaId, fid, q.id));
      }
      qbState.idx = maps;
      return maps;
    }

    function matchesFilter(q) {
      const topics = getItemTopics(q);
      const exams = getItemExams(q);
      if (qbState.subject !== 'all' && !topics.some((t) => (t.subject || '') === qbState.subject)) return false;
      if (qbState.paper !== 'all' && !topics.some((t) => String(t.paper || '') === String(qbState.paper))) return false;
      if (qbState.chapter !== 'all' && !topics.some((t) => (t.chapter || '') === qbState.chapter)) return false;
      if (qbState.topic !== 'all' && !topics.some((t) => (t.topic || t.chapter || '') === qbState.topic)) return false;
      if (qbState.university !== 'all' && !exams.some((ex) => (ex.university || '').toLowerCase() === qbState.university.toLowerCase())) return false;
      if (qbState.year !== 'all' && !exams.some((ex) => normalizeYear(ex.year) === normalizeYear(qbState.year))) return false;
      return true;
    }

    function closeQbePop() {
      qbState.openPop = '';
      const pop = document.getElementById('qbe-popover');
      if (!pop || pop.classList.contains('hidden')) return;
      pop.classList.add('is-closing');
      clearTimeout(pop.__tid);
      pop.__tid = setTimeout(() => { if (!qbState.openPop) { pop.classList.add('hidden'); pop.classList.remove('is-closing'); } }, 165);
    }

    function openQbePop(kind, anchorEl) {
      if (qbState.openPop === kind) { closeQbePop(); return; }
      qbState.openPop = kind;
      let pop = document.getElementById('qbe-popover');
      if (!pop) {
        pop = document.createElement('div');
        pop.id = 'qbe-popover';
        pop.className = 'hidden';
        pop.setAttribute('role', 'listbox');
        document.body.appendChild(pop);
      }
      const maps = rebuildIndex();
      const { subjects, tree } = getFormulaHierarchy();
      pop.innerHTML = '';

      let opts = [{ val: 'all', lbl: kind === 'subject' ? 'সব বিষয়' : kind === 'paper' ? 'সব পত্র' : kind === 'chapter' ? 'সব অধ্যায়' : kind === 'topic' ? 'সব টপিক' : kind === 'university' ? 'সব বিশ্ববিদ্যালয়' : 'সব সাল' }];
      if (kind === 'subject') {
        const sList = new Set([...subjects, ...maps.subject.keys()]);
        sList.forEach((s) => opts.push({ val: s, lbl: SUBJ_LBL[s] || s, cnt: maps.subject.get(s)?.size || 0 }));
      } else if (kind === 'paper') {
        ['1', '2'].forEach((p) => opts.push({ val: p, lbl: PAPER_LBL[p], cnt: maps.paper.get(p)?.size || 0 }));
      } else if (kind === 'chapter') {
        const cSet = new Set(maps.chapter.keys());
        const subjKeys = qbState.subject === 'all' ? Object.keys(tree) : [qbState.subject];
        subjKeys.forEach((s) => {
          const papers = tree[s] ? (qbState.paper === 'all' ? Object.keys(tree[s]) : [qbState.paper]) : [];
          papers.forEach((p) => Object.keys(tree[s][p] || {}).forEach((ch) => cSet.add(ch)));
        });
        Array.from(cSet).forEach((ch) => opts.push({ val: ch, lbl: ch, cnt: maps.chapter.get(ch)?.size || 0 }));
      } else if (kind === 'topic') {
        const tSet = new Set(maps.topic.keys());
        if (qbState.chapter !== 'all') {
          Object.values(tree).forEach((ps) => Object.values(ps).forEach((chs) => {
            if (chs[qbState.chapter]) tSet.add(qbState.chapter);
          }));
        }
        Array.from(tSet).forEach((tp) => opts.push({ val: tp, lbl: tp, cnt: maps.topic.get(tp)?.size || 0 }));
      } else if (kind === 'university') {
        const uSet = new Set([...maps.university.keys(), ...UNI_PRESETS]);
        Array.from(uSet).forEach((u) => opts.push({ val: u, lbl: u, cnt: maps.university.get(u)?.size || 0 }));
      } else if (kind === 'year') {
        const ySet = new Set([...maps.year.keys(), ...YEAR_PRESETS]);
        Array.from(ySet).sort().reverse().forEach((y) => opts.push({ val: y, lbl: y, cnt: maps.year.get(y)?.size || 0 }));
      }

      if (kind === 'chapter' || kind === 'topic' || kind === 'university') {
        const sInp = document.createElement('input');
        sInp.type = 'search';
        sInp.className = 'qbe-pop-search';
        sInp.placeholder = 'খুঁজো…';
        sInp.addEventListener('click', (e) => e.stopPropagation());
        sInp.addEventListener('input', () => {
          const q = sInp.value.trim().toLowerCase();
          pop.querySelectorAll('.fbc-opt').forEach((b) => { b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? 'flex' : 'none'; });
        });
        pop.appendChild(sInp);
      }

      opts.forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fbc-opt' + (qbState[kind] === o.val ? ' is-active' : '');
        b.innerHTML = `<span class="fbc-opt-lbl">${esc(o.lbl)}</span>${o.cnt !== undefined ? `<span class="fbc-opt-meta">${bn(o.cnt)}</span>` : ''}`;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          qbState[kind] = o.val;
          if (kind === 'subject') { qbState.paper = 'all'; qbState.chapter = 'all'; qbState.topic = 'all'; }
          if (kind === 'paper') { qbState.chapter = 'all'; qbState.topic = 'all'; }
          if (kind === 'chapter') { qbState.topic = 'all'; }
          closeQbePop();
          if (window.PallaQBankAPI) window.PallaQBankAPI.render();
        });
        pop.appendChild(b);
      });

      const r = anchorEl.getBoundingClientRect();
      const vw = window.innerWidth || 360;
      const w = Math.min(280, Math.max(200, vw - 16));
      pop.style.width = w + 'px';
      pop.style.left = Math.max(8, Math.min(vw - w - 8, Math.round(r.left))) + 'px';
      pop.style.top = Math.max(4, Math.min((window.innerHeight || 800) - 200, Math.round(r.bottom + 5))) + 'px';
      clearTimeout(pop.__tid);
      pop.classList.remove('hidden', 'is-closing');
    }

    /* ---- Build Sample JSON & Dynamic AI Tagging Prompt ---- */
    function buildSampleJson() {
      const f0 = getAllFormulas()[0];
      return JSON.stringify([{
        id: 'qb_sample_multi_01',
        type: 'mcq',
        question: 'একটি বস্তুর উপর $$\\vec{F} = (4\\hat{i}+3\\hat{j})\\text{ N}$$ বল প্রয়োগে সরণ $$\\vec{s} = (2\\hat{i}+5\\hat{j})\\text{ m}$$ হলে কৃতকাজ কত?',
        options: ['$$15\\text{ J}$$', '$$21\\text{ J}$$', '$$23\\text{ J}$$', '$$8\\text{ J}$$'],
        correctIndex: 2,
        explanation: 'মূল সূত্র: $$W = \\vec{F}\\cdot\\vec{s} = 4\\times 2 + 3\\times 5 = 23\\text{ J}$$।',
        topics: [
          { subject: 'physics', paper: '1', chapter: 'ভেক্টর', topic: 'ভেক্টর' },
          { subject: 'physics', paper: '1', chapter: 'কাজ, শক্তি ও ক্ষমতা', topic: 'কাজ, শক্তি ও ক্ষমতা' }
        ],
        exams: [
          { university: 'BUET', year: '2022-23' },
          { university: 'KUET', year: '2023-24' }
        ],
        formulaIds: f0 ? [f0.id] : []
      }], null, 2);
    }

    function buildAiTaggingPrompt() {
      const { tree } = getFormulaHierarchy();
      const lines = [];
      Object.entries(tree).forEach(([s, papers]) => {
        Object.entries(papers).forEach(([p, chs]) => {
          Object.entries(chs).forEach(([ch, items]) => {
            const sampleIds = items.slice(0, 3).map((it) => `${it.id} (${it.title})`).join(', ');
            lines.push(`- ${s} | ${p} | ${ch}  [সূত্র: ${sampleIds}]`);
          });
        });
      });
      return `তুমি একজন HSC/Admission প্রশ্ন ট্যাগার। নিচের প্রশ্নটি বিশ্লেষণ করে **শুধু JSON অ্যারে** দাও (কোনো ব্যাখ্যা/মার্কডাউন ছাড়া)।
সর্বোচ্চ ৩টি প্রাসঙ্গিক টপিক ও সব প্রযোজ্য বিশ্ববিদ্যালয়/সাল যুক্ত করো, এবং সূত্র ভান্ডারের নিচের তালিকা থেকে সঠিক formulaIds ম্যাচ করো:

উপলব্ধ Subject | Paper | Chapter [formulaIds]:
${lines.slice(0, 45).join('\n')}

আউটপুট স্কিমা:
${buildSampleJson()}

এখানে আমার প্রশ্ন পেস্ট করলাম:\n`;
    }

    /* ---- Inject Extractor Bar & Multi-Tag Upload Drawer inside #view-qbank ---- */
    let taggerTopics = [{ subject: 'physics', paper: '1', chapter: 'ভেক্টর', topic: 'ভেক্টর' }];
    let taggerExams = [{ university: 'BUET', year: '2024-25' }];
    let taggerFormulaIds = [];

    function renderTaggerRows() {
      const tWrap = document.getElementById('qbe-tagger-topics');
      const eWrap = document.getElementById('qbe-tagger-exams');
      const fWrap = document.getElementById('qbe-tagger-formulas');
      const { subjects, tree, all } = getFormulaHierarchy();
      if (tWrap) {
        tWrap.innerHTML = '';
        taggerTopics.forEach((row, i) => {
          const d = document.createElement('div');
          d.className = 'qbe-row';
          const sSel = document.createElement('select');
          sSel.className = 'qbe-inp'; sSel.style.width = 'auto'; sSel.style.flex = '1 1 110px';
          subjects.forEach((s) => { const o = document.createElement('option'); o.value = s; o.textContent = SUBJ_LBL[s] || s; sSel.appendChild(o); });
          sSel.value = row.subject || subjects[0] || 'physics';
          const pSel = document.createElement('select');
          pSel.className = 'qbe-inp'; pSel.style.width = 'auto';
          ['1', '2'].forEach((p) => { const o = document.createElement('option'); o.value = p; o.textContent = PAPER_LBL[p]; pSel.appendChild(o); });
          pSel.value = String(row.paper || '1');
          const cInp = document.createElement('input');
          cInp.className = 'qbe-inp'; cInp.style.flex = '1 1 140px'; cInp.placeholder = 'অধ্যায় / টপিক';
          cInp.setAttribute('list', 'qbe-chapter-datalist');
          cInp.value = row.topic || row.chapter || '';
          sSel.addEventListener('change', () => { row.subject = sSel.value; renderTaggerRows(); });
          pSel.addEventListener('change', () => { row.paper = pSel.value; renderTaggerRows(); });
          cInp.addEventListener('input', () => { row.chapter = cInp.value.trim(); row.topic = cInp.value.trim(); });
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'qbe-reset-btn'; del.textContent = '×';
          del.addEventListener('click', () => { taggerTopics.splice(i, 1); renderTaggerRows(); });
          d.append(sSel, pSel, cInp, del);
          tWrap.appendChild(d);
        });
        let dl = document.getElementById('qbe-chapter-datalist');
        if (!dl) { dl = document.createElement('datalist'); dl.id = 'qbe-chapter-datalist'; document.body.appendChild(dl); }
        const chSet = new Set();
        Object.values(tree).forEach((ps) => Object.values(ps).forEach((chs) => Object.keys(chs).forEach((c) => chSet.add(c))));
        dl.innerHTML = Array.from(chSet).map((c) => `<option value="${esc(c)}"></option>`).join('');
      }
      if (eWrap) {
        eWrap.innerHTML = '';
        taggerExams.forEach((row, i) => {
          const d = document.createElement('div');
          d.className = 'qbe-row';
          const uSel = document.createElement('select');
          uSel.className = 'qbe-inp'; uSel.style.flex = '1 1 130px';
          UNI_PRESETS.forEach((u) => { const o = document.createElement('option'); o.value = u; o.textContent = u; uSel.appendChild(o); });
          uSel.value = UNI_PRESETS.includes(row.university) ? row.university : 'অন্যান্য';
          const yInp = document.createElement('input');
          yInp.className = 'qbe-inp'; yInp.style.flex = '0 1 105px'; yInp.placeholder = '2024-25';
          yInp.value = row.year || '';
          uSel.addEventListener('change', () => { row.university = uSel.value; });
          yInp.addEventListener('input', () => { row.year = yInp.value.trim(); });
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'qbe-reset-btn'; del.textContent = '×';
          del.addEventListener('click', () => { taggerExams.splice(i, 1); renderTaggerRows(); });
          d.append(uSel, yInp, del);
          eWrap.appendChild(d);
        });
      }
      if (fWrap) {
        const chMatch = new Set(taggerTopics.map((t) => t.chapter || t.topic).filter(Boolean));
        const candidates = all.filter((f) => chMatch.has(f.topic)).slice(0, 12);
        fWrap.innerHTML = candidates.length
          ? candidates.map((f) => {
              const on = taggerFormulaIds.includes(f.id);
              return `<button type="button" data-qbe-fid="${esc(f.id)}" class="qbe-card-badge ${on ? 'qbe-topic-badge' : ''}" style="${on ? '' : 'border-color:#334155;color:#94a3b8;'}">${on ? '✓ ' : '+ '}${esc((f.title || f.id).slice(0, 32))}</button>`;
            }).join('')
          : '<span style="font-size:11px;color:#94a3b8;">টপিক বাছাই করলে ম্যাচিং সূত্র এখানে দেখাবে</span>';
        fWrap.querySelectorAll('[data-qbe-fid]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.qbeFid;
            if (taggerFormulaIds.includes(id)) taggerFormulaIds = taggerFormulaIds.filter((x) => x !== id);
            else taggerFormulaIds.push(id);
            renderTaggerRows();
          });
        });
      }
    }

    function ensureQBankUI() {
      // Unified minimal Question-First UI is now owned by PallaQBankUI (src/qbank-upgrade.js).
      if (window.PallaQBankUI) {
        const oldBox = document.getElementById('qbe-extractor-box');
        if (oldBox) oldBox.remove();
        return;
      }
      const listEl = document.getElementById('qbank-questions-list');
      if (!listEl || !listEl.parentNode) return;
      let box = document.getElementById('qbe-extractor-box');
      if (!box) {
        box = document.createElement('div');
        box.id = 'qbe-extractor-box';
        box.innerHTML = `
          <div class="qbe-row" id="qbe-bc-row">
            <button type="button" class="qbe-bc-btn" data-qbe-pop="subject"></button>
            <span style="color:#64748b;font-weight:700;">›</span>
            <button type="button" class="qbe-bc-btn" data-qbe-pop="paper"></button>
            <span style="color:#64748b;font-weight:700;">›</span>
            <button type="button" class="qbe-bc-btn" data-qbe-pop="chapter"></button>
            <span style="color:#64748b;font-weight:700;">›</span>
            <button type="button" class="qbe-bc-btn" data-qbe-pop="topic"></button>
          </div>
          <div class="qbe-row">
            <button type="button" class="qbe-sel-btn" data-qbe-pop="university"></button>
            <button type="button" class="qbe-sel-btn" data-qbe-pop="year"></button>
            <span class="qbe-count-pill" id="qbe-count-pill">মোট ০টি প্রশ্ন</span>
            <button type="button" class="qbe-reset-btn" id="qbe-reset-filters-btn">রিসেট</button>
            <button type="button" class="qbe-cta-btn" id="qbe-start-filtered-btn">এই ফিল্টারে সেলফ পরীক্ষা দাও</button>
            <button type="button" class="qbe-bc-btn" id="qbe-toggle-tagger-btn">+ টপিক ও এক্সাম ট্যাগ করে প্রশ্ন যোগ</button>
          </div>
          <div class="qbe-row" id="qbe-active-pills"></div>
          <div id="qbe-tagger-panel" class="hidden">
            <div class="qbe-row" style="justify-content:space-between;">
              <strong style="font-size:12px;color:#7dd3fc;">মাল্টি-টপিক, ভার্সিটি ও সূত্র লিঙ্ক আপলোড</strong>
              <div class="qbe-row">
                <button type="button" class="qbe-sel-btn" id="qbe-copy-ai-prompt-btn">AI ট্যাগিং প্রম্পট কপি</button>
                <button type="button" class="qbe-sel-btn" id="qbe-toggle-sample-btn">নমুনা ফরম্যাট</button>
              </div>
            </div>
            <pre id="qbe-sample-box" class="hidden" style="margin:0;padding:8px;border-radius:8px;background:#0b0f17;color:#a7f3d0;font-size:10.5px;overflow-x:auto;border:1px solid #263148;"></pre>
            <textarea id="qbe-add-q-text" rows="2" class="qbe-inp" placeholder="প্রশ্ন লেখো (KaTeX: $$...$$)…"></textarea>
            <div class="qbe-row">
              <input id="qbe-opt-0" class="qbe-inp" style="flex:1 1 120px" placeholder="ক) অপশন ১" />
              <input id="qbe-opt-1" class="qbe-inp" style="flex:1 1 120px" placeholder="খ) অপশন ২" />
              <input id="qbe-opt-2" class="qbe-inp" style="flex:1 1 120px" placeholder="গ) অপশন ৩" />
              <input id="qbe-opt-3" class="qbe-inp" style="flex:1 1 120px" placeholder="ঘ) অপশন ৪" />
            </div>
            <div class="qbe-row">
              <select id="qbe-correct-idx" class="qbe-inp" style="width:auto">
                <option value="0">সঠিক: ক</option><option value="1">সঠিক: খ</option><option value="2">সঠিক: গ</option><option value="3">সঠিক: ঘ</option>
              </select>
              <input id="qbe-add-exp" class="qbe-inp" style="flex:1 1 180px" placeholder="ব্যাখ্যা (ঐচ্ছিক, $$...$$)" />
            </div>
            <div style="font-size:11px;font-weight:700;color:#bae6fd;">টপিক ট্যাগ (কমপক্ষে ১টি বাধ্যতামূলক) <button type="button" id="qbe-add-topic-row" class="qbe-card-badge qbe-topic-badge">+ আরেকটি টপিক</button></div>
            <div id="qbe-tagger-topics" style="display:flex;flex-direction:column;gap:5px;"></div>
            <div style="font-size:11px;font-weight:700;color:#fde68a;">বিশ্ববিদ্যালয় ও সাল <button type="button" id="qbe-add-exam-row" class="qbe-card-badge qbe-exam-badge">+ আরেকটি এক্সাম</button></div>
            <div id="qbe-tagger-exams" style="display:flex;flex-direction:column;gap:5px;"></div>
            <div style="font-size:11px;font-weight:700;color:#cbd5e1;">সংশ্লিষ্ট সূত্র লিঙ্ক (ঐচ্ছিক)</div>
            <div id="qbe-tagger-formulas" class="qbe-row"></div>
            <div class="qbe-row">
              <button type="button" class="qbe-cta-btn" id="qbe-save-single-btn">প্রশ্ন সেভ করো</button>
              <span id="qbe-save-msg" style="font-size:11px;color:#fcd34d;"></span>
            </div>
            <div style="border-top:1px solid #263148;padding-top:8px;">
              <textarea id="qbe-bulk-json" rows="2" class="qbe-inp" placeholder="অথবা AI থেকে পাওয়া JSON অ্যারে এখানে পেস্ট করো…"></textarea>
              <button type="button" class="qbe-sel-btn" id="qbe-import-json-btn" style="margin-top:5px;">JSON ইম্পোর্ট ও ডুপ্লিকেট চেক</button>
            </div>
          </div>
        `;
        listEl.parentNode.insertBefore(box, listEl);

        box.querySelectorAll('[data-qbe-pop]').forEach((btn) => {
          btn.addEventListener('click', (e) => { e.stopPropagation(); openQbePop(btn.dataset.qbePop, btn); });
        });
        box.querySelector('#qbe-reset-filters-btn').addEventListener('click', () => {
          Object.assign(qbState, { subject: 'all', paper: 'all', chapter: 'all', topic: 'all', university: 'all', year: 'all' });
          if (window.PallaQBankAPI) window.PallaQBankAPI.render();
        });
        box.querySelector('#qbe-start-filtered-btn').addEventListener('click', () => {
          if (window.PallaQBankAPI) window.PallaQBankAPI.launchFilteredExam();
        });
        box.querySelector('#qbe-toggle-tagger-btn').addEventListener('click', () => {
          const panel = document.getElementById('qbe-tagger-panel');
          panel.classList.toggle('hidden');
          if (!panel.classList.contains('hidden')) renderTaggerRows();
        });
        box.querySelector('#qbe-add-topic-row').addEventListener('click', () => {
          taggerTopics.push({ subject: 'physics', paper: '1', chapter: '', topic: '' });
          renderTaggerRows();
        });
        box.querySelector('#qbe-add-exam-row').addEventListener('click', () => {
          taggerExams.push({ university: 'KUET', year: '2024-25' });
          renderTaggerRows();
        });
        box.querySelector('#qbe-toggle-sample-btn').addEventListener('click', () => {
          const sb = document.getElementById('qbe-sample-box');
          sb.textContent = buildSampleJson();
          sb.classList.toggle('hidden');
        });
        box.querySelector('#qbe-copy-ai-prompt-btn').addEventListener('click', () => {
          const pr = buildAiTaggingPrompt();
          navigator.clipboard?.writeText(pr).catch(() => {});
          const msg = document.getElementById('qbe-save-msg');
          if (msg) msg.textContent = 'AI ট্যাগিং প্রম্পট কপি হয়েছে ✓';
        });
        box.querySelector('#qbe-save-single-btn').addEventListener('click', () => {
          const msg = document.getElementById('qbe-save-msg');
          const qTxt = (document.getElementById('qbe-add-q-text')?.value || '').trim();
          const validTopics = taggerTopics.filter((t) => (t.topic || t.chapter || '').trim());
          if (!qTxt) { if (msg) msg.textContent = 'প্রশ্ন লেখো!'; return; }
          if (!validTopics.length) { if (msg) msg.textContent = 'কমপক্ষে ১টি টপিক ট্যাগ দাও!'; return; }
          const opts = [0,1,2,3].map((i) => (document.getElementById('qbe-opt-' + i)?.value || '').trim()).filter(Boolean);
          if (opts.length < 2) { if (msg) msg.textContent = 'কমপক্ষে ২টি অপশন দাও!'; return; }
          const rec = {
            type: 'mcq',
            question: qTxt,
            options: opts,
            correctIndex: Number(document.getElementById('qbe-correct-idx')?.value || 0),
            explanation: (document.getElementById('qbe-add-exp')?.value || '').trim(),
            topics: validTopics.map((t) => ({ subject: t.subject, paper: t.paper, chapter: t.chapter || t.topic, topic: t.topic || t.chapter })),
            exams: taggerExams.filter((ex) => ex.university || ex.year),
            formulaIds: [...taggerFormulaIds],
            reference: taggerExams.map((ex) => [ex.university, ex.year].filter(Boolean).join(' ')).filter(Boolean).join(' | ')
          };
          if (window.PallaQBankAPI) window.PallaQBankAPI.addItem(rec);
          if (msg) msg.textContent = 'সেভ হয়েছে ✓';
          document.getElementById('qbe-add-q-text').value = '';
          taggerFormulaIds = [];
          renderTaggerRows();
        });
        box.querySelector('#qbe-import-json-btn').addEventListener('click', () => {
          const msg = document.getElementById('qbe-save-msg');
          try {
            const raw = JSON.parse(document.getElementById('qbe-bulk-json')?.value || '[]');
            const arr = Array.isArray(raw) ? raw : [raw];
            let added = 0;
            arr.forEach((item) => {
              if (item && item.question && window.PallaQBankAPI) {
                window.PallaQBankAPI.addItem(item);
                added++;
              }
            });
            if (msg) msg.textContent = `${bn(added)}টি প্রশ্ন ইম্পোর্ট হয়েছে ✓`;
          } catch (e) {
            if (msg) msg.textContent = 'সঠিক JSON নয়!';
          }
        });
      }

      // Refresh labels & counts
      const lbls = {
        subject: qbState.subject === 'all' ? 'সব বিষয় ⌄' : (SUBJ_LBL[qbState.subject] || qbState.subject) + ' ⌄',
        paper: qbState.paper === 'all' ? 'সব পত্র ⌄' : (PAPER_LBL[qbState.paper] || qbState.paper) + ' ⌄',
        chapter: qbState.chapter === 'all' ? 'সব অধ্যায় ⌄' : qbState.chapter + ' ⌄',
        topic: qbState.topic === 'all' ? 'সব টপিক ⌄' : qbState.topic + ' ⌄',
        university: qbState.university === 'all' ? 'সব বিশ্ববিদ্যালয় ⌄' : qbState.university + ' ⌄',
        year: qbState.year === 'all' ? 'সব সাল ⌄' : qbState.year + ' ⌄'
      };
      box.querySelectorAll('[data-qbe-pop]').forEach((btn) => {
        const k = btn.dataset.qbePop;
        btn.textContent = lbls[k] || '';
        btn.classList.toggle('is-filtered', qbState[k] !== 'all');
      });
      const count = window.PallaQBankAPI ? window.PallaQBankAPI.getFiltered().length : 0;
      const cp = document.getElementById('qbe-count-pill');
      if (cp) cp.textContent = `মোট ${bn(count)}টি প্রশ্ন`;

      const pillsEl = document.getElementById('qbe-active-pills');
      if (pillsEl) {
        const active = ['subject','paper','chapter','topic','university','year'].filter((k) => qbState[k] !== 'all');
        pillsEl.innerHTML = active.map((k) => `<button type="button" data-qbe-clear="${k}" class="qbe-active-pill">${esc(lbls[k].replace(' ⌄',''))} ×</button>`).join('');
        pillsEl.querySelectorAll('[data-qbe-clear]').forEach((b) => {
          b.addEventListener('click', () => {
            qbState[b.dataset.qbeClear] = 'all';
            if (window.PallaQBankAPI) window.PallaQBankAPI.render();
          });
        });
      }
    }

    // Clickable card badges filter immediately
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const tb = t.closest('[data-qbe-pick-topic]');
      if (tb) {
        e.stopPropagation();
        if (tb.dataset.qbePickSubj) qbState.subject = tb.dataset.qbePickSubj;
        if (tb.dataset.qbePickCh) qbState.chapter = tb.dataset.qbePickCh;
        qbState.topic = tb.dataset.qbePickTopic;
        if (window.PallaQBankAPI) window.PallaQBankAPI.render();
        return;
      }
      const eb = t.closest('[data-qbe-pick-uni]');
      if (eb) {
        e.stopPropagation();
        if (eb.dataset.qbePickUni) qbState.university = eb.dataset.qbePickUni;
        if (eb.dataset.qbePickYr) qbState.year = eb.dataset.qbePickYr;
        if (window.PallaQBankAPI) window.PallaQBankAPI.render();
        return;
      }
      if (qbState.openPop && !t.closest('#qbe-popover') && !t.closest('[data-qbe-pop]')) closeQbePop();
    }, true);

    /* ---- PART 6: Exact Formula Matcher + Deep-Link Jump + Back/Return Bridge ---- */
    let returnSnapshot = null;

    const SUBJ_TO_KEY = {
      physics: 'physics', 'পদার্থবিজ্ঞান': 'physics', 'পদার্থ': 'physics',
      chemistry: 'chemistry', 'রসায়ন': 'chemistry', 'রসায়ন': 'chemistry',
      math: 'math', 'উচ্চতর গণিত': 'math', 'গণিত': 'math', 'higher math': 'math'
    };
    const BN_STOP = new Set([
      'একটি', 'এবং', 'কোনটি', 'হলে', 'হয়', 'হয়', 'কত', 'মান', 'নিচের', 'এর', 'ও', 'বা', 'না',
      'যদি', 'তবে', 'থেকে', 'জন্য', 'করা', 'করে', 'সাথে', 'উপর', 'দ্বারা', 'নিয়ে', 'এই', 'তার',
      'কোন', 'কী', 'কি', 'সে', 'যে', 'হবে', 'হতে', 'হচ্ছে', 'কোনো', 'সব', 'মধ্য', 'ক্ষেত্রে', 'সূত্র',
      'সঠিক', 'ভুল', 'মূল', 'সতর্কতা', 'ব্যাখ্যা', 'প্রশ্ন', 'অপশন', 'সমীকরণ', 'এবং', 'with', 'the',
      'for', 'and', 'from', 'that', 'this', 'which', 'what', 'when', 'where', 'none', 'all'
    ]);
    const UNI_SUP_MAP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+','₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','×':'*','·':'*','÷':'/','−':'-','–':'-','→':'->','⇌':'<->','≈':'=','≡':'=' };
    function normSubjKey(s) {
      const k = String(s || '').trim().toLowerCase().normalize('NFC');
      if (SUBJ_TO_KEY[k]) return SUBJ_TO_KEY[k];
      if (k.includes('পদার্থ') || k.includes('phys')) return 'physics';
      if (k.includes('রসায়') || k.includes('রসায়') || k.includes('chem')) return 'chemistry';
      if (k.includes('গণিত') || k.includes('math')) return 'math';
      return '';
    }
    function normPaperKey(p) {
      const s = String(p || '').trim().toLowerCase().replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
      if (s.includes('2') || s.includes('ii')) return '2';
      if (s.includes('1') || s.includes('i')) return '1';
      return '';
    }
    function stripChapterSuffix(s) {
      return String(s || '').normalize('NFC').replace(/\(T-[^)]*\)/gi, '').replace(/\s+/g, ' ').trim();
    }
    function normMathExpr(s) {
      return String(s || '')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉×·÷−–→⇌≈≡]/g, (ch) => UNI_SUP_MAP[ch] || ch)
        .replace(/\$\$/g, ' ').replace(/\$/g, ' ')
        .replace(/\\(?:text|mathrm|mathbf|vec|hat|bar|left|right|displaystyle|quad|qquad|;|\,|\!|cdot|times)\b/g, ' ')
        .replace(/\\frac\s*\{([^}]*)\}\s*\{([^}]*)\}/g, '$1/$2')
        .replace(/[{}()\[\]_\s.,:;'"`\\]+/g, '')
        .toLowerCase();
    }
    function extractKeywords(text) {
      const cleaned = String(text || '')
        .normalize('NFC')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉×·÷−–→⇌≈≡]/g, (ch) => UNI_SUP_MAP[ch] || ch)
        .replace(/\\[a-zA-Z]+/g, (m) => ' ' + m.slice(1).toLowerCase() + ' ')
        .replace(/[$,.;:!?()[\]{}"'`\/|+*=<>^~—–-]/g, ' ')
        .toLowerCase();
      const out = new Set();
      cleaned.split(/\s+/).forEach((tok) => {
        if (!tok || tok.length < 2 || BN_STOP.has(tok) || /^[0-9০-৯]+$/.test(tok)) return;
        out.add(tok);
      });
      return out;
    }
    function extractFormulaTokens(text) {
      const raw = String(text || '')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉×·÷−–→⇌≈≡]/g, (ch) => UNI_SUP_MAP[ch] || ch)
        .replace(/\$\$/g, ' ').replace(/\$/g, ' ')
        .replace(/\\(?:text|mathrm|mathbf|left|right|cdot|times|quad|qquad)\b/g, ' ');
      const toks = new Set();
      (raw.match(/[a-zA-Z][a-zA-Z0-9_]{1,10}/g) || []).forEach((t) => {
        const tl = t.toLowerCase();
        if (!['the','and','for','with','from','text','frac','left','right','sqrt','over','mathrm','mathbf'].includes(tl)) toks.add(tl);
      });
      // Catch key 2-char symbols like kp, kc, ph, ka, kb, ln, ev, pv, y=
      (raw.match(/\b(kp|kc|ksp|kip|ph|poh|ka|kb|kw|ln|log|emf|rms|ev|pv|nrt|cp|cv|ke|pe|sn1|sn2|e1|e2|vc|lc|sd|hc)\b/gi) || [])
        .forEach((t) => toks.add(t.toLowerCase()));
      return toks;
    }

    function resolveFormulasForQuestion(q, limit) {
      const all = getAllFormulas();
      const maxN = Math.max(1, Number(limit || 3));
      if (!q || !all.length) return { mode: 'none', formulas: [], bestScore: 0 };

      if (Array.isArray(q.formulaIds) && q.formulaIds.length) {
        const idSet = new Set(q.formulaIds);
        const exact = all.filter((f) => idSet.has(f.id));
        if (exact.length) return { mode: 'exact', formulas: exact.slice(0, maxN), bestScore: 999 };
      }

      const qTopics = getItemTopics(q);
      const qSubjSet = new Set(qTopics.map((t) => normSubjKey(t.subject)).filter(Boolean));
      const qPaperSet = new Set(qTopics.map((t) => normPaperKey(t.paper)).filter(Boolean));
      const qChs = qTopics.map((t) => stripChapterSuffix(t.chapter || t.topic)).filter((x) => x && x !== 'অনির্ধারিত');
      const qSubs = [
        ...qTopics.map((t) => String(t.subtopic || '').trim()),
        ...(Array.isArray(q.concepts) ? q.concepts : [])
      ].filter((x) => x && x.length >= 2);
      const qFormsRaw = [
        ...(Array.isArray(q.formulas) ? q.formulas : []),
        String(q.explanation?.mainFormula || '')
      ].filter(Boolean);
      const qFormNorms = qFormsRaw.map(normMathExpr).filter((x) => x.length >= 4);
      const qFormToks = extractFormulaTokens(qFormsRaw.join(' ') + ' ' + String(q.stem || q.question || ''));
      const qSubToks = extractKeywords(qSubs.join(' '));
      const qStemToks = extractKeywords([
        q.stem || q.question || '',
        q.explanation?.mainFormula || '',
        q.explanation?.warning || '',
        ...(Array.isArray(q.concepts) ? q.concepts : []),
        ...(Array.isArray(q.formulas) ? q.formulas : [])
      ].join(' '));
      const qFullLow = [q.stem || q.question || '', ...qSubs, ...qFormsRaw].join(' ').normalize('NFC').toLowerCase();

      const scored = [];
      for (let i = 0; i < all.length; i++) {
        const f = all[i];
        if (!f) continue;
        let score = 0;
        const fSubj = normSubjKey(f.subject);
        const fPaper = normPaperKey(f.paper);
        const fTopicClean = stripChapterSuffix(f.topic);
        const fTopicLow = fTopicClean.toLowerCase();
        const fTitleLow = String(f.title || '').normalize('NFC').toLowerCase();
        const fTipLow = String(f.tip || '').normalize('NFC').toLowerCase();
        const fVarsLow = Array.isArray(f.vars) ? f.vars.flat().join(' ').normalize('NFC').toLowerCase() : '';
        const fLatexNorm = normMathExpr(f.latex || '');

        // Subject gate: STRICT — never jump across subjects (e.g. Physics <-> Math <-> Chemistry)!
        if (qSubjSet.size) {
          if (qSubjSet.has(fSubj)) score += 24;
          else continue;
        }
        if (qPaperSet.size && fPaper) {
          score += qPaperSet.has(fPaper) ? 16 : -22;
        }

        // Chapter match (normalized — handles `(T-01)` & `য+়`)
        let chHit = false;
        for (const qch of qChs) {
          const ql = qch.toLowerCase();
          if (ql && (fTopicLow === ql || fTopicLow.includes(ql) || ql.includes(fTopicLow))) {
            score += 56; chHit = true; break;
          }
          const chWords = extractKeywords(qch);
          let wHit = 0;
          chWords.forEach((w) => { if (fTopicLow.includes(w)) wHit++; });
          if (wHit) { score += Math.min(38, wHit * 18); chHit = true; }
        }

        // Subtopic / concept exact phrase match in formula title/tip (HUGE signal — e.g. "নদী ও নৌকা", "প্রথম ক্রম", "ইয়ং")
        for (const sub of qSubs) {
          const sl = sub.normalize('NFC').toLowerCase();
          if (sl.length >= 3) {
            if (fTitleLow.includes(sl)) score += 58;
            else if (fTipLow.includes(sl) || fVarsLow.includes(sl)) score += 32;
          }
        }
        // Subtopic/concept keyword overlap with formula title
        qSubToks.forEach((tok) => {
          if (fTitleLow.includes(tok)) score += 16;
          else if (fTipLow.includes(tok) || fVarsLow.includes(tok)) score += 7;
        });

        // Direct formula expression containment (strongest exact-equation match!)
        let exprMatched = false;
        for (const qn of qFormNorms) {
          const shortKey = qn.slice(0, 14);
          if (fLatexNorm && qn.length >= 5 && (fLatexNorm.includes(qn) || qn.includes(fLatexNorm))) {
            score += 70; exprMatched = true; break;
          }
          if (fLatexNorm && shortKey.length >= 6 && fLatexNorm.includes(shortKey)) {
            score += 42; exprMatched = true; break;
          }
        }

        // Math identifier token overlap (kp, kc, ph, ln, vrms, emf, nrt, etc.)
        const fMathToks = extractFormulaTokens((f.latex || '') + ' ' + (f.title || '') + ' ' + fVarsLow);
        let tokHits = 0;
        qFormToks.forEach((t) => { if (fMathToks.has(t)) tokHits++; });
        if (tokHits) score += Math.min(36, tokHits * 9);

        // Stem/explanation keyword overlap against formula title + tip
        const fTitleWords = extractKeywords(f.title || '');
        let titleHits = 0;
        fTitleWords.forEach((tw) => {
          if (qStemToks.has(tw)) titleHits++;
          else if (tw.length >= 3 && qFullLow.includes(tw)) titleHits++;
        });
        if (titleHits) score += Math.min(44, titleHits * 13);

        // Skip weak noise if negative or near zero
        if (score >= (chHit || exprMatched ? 25 : 40)) {
          scored.push({ f, score, chHit, exprMatched });
        }
      }

      if (!scored.length) {
        // Fallback: same subject + chapter match
        const fallback = all.filter((f) => {
          if (qSubjSet.size && !qSubjSet.has(normSubjKey(f.subject))) return false;
          const ft = stripChapterSuffix(f.topic).toLowerCase();
          return qChs.some((qc) => ft === qc.toLowerCase() || ft.includes(qc.toLowerCase()) || qc.toLowerCase().includes(ft));
        });
        if (fallback.length) return { mode: 'topic', formulas: fallback.slice(0, maxN), bestScore: 20 };
        return { mode: 'none', formulas: [], bestScore: 0 };
      }

      scored.sort((a, b) => b.score - a.score);
      const top = scored[0];
      const mode = (top.exprMatched || top.score >= 78) ? 'matched' : (top.chHit ? 'topic' : 'auto');
      return { mode, formulas: scored.slice(0, maxN).map((x) => x.f), bestScore: top.score };
    }

    function ensureReturnPill() {
      let pill = document.getElementById('palla-return-to-exam-pill');
      if (!pill) {
        pill = document.createElement('button');
        pill.id = 'palla-return-to-exam-pill';
        pill.type = 'button';
        pill.className = 'hidden';
        pill.textContent = '← আগের পেজে ফিরে যাও';
        pill.addEventListener('click', () => {
          pill.classList.add('hidden');
          const snap = returnSnapshot;
          returnSnapshot = null;
          if (window.PallaRouter && typeof window.PallaRouter.canGoBack === 'function' && window.PallaRouter.canGoBack()) {
            window.PallaRouter.goBack();
            return;
          }
          if (snap && window.PallaQBankAPI) window.PallaQBankAPI.restoreBattleSnapshot(snap);
        });
        document.body.appendChild(pill);
      }
      return pill;
    }

    function highlightFormulaTarget(fid) {
      if (!fid) return null;
      const escId = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(fid) : String(fid).replace(/"/g, '');
      const nodes = document.querySelectorAll(`[data-formula-id="${escId}"]`);
      if (!nodes.length) return null;
      document.querySelectorAll('.pfb-target-accent').forEach((n) => n.classList.remove('pfb-target-accent'));
      nodes.forEach((n) => n.classList.add('pfb-target-accent'));
      setTimeout(() => nodes.forEach((n) => n.classList.remove('pfb-target-accent')), 2800);
      return nodes[0];
    }

    function deepLinkToFormula(formulaId, chapterKey, meta) {
      const m = meta || {};
      const curView = (window.PallaRouter && window.PallaRouter.getCurrentView) ? window.PallaRouter.getCurrentView() : 'qbank';
      const snap = (m.fromView || curView) === 'battle' && window.PallaQBankAPI
        ? { ...window.PallaQBankAPI.getBattleSnapshot(), qId: m.qId || '', label: m.label || 'পরীক্ষা/ব্যাটেল' }
        : {
            viewId: m.fromView || curView,
            scrollTop: Number.isFinite(m.scrollTop) ? m.scrollTop : (window.scrollY || document.documentElement.scrollTop || 0),
            qId: m.qId || '',
            label: m.label || ''
          };
      returnSnapshot = snap;
      const retLabel = snap.label || (snap.viewId === 'qbank' ? 'প্রশ্ন ব্যাংক' : (snap.viewId === 'battle' ? 'পরীক্ষা/ব্যাটেল' : 'আগের পেজ'));
      const pill = ensureReturnPill();
      pill.textContent = `← ${retLabel}-এ ফিরে যাও`;
      pill.classList.remove('hidden');

      if (window.PallaQBankAPI) {
        window.PallaQBankAPI.openFormulaView({
          fromJump: true,
          returnLabel: retLabel,
          returnQId: snap.qId || '',
          returnScrollTop: snap.scrollTop
        });
      }

      let tries = 0;
      const attempt = () => {
        tries++;
        const focused = (window.PallaFormulaAPI && typeof window.PallaFormulaAPI.focusFormula === 'function')
          ? window.PallaFormulaAPI.focusFormula(formulaId, m.fallbackHint)
          : { ok: false, reason: 'no-api' };
        if (!focused.ok && focused.reason === 'hydrating' && tries < 25) {
          setTimeout(attempt, 100);
          return;
        }
        const resolvedFid = (focused.ok && focused.formulaId) || formulaId;
        const resolvedKey = (focused.ok && focused.chapterKey) || chapterKey;

        requestAnimationFrame(() => {
          if (resolvedKey && window.PallaFormulaVirtual) {
            window.PallaFormulaVirtual.mountTopicByKey(resolvedKey);
          }
          if (window.PallaBreadcrumb && typeof window.PallaBreadcrumb.selectTopic === 'function' && resolvedKey && resolvedFid) {
            window.PallaBreadcrumb.selectTopic(resolvedFid, resolvedKey);
            setTimeout(() => highlightFormulaTarget(resolvedFid), 380);
          } else {
            const target = highlightFormulaTarget(resolvedFid);
            if (target) {
              const stack = document.getElementById('formula-chrome-stack');
              const off = stack ? stack.getBoundingClientRect().height : 80;
              const y = Math.max(0, target.getBoundingClientRect().top + (window.pageYOffset || 0) - off - 6);
              window.scrollTo({ top: y, behavior: 'auto' });
            }
          }
        });
      };
      setTimeout(attempt, 60);
    }

    function openForQuestion(q, meta) {
      const res = resolveFormulasForQuestion(q, 3);
      if (res.formulas && res.formulas.length) {
        const primary = res.formulas[0];
        const chKey = `${primary.subject || 'physics'}__${primary.paper || '1'}__${stripChapterSuffix(primary.topic)}`;
        deepLinkToFormula(primary.id, chKey, { ...(meta || {}), fallbackHint: { subject: primary.subject, topic: stripChapterSuffix(primary.topic) } });
        return { ok: true, mode: res.mode, formula: primary, score: res.bestScore };
      }
      // Still open Formula View with return stack preserved even if no exact formula linked!
      const curView = (window.PallaRouter && window.PallaRouter.getCurrentView) ? window.PallaRouter.getCurrentView() : 'qbank';
      const retLabel = (meta && meta.label) || (curView === 'qbank' ? 'প্রশ্ন ব্যাংক' : 'আগের পেজ');
      const pill = ensureReturnPill();
      pill.textContent = `← ${retLabel}-এ ফিরে যাও`;
      pill.classList.remove('hidden');
      if (window.PallaQBankAPI) window.PallaQBankAPI.openFormulaView({ returnLabel: retLabel, returnQId: meta?.qId || '', returnScrollTop: meta?.scrollTop || 0 });
      return { ok: false, mode: 'none' };
    }

    function renderBridgeForQuestion(q) {
      const expBody = document.getElementById('battle-explanation-body');
      if (!expBody || !q) return;
      let box = document.getElementById('palla-formula-bridge-box');
      if (box) box.remove();
      box = document.createElement('div');
      box.id = 'palla-formula-bridge-box';

      const topics = getItemTopics(q);
      const exams = getItemExams(q);
      const attrHtml = [
        ...topics.map((t) => `<span class="qbe-card-badge qbe-topic-badge">${esc([SUBJ_LBL[t.subject] || t.subject, PAPER_LBL[t.paper] || '', t.chapter || t.topic].filter(Boolean).join(' › '))}</span>`),
        ...exams.map((ex) => `<span class="qbe-card-badge qbe-exam-badge">${esc([ex.university, ex.year].filter(Boolean).join(' '))}</span>`)
      ].join('');

      const res = resolveFormulasForQuestion(q, 3);
      let fHtml = '';
      if (res.mode === 'none') {
        fHtml = `<div style="font-size:11.5px;color:#94a3b8;">এই প্রশ্নে সরাসরি সূত্র লিঙ্ক নেই — সংশ্লিষ্ট টপিকের মূল তথ্য দেখো।</div>`;
      } else {
        const primary = res.formulas[0];
        const chKey = `${primary.subject || 'physics'}__${primary.paper || '1'}__${stripChapterSuffix(primary.topic)}`;
        const badgeLbl = res.mode === 'exact' ? 'সংশ্লিষ্ট সূত্র (লিঙ্কড)' : (res.mode === 'matched' ? 'একদম মিলানো সূত্র' : 'টপিক থেকে মিলানো সূত্র');
        const varsHtml = (Array.isArray(primary.vars) && primary.vars.length)
          ? `<div style="font-size:11px;color:#cbd5e1;">${primary.vars.map((v) => `<strong>${esc(v[0])}</strong>: ${esc(v[1] || '')}`).join(' • ')}</div>`
          : '';
        const extraMatches = res.formulas.slice(1);
        const relHtml = extraMatches.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px;">${extraMatches.map((r) => `<button type="button" class="qbe-card-badge qbe-topic-badge pfb-rel-btn" style="cursor:pointer;" data-fid="${esc(r.id)}" data-chkey="${esc(`${r.subject || 'physics'}__${r.paper || '1'}__${stripChapterSuffix(r.topic)}`)}">→ ${esc(r.title)}</button>`).join('')}</div>`
          : '';
        fHtml = `
          <div class="pfb-formula-card">
            <div style="font-size:10px;font-weight:800;color:#38bdf8;">${badgeLbl}</div>
            <div style="font-weight:800;">${esc(primary.title || '')}</div>
            <div class="math-render" style="font-size:13px;">$$${String(primary.latex || '').replace(/^\$\$|\$\$$/g, '')}$$</div>
            ${varsHtml}
            ${primary.tip ? `<div style="font-size:11px;color:#fcd34d;">সতর্কতা: ${esc(primary.tip)}</div>` : ''}
            ${relHtml}
            <button type="button" class="pfb-jump-btn" id="pfb-deep-link-btn" data-fid="${esc(primary.id)}" data-chkey="${esc(chKey)}">এই সূত্র ভান্ডারে দেখো →</button>
          </div>`;
      }
      box.innerHTML = `<div class="pfb-attr-strip">${attrHtml}</div>${fHtml}`;
      expBody.appendChild(box);
      const qLabel = q.number ? `প্রশ্ন #${bn(q.number)}` : 'প্রশ্ন উত্তর';
      box.querySelectorAll('#pfb-deep-link-btn, .pfb-rel-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          deepLinkToFormula(e.currentTarget.dataset.fid, e.currentTarget.dataset.chkey, { label: qLabel, qId: q.id || '', fromView: 'battle', scrollTop: window.scrollY || 0 });
        });
      });
      if (typeof window.renderMathInElement === 'function') {
        try { window.renderMathInElement(box, { output: 'html', delimiters: [{ left: '$$', right: '$$', display: false }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {}
      }
    }

    window.PallaQBankExt = {
      matchesFilter,
      onRenderQBank: ensureQBankUI,
      setFilters: (f) => { Object.assign(qbState, f); if (window.PallaQBankAPI) window.PallaQBankAPI.render(); },
      getFilters: () => ({ ...qbState }),
      getIndex: rebuildIndex,
      buildSampleJson,
      buildAiTaggingPrompt
    };
    window.PallaFormulaBridge = {
      renderForQuestion: renderBridgeForQuestion,
      resolveFormulasForQuestion,
      deepLinkToFormula,
      openForQuestion
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureQBankUI, { once: true });
    else setTimeout(ensureQBankUI, 120);
  })();
  