/* Palla Universal Auto-Hide Sticky Header Controller (v76)
 * Same buttery 1:1 GPU-composited hide-on-scroll-down / reveal-on-scroll-up behavior as সূত্র ভান্ডার,
 * shared cleanly across Question Bank (#palla-qb-top-chrome), Flowchart Vault (#fl-top-chrome),
 * Graph Vault (#gr-top-chrome), and any other opted-in [data-palla-autohide] header.
 * Zero layout reads inside scroll handler (height cached via ResizeObserver).
 */
(function () {
  'use strict';

  const TARGET_IDS = ['palla-qb-top-chrome', 'fl-top-chrome', 'gr-top-chrome'];
  const items = new Map();
  let lastY = 0;
  let rafId = 0;

  function injectStyles() {
    if (document.getElementById('palla-ahh-style')) return;
    const st = document.createElement('style');
    st.id = 'palla-ahh-style';
    st.textContent = `
      .palla-ahh-sticky {
        position:sticky; top:0; z-index:42;
        background:rgba(10,15,28,0.96);
        border-bottom:1px solid rgba(148,163,184,0.16);
        padding:8px 10px; border-radius:0 0 14px 14px;
        will-change:transform;
        transform:translate3d(0, 0, 0);
        transition:none;
      }
      @media (max-width:1023px) {
        .palla-ahh-sticky { top:var(--mob-top-h, 52px); border-radius:0 0 12px 12px; padding:6px 8px; }
        .view-section { padding-bottom:136px; }
      }
      /* Prevent floating PWA install banner from occluding cards on ultra-narrow/short phones (320x568 / 844x390) */
      @media (max-width:380px), (max-height:620px) {
        #palla-mob-install-bar { display:none !important; }
      }
      html.light-mode .palla-ahh-sticky {
        background:rgba(255,255,255,0.97);
        border-bottom-color:#cbd5e1;
        box-shadow:0 4px 14px rgba(15,23,42,0.06);
      }
      #palla-qb-top-chrome.palla-ahh-sticky { padding:6px 8px; border-radius:12px; }
      html.shanto-mode .palla-ahh-sticky { transform:translate3d(0,0,0) !important; }
      @media (prefers-reduced-motion: reduce) { .palla-ahh-sticky { transition:none !important; } }
    `;
    document.head.appendChild(st);
  }

  function isHeaderLockedOpen(el) {
    if (!el) return true;
    const ae = document.activeElement;
    if (ae && el.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    if (document.querySelector('.pqb-popover, .pqb-ms-pop, #pqb-fs-backdrop, #palla-qp-card')) return true;
    const mm = document.getElementById('palla-qb-more-menu');
    if (mm && !mm.classList.contains('hidden')) return true;
    return false;
  }

  function register(el) {
    if (!el || items.has(el)) return;
    el.classList.add('palla-ahh-sticky');
    const rec = { el, h: Math.max(48, el.offsetHeight || 88), offset: 0 };
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        const nh = el.offsetHeight;
        if (nh > 0) rec.h = nh;
      });
      ro.observe(el);
      rec.ro = ro;
    }
    items.set(el, rec);
  }

  function discover() {
    TARGET_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) register(el);
    });
    document.querySelectorAll('[data-palla-autohide]').forEach(register);
  }

  function resetAll() {
    items.forEach((rec) => {
      rec.offset = 0;
      rec.el.style.transform = 'translate3d(0, 0, 0)';
    });
    lastY = window.scrollY || document.documentElement.scrollTop || 0;
  }

  function tick() {
    rafId = 0;
    if (window.PallaUnifiedCommandBar) return;
    const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    const dy = y - lastY;
    lastY = y;
    const shanto = document.documentElement.classList.contains('shanto-mode');

    items.forEach((rec) => {
      const sec = rec.el.closest('.view-section');
      if (sec && sec.classList.contains('hidden')) {
        if (rec.offset !== 0) { rec.offset = 0; rec.el.style.transform = 'translate3d(0, 0, 0)'; }
        return;
      }
      if (shanto || y <= 8 || isHeaderLockedOpen(rec.el)) {
        if (rec.offset !== 0) { rec.offset = 0; rec.el.style.transform = 'translate3d(0, 0, 0)'; }
        return;
      }
      const maxHide = rec.h + 10;
      const next = Math.max(0, Math.min(maxHide, rec.offset + dy));
      if (Math.abs(next - rec.offset) > 0.15) {
        rec.offset = next;
        rec.el.style.transform = `translate3d(0, ${(-next).toFixed(2)}px, 0)`;
      }
    });
  }

  function onScroll() {
    // A deferred bundle can install the unified controller after init.
    if (window.PallaUnifiedCommandBar) {
      window.removeEventListener('scroll', onScroll);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function init() {
    injectStyles();
    discover();
    lastY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    if (!window.PallaUnifiedCommandBar) window.addEventListener('scroll', onScroll, { passive: true });
    // Re-reset cleanly whenever switching views
    const obs = new MutationObserver(() => {
      discover();
      resetAll();
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      obs.observe(sec, { attributes: true, attributeFilter: ['class'] });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.PallaAutoHideHeader = { register, discover, resetAll };
})();
