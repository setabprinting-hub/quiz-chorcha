/* ============================================================================
   Palla Unified Header UX, Fullscreen & Mobile Parity Controller (v84)
   1. Injects a sleek compact Fullscreen toggle (⛶) inside QBank, Flowchart &
      Graph headers (works on desktop & mobile, Escape exits cleanly).
   2. Mobile Feature Parity inside QBank's ⋮ menu (#palla-qb-more-menu): surfaces
      desktop-hidden actions (লাইভ রুম, ব্যাখ্যা টগল, এক্সাম সেটিংস, পেজ সাইজ,
      সব নির্বাচন, ফুলস্ক্রিন) directly on phones (< 1024px).
   3. Rock-solid Formula Vault scroll-up header watchdog: guarantees
      #formula-chrome-stack glides back to translate3d(0,0,0) on top load
      (y <= 16) AND whenever scrolling UP, and keeps #formula-table-sticky-hdr
      visible in Book Sheet mode.
   ============================================================================ */
(function () {
  'use strict';

  const ICO_EXPAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  const ICO_EXIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';

  function toggleImmersiveFullscreen() {
    const root = document.documentElement;
    const next = !root.classList.contains('immersive-fullscreen');
    root.classList.toggle('immersive-fullscreen', next);
    try {
      if (next && document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}
    syncFsIcons();
    window.dispatchEvent(new Event('resize'));
    if (window.PallaFormulaChrome && typeof window.PallaFormulaChrome.sync === 'function') {
      try { window.PallaFormulaChrome.sync(); } catch (_) {}
    }
  }

  function syncFsIcons() {
    const active = document.documentElement.classList.contains('immersive-fullscreen');
    document.querySelectorAll('.palla-uh-fs-btn').forEach((b) => {
      b.innerHTML = active ? ICO_EXIT : ICO_EXPAND;
      b.setAttribute('title', active ? 'ফুলস্ক্রিন বন্ধ (Esc)' : 'ফুলস্ক্রিন মোড');
      b.setAttribute('aria-label', active ? 'ফুলস্ক্রিন বন্ধ' : 'ফুলস্ক্রিন মোড');
    });
  }

  function makeFsBtn(id) {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.className = 'palla-uh-fs-btn';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleImmersiveFullscreen();
    });
    return b;
  }

  function injectHeaderFullscreenBtns() {
    // 1) Question Bank header Line 1 (right next to #palla-qb-more-btn)
    const qbMore = document.getElementById('palla-qb-more-btn');
    if (qbMore && !document.getElementById('pqb-uh-fs-btn')) {
      qbMore.insertAdjacentElement('beforebegin', makeFsBtn('pqb-uh-fs-btn'));
    }
    // 2) Flowchart header right cluster
    const flHdr = document.getElementById('fl-top-chrome');
    if (flHdr && !document.getElementById('fl-uh-fs-btn')) {
      const flRight = flHdr.querySelector('.fl-top-r, .flex.items-center.gap-1\\.5.shrink-0') || flHdr.firstElementChild;
      if (flRight) flRight.appendChild(makeFsBtn('fl-uh-fs-btn'));
    }
    // 3) Graph Vault header right cluster (insert cleanly BEFORE ⋮ #graph-more-btn!)
    const grMore = document.getElementById('graph-more-btn');
    if (grMore && !document.getElementById('gr-uh-fs-btn')) {
      grMore.insertAdjacentElement('beforebegin', makeFsBtn('gr-uh-fs-btn'));
    } else {
      const grHdr = document.getElementById('gr-top-chrome');
      if (grHdr && !document.getElementById('gr-uh-fs-btn')) {
        const grRight = document.getElementById('gr-cmd-right') || grHdr.querySelector('.flex.items-center.gap-2, .flex.items-center.gap-1\\.5') || grHdr.firstElementChild;
        if (grRight) grRight.appendChild(makeFsBtn('gr-uh-fs-btn'));
      }
    }
    syncFsIcons();
  }

  function portalMoreMenu() {
    const menu = document.getElementById('palla-qb-more-menu');
    const btn = document.getElementById('palla-qb-more-btn');
    if (!menu || !btn) return;
    if (menu.parentElement !== document.body) {
      document.body.appendChild(menu);
    }
    if (btn.dataset.uhuPortaled) return;
    btn.dataset.uhuPortaled = '1';
    const syncPos = () => {
      if (menu.classList.contains('hidden')) return;
      if (window.innerWidth >= 1024) {
        const r = btn.getBoundingClientRect();
        menu.style.position = 'fixed';
        menu.style.top = Math.min(window.innerHeight - 120, Math.round(r.bottom + 6)) + 'px';
        menu.style.right = Math.max(10, Math.round(window.innerWidth - r.right)) + 'px';
        menu.style.left = 'auto';
        menu.style.bottom = 'auto';
        menu.style.width = '248px';
        menu.style.maxHeight = 'min(72dvh, 520px)';
        menu.style.overflowY = 'auto';
      } else {
        menu.style.position = 'fixed';
        menu.style.left = '10px';
        menu.style.right = '10px';
        menu.style.top = 'auto';
        menu.style.bottom = 'calc(78px + env(safe-area-inset-bottom, 0px))';
        menu.style.width = 'auto';
        menu.style.maxHeight = 'min(68dvh, 520px)';
        menu.style.overflowY = 'auto';
      }
      menu.style.zIndex = '9600';
      menu.scrollTop = 0;
    };
    btn.addEventListener('click', () => requestAnimationFrame(syncPos));
    window.addEventListener('resize', syncPos, { passive: true });
    document.addEventListener('click', (e) => {
      if (!menu.classList.contains('hidden') && !e.target.closest('#palla-qb-more-menu') && !e.target.closest('#palla-qb-more-btn')) {
        menu.classList.add('hidden');
      }
    });
  }

  function injectMobileParityIntoQBankMenu() {
    const menu = document.getElementById('palla-qb-more-menu');
    if (!menu) return;
    portalMoreMenu();
    if (menu.querySelector('.palla-mob-parity-sec')) return;

    const sec = document.createElement('div');
    sec.className = 'palla-mob-parity-sec';
    sec.innerHTML =
      '<div class="palla-mp-lbl">দ্রুত কন্ট্রোল (মোবাইল প্যারিটি)</div>' +
      '<div class="palla-mp-grid">' +
        '<button type="button" class="palla-mp-btn is-accent" data-mp-act="room">⚔ লাইভ রুম</button>' +
        '<button type="button" class="palla-mp-btn" data-mp-act="exp">👁 ব্যাখ্যা টগল</button>' +
        '<button type="button" class="palla-mp-btn" data-mp-act="settings">⚙ এক্সাম সেটিংস</button>' +
        '<button type="button" class="palla-mp-btn" data-mp-act="selall">☑ সব নির্বাচন</button>' +
        '<button type="button" class="palla-mp-btn" data-mp-act="pagesize">☰ পেজ সাইজ</button>' +
        '<button type="button" class="palla-mp-btn" data-mp-act="fs">⛶ ফুলস্ক্রিন</button>' +
      '</div>';

    menu.prepend(sec);
    sec.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mp-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-mp-act');
      menu.classList.add('hidden');
      if (act === 'room') document.getElementById('pqb-launch-room-btn')?.click();
      else if (act === 'exp') document.getElementById('pqb-toggle-exp-btn')?.click();
      else if (act === 'settings') document.getElementById('pqb-exam-settings-btn')?.click();
      else if (act === 'selall') document.getElementById('pqb-select-page-lbl')?.click();
      else if (act === 'fs') toggleImmersiveFullscreen();
      else if (act === 'pagesize') {
        const sel = document.getElementById('pqb-pagesize-sel');
        if (sel) {
          const opts = Array.from(sel.options).map((o) => o.value);
          const idx = (opts.indexOf(sel.value) + 1) % opts.length;
          sel.value = opts[idx];
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          if (typeof window.showToast === 'function') window.showToast(`প্রতি পেজে প্রশ্ন: ${sel.value}টি`, 'info');
        }
      }
    });
  }

  /* ---- Rock-Solid Formula Vault Scroll-Up Auto-Show Watchdog ---- */
  let fLastY = 0;
  let fRaf = 0;
  let fAccumUp = 0;
  let fAccumDn = 0;

  function ensureFormulaStackState() {
    fRaf = 0;
    if (window.PallaUnifiedCommandBar) return;
    const vf = document.getElementById('view-formulas');
    const stack = document.getElementById('formula-chrome-stack');
    if (!vf || vf.classList.contains('hidden') || !stack) return;

    const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    const dy = y - fLastY;
    fLastY = y;

    if (y <= 16) {
      fAccumUp = 0;
      fAccumDn = 0;
      stack.classList.remove('fcs-pe-none');
      stack.classList.add('fcs-visible', 'fcs-auto-anim');
      stack.style.transform = 'translate3d(0, 0, 0)';
      return;
    }

    if (dy < 0) {
      fAccumUp += -dy;
      fAccumDn = 0;
      if (fAccumUp >= 6) {
        stack.classList.remove('fcs-pe-none');
        stack.classList.add('fcs-visible', 'fcs-auto-anim');
        stack.style.transform = 'translate3d(0, 0, 0)';
        // Keep synced table header visible in Book Sheet mode when scrolling up past 140px
        const tblBar = document.getElementById('formula-table-sticky-hdr');
        const hasBookTable = Boolean(vf.querySelector('.formula-book-table'));
        if (tblBar && hasBookTable && y > 140) {
          tblBar.classList.remove('hidden');
          tblBar.classList.add('ftsh-visible');
        }
      }
    } else if (dy > 0) {
      fAccumDn += dy;
      fAccumUp = 0;
      if (fAccumDn >= 20 && y > 80) {
        stack.classList.remove('fcs-visible');
        stack.classList.add('fcs-pe-none', 'fcs-auto-anim');
        stack.style.transform = 'translate3d(0, -108%, 0)';
      }
    }
  }

  function onFormulaWatchScroll() {
    if (!fRaf) fRaf = requestAnimationFrame(ensureFormulaStackState);
  }

  function init() {
    injectHeaderFullscreenBtns();
    injectMobileParityIntoQBankMenu();
    fLastY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);

    if (!window.PallaUnifiedCommandBar) window.addEventListener('scroll', onFormulaWatchScroll, { passive: true });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && document.documentElement.classList.contains('immersive-fullscreen')) {
        document.documentElement.classList.remove('immersive-fullscreen');
        syncFsIcons();
        window.dispatchEvent(new Event('resize'));
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.documentElement.classList.contains('immersive-fullscreen')) {
        toggleImmersiveFullscreen();
      }
    });
    // Re-inject smoothly after dynamic header re-renders (debounced + early exit for 0% scroll/battle overhead!)
    let moTimer = 0;
    const mo = new MutationObserver(() => {
      if (document.getElementById('pqb-uh-fs-btn') && document.getElementById('fl-uh-fs-btn') && document.getElementById('gr-uh-fs-btn') && document.querySelector('#palla-qb-more-menu .palla-mob-parity-sec')) return;
      if (moTimer) return;
      moTimer = setTimeout(() => {
        moTimer = 0;
        injectHeaderFullscreenBtns();
        injectMobileParityIntoQBankMenu();
      }, 150);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Force crisp top:0 formula chrome on view switch into #view-formulas
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-nav="formulas"]')) {
        setTimeout(() => {
          fLastY = Math.max(0, window.scrollY || 0);
          ensureFormulaStackState();
        }, 120);
      }
    }, true);
  }

  window.PallaUnifiedHeader = { toggleFullscreen: toggleImmersiveFullscreen, ensureFormulaStackState };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 200), { once: true });
  } else {
    setTimeout(init, 200);
  }
})();
