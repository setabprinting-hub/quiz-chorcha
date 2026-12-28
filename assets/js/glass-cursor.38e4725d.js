/* ============================================================================
   Palla 3D Optical Rounded Glass Cursor Studio
   - ZERO glow, ZERO ambient blob, ZERO neon drop-shadow, ZERO click flash
   - 7 famous-website-inspired optical presets (default: vision-glass)
   - True 2nd-order spring-damper solver (auto-pauses when settled -> 0% idle CPU)
   - Full Light/Dark adaptive bevels, crystal clear readable center
   - Mobile / Touch safe: disables floating cursor, optional hairline tap ripple
   ============================================================================ */
(function () {
  'use strict';

  const PREF_KEY = 'palla_glass_cursor_v1';
  const LEGACY_KEYS = ['palla_cursor_mode_v1', 'palla_cursor_prefs_v2'];

  const PRESETS = [
    { id: 'vision-glass', name: 'Vision Glass', sub: 'Apple/VisionOS স্কোয়ার্কল', defRound: 11, defW: 26, defH: 26 },
    { id: 'linear-ring',  name: 'Linear Ring',  sub: 'Linear/Stripe হেয়ারলাইন রিং', defRound: 999, defW: 24, defH: 24 },
    { id: 'arc-pill',     name: 'Arc Pill',     sub: 'Arc/Raycast ক্যাপসুল মরফ', defRound: 999, defW: 32, defH: 20 },
    { id: 'framer-tag',   name: 'Framer Tag',   sub: 'Framer পয়েন্টার + মাইক্রো ট্যাগ', defRound: 8, defW: 20, defH: 20 },
    { id: 'lusion-drop',  name: 'Lusion Drop',  sub: 'ফ্লুইড গ্লাস ড্রপ + ইনর্শিয়া', defRound: 999, defW: 28, defH: 28 },
    { id: 'notion-beam',  name: 'Notion Beam',  sub: 'রিডিং বিম (সূত্র ও বাংলা)', defRound: 6, defW: 8, defH: 28 },
    { id: 'native',       name: 'সিস্টেম কার্সর', sub: 'ডিফল্ট OS কার্সর', defRound: 0, defW: 0, defH: 0 }
  ];

  const PHYSICS_MAP = {
    tight:   { k: 680, d: 50, m: 1.0 },
    fluid:   { k: 340, d: 29, m: 1.0 },
    elastic: { k: 260, d: 18, m: 1.0 }
  };

  const SIZE_MULT = { sm: 0.84, md: 1.0, lg: 1.24 };

  const TINT_MAP = {
    crystal: { darkBg: 'rgba(255,255,255,0.055)', lightBg: 'rgba(255,255,255,0.12)', darkRim: 'rgba(255,255,255,0.44)', lightRim: 'rgba(15,23,42,0.28)', dotDark: '#f8fafc', dotLight: '#0f172a' },
    warm:    { darkBg: 'rgba(254,243,199,0.06)',  lightBg: 'rgba(254,243,199,0.18)', darkRim: 'rgba(253,230,138,0.42)', lightRim: 'rgba(120,53,15,0.26)',  dotDark: '#fef3c7', dotLight: '#451a03' },
    slate:   { darkBg: 'rgba(203,213,225,0.06)',  lightBg: 'rgba(100,116,139,0.09)', darkRim: 'rgba(203,213,225,0.4)',  lightRim: 'rgba(51,65,85,0.3)',    dotDark: '#e2e8f0', dotLight: '#1e293b' },
    maroon:  { darkBg: 'rgba(244,63,94,0.045)',   lightBg: 'rgba(159,18,57,0.06)',   darkRim: 'rgba(253,164,175,0.44)', lightRim: 'rgba(159,18,57,0.32)',  dotDark: '#fda4af', dotLight: '#9f1239' }
  };

  const DEFAULT_PREFS = {
    preset: 'vision-glass',
    roundness: 11,      // 4..24 (or 999 pill via preset)
    depth: 58,          // 0..100 bevel & subtle physical shadow
    frost: 'clear',     // 'clear' | 'frost' | 'lens'
    size: 'md',         // 'sm' | 'md' | 'lg'
    tint: 'crystal',    // 'crystal' | 'warm' | 'slate' | 'maroon'
    physics: 'fluid',   // 'tight' | 'fluid' | 'elastic'
    hoverMorph: true,
    hoverTag: true,
    clickStyle: 'ring', // 'tuck' | 'ring' | 'double' | 'off'
    touchRipple: true
  };

  let prefs = { ...DEFAULT_PREFS };
  function loadPrefs() {
    try { LEGACY_KEYS.forEach((k) => localStorage.removeItem(k)); } catch (e) {}
    try {
      const s = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (s && typeof s === 'object') {
        if (PRESETS.some((p) => p.id === s.preset)) prefs.preset = s.preset;
        if (Number.isFinite(Number(s.roundness))) prefs.roundness = Math.max(4, Math.min(999, Number(s.roundness)));
        if (Number.isFinite(Number(s.depth))) prefs.depth = Math.max(0, Math.min(100, Number(s.depth)));
        if (['clear', 'frost', 'lens'].includes(s.frost)) prefs.frost = s.frost;
        if (['sm', 'md', 'lg'].includes(s.size)) prefs.size = s.size;
        if (TINT_MAP[s.tint]) prefs.tint = s.tint;
        if (PHYSICS_MAP[s.physics]) prefs.physics = s.physics;
        if (typeof s.hoverMorph === 'boolean') prefs.hoverMorph = s.hoverMorph;
        if (typeof s.hoverTag === 'boolean') prefs.hoverTag = s.hoverTag;
        if (['tuck', 'ring', 'double', 'off'].includes(s.clickStyle)) prefs.clickStyle = s.clickStyle;
        if (typeof s.touchRipple === 'boolean') prefs.touchRipple = s.touchRipple;
      }
    } catch (e) {}
  }
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function removeLegacyGlowNodes() {
    ['palla-custom-cursor', 'palla-cursor-wave', 'palla-cursor-modal'].forEach((id) => {
      document.getElementById(id)?.remove();
    });
    document.querySelectorAll('.palla-click-ring').forEach((n) => n.remove());
    document.documentElement.classList.remove('palla-cursor-on');
    document.documentElement.removeAttribute('data-palla-glow');
  }

  const isFinePointer = () => Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const isReduced = () => document.documentElement.classList.contains('shanto-mode') || Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let rootEl = null;
  let shellEl = null;
  let dotEl = null;
  let tagEl = null;
  let ptrSvgWrap = null;

  // Physics state (x, y, vx, vy) + target (tx, ty) + morph box
  const sim = {
    x: -200, y: -200, vx: 0, vy: 0,
    tx: -200, ty: -200,
    w: 26, h: 26, tw: 26, th: 26,
    tr: 11,
    pressScale: 1,
    tPress: 1,
    raf: 0,
    lastTs: 0,
    visible: false,
    hoveredEl: null,
    morphRect: null,
    overText: false
  };

  function resolveHoverTag(el) {
    if (!el || !el.closest) return '';
    if (el.closest('[data-pqb-reset], #qbank-reset-marks-btn')) return 'রিসেট';
    if (el.closest('[data-pqb-goto-graph], .formula-graph-link-btn, [data-cv-open="graph"]')) return 'গ্রাফ';
    if (el.closest('[data-pqb-goto-formula], [data-cv-open="formula"]')) return 'সূত্র';
    if (el.closest('[data-pqb-goto-flow], [data-cv-open="flow"]')) return 'ফ্লোচার্ট';
    if (el.closest('[data-pqb-bookmark]')) return 'বুকমার্ক';
    if (el.closest('.pqb-opt')) return 'উত্তর';
    if (el.closest('[data-pqb-edit]')) return 'এডিট';
    if (el.closest('button, a, [role="button"]')) return 'খোলো';
    return '';
  }

  function buildDom() {
    if (rootEl) return;
    rootEl = document.createElement('div');
    rootEl.id = 'palla-glass-cursor';
    rootEl.setAttribute('aria-hidden', 'true');

    shellEl = document.createElement('div');
    shellEl.className = 'pgc-shell';

    ptrSvgWrap = document.createElement('div');
    ptrSvgWrap.style.cssText = 'position:absolute;top:0;left:0;display:none;transform-origin:3px 2px;';
    ptrSvgWrap.innerHTML = '<svg class="pgc-pointer-svg" viewBox="0 0 24 24" fill="none"><path d="M4 3L19 10.5L12.2 12.6L9.2 19.5L4 3Z" fill="rgba(255,255,255,0.16)" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

    tagEl = document.createElement('span');
    tagEl.className = 'pgc-tag';

    rootEl.appendChild(shellEl);
    rootEl.appendChild(ptrSvgWrap);
    rootEl.appendChild(tagEl);

    dotEl = document.createElement('div');
    dotEl.className = 'pgc-dot';
    dotEl.setAttribute('aria-hidden', 'true');

    document.body.appendChild(rootEl);
    document.body.appendChild(dotEl);
  }

  function getBaseSize() {
    const p = PRESETS.find((x) => x.id === prefs.preset) || PRESETS[0];
    const m = SIZE_MULT[prefs.size] || 1;
    return { w: Math.round(p.defW * m), h: Math.round(p.defH * m), p };
  }

  function applyVisualTokens() {
    if (!rootEl || !shellEl || !dotEl) return;
    const enabled = isFinePointer() && prefs.preset !== 'native' && !document.documentElement.classList.contains('shanto-mode');
    document.documentElement.classList.toggle('palla-glass-cursor-active', enabled);
    if (!enabled) {
      rootEl.classList.remove('is-visible');
      dotEl.classList.remove('is-visible');
      if (sim.raf) { cancelAnimationFrame(sim.raf); sim.raf = 0; }
      return;
    }

    const isLight = document.documentElement.classList.contains('light-mode');
    const tint = TINT_MAP[prefs.tint] || TINT_MAP.crystal;
    const d = prefs.depth / 100; // 0..1
    const base = getBaseSize();

    // Shell optical material (crystal clear readable center, NO glow!)
    const bg = prefs.frost === 'frost'
      ? (isLight ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.09)')
      : (prefs.frost === 'lens'
          ? (isLight ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)')
          : (isLight ? tint.lightBg : tint.darkBg));
    const frostCss = prefs.frost === 'frost'
      ? 'blur(6px) saturate(1.15)'
      : (prefs.frost === 'lens' ? 'contrast(1.06) brightness(1.05)' : 'none');

    const rim = isLight ? tint.lightRim : tint.darkRim;
    const radius = (prefs.preset === 'linear-ring' || prefs.preset === 'arc-pill' || prefs.preset === 'lusion-drop')
      ? 999
      : (prefs.preset === 'notion-beam' ? 6 : prefs.roundness);

    shellEl.style.setProperty('--pgc-bg', bg);
    shellEl.style.setProperty('--pgc-rim', rim);
    shellEl.style.setProperty('--pgc-radius', `${radius}px`);
    shellEl.style.setProperty('--pgc-frost', frostCss);
    shellEl.style.setProperty('--pgc-glint', String((0.1 + d * 0.28).toFixed(2)));
    shellEl.style.setProperty('--pgc-spec-top', isLight ? `rgba(255,255,255,${(0.6 + d * 0.35).toFixed(2)})` : `rgba(255,255,255,${(0.28 + d * 0.45).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-left', isLight ? `rgba(255,255,255,${(0.38 + d * 0.3).toFixed(2)})` : `rgba(255,255,255,${(0.16 + d * 0.25).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-bot', isLight ? `rgba(15,23,42,${(0.08 + d * 0.2).toFixed(2)})` : `rgba(0,0,0,${(0.2 + d * 0.32).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-right', isLight ? `rgba(15,23,42,${(0.06 + d * 0.14).toFixed(2)})` : `rgba(0,0,0,${(0.14 + d * 0.24).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-elev-y', `${(1 + d * 7).toFixed(1)}px`);
    shellEl.style.setProperty('--pgc-elev-blur', `${(3 + d * 12).toFixed(1)}px`);
    shellEl.style.setProperty('--pgc-elev-a', isLight ? (0.08 + d * 0.14).toFixed(2) : (0.16 + d * 0.28).toFixed(2));
    dotEl.style.setProperty('--pgc-dot', isLight ? tint.dotLight : tint.dotDark);
    rootEl.style.color = isLight ? '#0f172a' : '#f8fafc';

    // Preset visibility rules
    const isFramer = prefs.preset === 'framer-tag';
    shellEl.style.display = isFramer ? 'none' : 'block';
    ptrSvgWrap.style.display = isFramer ? 'block' : 'none';
    dotEl.style.display = (isFramer || prefs.preset === 'notion-beam') ? 'none' : 'block';
    if (!prefs.hoverTag || !isFramer) tagEl.classList.remove('is-shown');

    if (!sim.morphRect) {
      sim.tw = base.w; sim.th = base.h; sim.tr = radius;
      shellEl.style.width = `${base.w}px`;
      shellEl.style.height = `${base.h}px`;
    }
    shellEl.style.borderWidth = prefs.preset === 'linear-ring' ? '1.15px' : '1px';
  }

  function tick(ts) {
    if (!sim.lastTs) sim.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - sim.lastTs) / 1000));
    sim.lastTs = ts;

    const ph = isReduced() ? PHYSICS_MAP.tight : (PHYSICS_MAP[prefs.physics] || PHYSICS_MAP.fluid);
    const tgtX = sim.morphRect ? (sim.morphRect.left + sim.morphRect.width / 2) : sim.tx;
    const tgtY = sim.morphRect ? (sim.morphRect.top + sim.morphRect.height / 2) : sim.ty;

    // 2nd-order spring-damper solver
    const ax = (ph.k * (tgtX - sim.x) - ph.d * sim.vx) / ph.m;
    const ay = (ph.k * (tgtY - sim.y) - ph.d * sim.vy) / ph.m;
    sim.vx += ax * dt;
    sim.vy += ay * dt;
    sim.x += sim.vx * dt;
    sim.y += sim.vy * dt;

    sim.pressScale += (sim.tPress - sim.pressScale) * Math.min(1, dt * 22);

    // Smooth velocity stretch ONLY for fluid glass droplet preset
    let rot = 0, sx = sim.pressScale, sy = sim.pressScale;
    if (prefs.preset === 'lusion-drop' && !sim.morphRect && !isReduced()) {
      const speed = Math.hypot(sim.vx, sim.vy);
      if (speed > 45) {
        const stretch = Math.min(0.32, speed / 2600);
        sx = sim.pressScale * (1 + stretch);
        sy = sim.pressScale * (1 - stretch * 0.55);
        rot = Math.atan2(sim.vy, sim.vx) * (180 / Math.PI);
      }
    }

    const halfW = sim.tw / 2;
    const halfH = sim.th / 2;
    if (prefs.preset === 'framer-tag') {
      rootEl.style.transform = `translate3d(${(sim.x - 3).toFixed(2)}px, ${(sim.y - 2).toFixed(2)}px, 0)`;
      ptrSvgWrap.style.transform = `scale(${sim.pressScale.toFixed(3)})`;
    } else {
      rootEl.style.transform = `translate3d(${sim.x.toFixed(2)}px, ${sim.y.toFixed(2)}px, 0)`;
      shellEl.style.transform = `translate3d(${(-halfW).toFixed(1)}px, ${(-halfH).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scaleX(${sx.toFixed(3)}) scaleY(${sy.toFixed(3)})`;
    }

    const settledPos = Math.abs(tgtX - sim.x) < 0.25 && Math.abs(tgtY - sim.y) < 0.25 && Math.abs(sim.vx) < 0.6 && Math.abs(sim.vy) < 0.6;
    const settledPress = Math.abs(sim.tPress - sim.pressScale) < 0.008;
    if (settledPos && settledPress) {
      sim.raf = 0;
      sim.lastTs = 0;
    } else {
      sim.raf = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!sim.raf && prefs.preset !== 'native' && isFinePointer() && !document.documentElement.classList.contains('shanto-mode')) {
      sim.lastTs = 0;
      sim.raf = requestAnimationFrame(tick);
    }
  }

  function spawnClickEffect(x, y, isTouch) {
    if (isReduced()) return;
    if (isTouch) {
      if (!prefs.touchRipple) return;
      const el = document.createElement('span');
      el.className = 'pgc-touch-ripple';
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 390);
      return;
    }
    if (prefs.clickStyle === 'tuck' || prefs.clickStyle === 'ring' || prefs.clickStyle === 'double') {
      sim.tPress = prefs.clickStyle === 'tuck' ? 0.8 : 0.88;
      wake();
    }
    if (prefs.clickStyle === 'ring' || prefs.clickStyle === 'double') {
      const r1 = document.createElement('span');
      r1.className = 'pgc-ring';
      r1.style.left = `${x}px`; r1.style.top = `${y}px`;
      document.body.appendChild(r1);
      setTimeout(() => r1.remove(), 420);
      if (prefs.clickStyle === 'double') {
        const r2 = document.createElement('span');
        r2.className = 'pgc-ring is-second';
        r2.style.left = `${x}px`; r2.style.top = `${y}px`;
        document.body.appendChild(r2);
        setTimeout(() => r2.remove(), 560);
      }
    }
  }

  function updateMorphTarget(target) {
    const base = getBaseSize();
    const isText = Boolean(target && target.closest && target.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]'));
    sim.overText = isText;
    document.documentElement.classList.toggle('palla-cursor-text-hover', isText);
    if (isText) {
      sim.morphRect = null;
      if (rootEl) rootEl.classList.remove('is-visible');
      if (dotEl) dotEl.classList.remove('is-visible');
      return;
    }

    const intEl = (prefs.hoverMorph && target && target.closest)
      ? target.closest('button, a, [role="button"], .pqb-subj-pill, .pqb-facet-pill, .palla-link-chip, .pcs-preview-btn')
      : null;

    if (prefs.preset === 'framer-tag') {
      const lbl = prefs.hoverTag ? resolveHoverTag(target) : '';
      if (lbl) {
        tagEl.textContent = lbl;
        tagEl.classList.add('is-shown');
      } else {
        tagEl.classList.remove('is-shown');
      }
      sim.morphRect = null;
      return;
    }

    if (intEl && (prefs.preset === 'linear-ring' || prefs.preset === 'arc-pill' || prefs.preset === 'vision-glass')) {
      const r = intEl.getBoundingClientRect();
      if (r.width >= 16 && r.width <= 260 && r.height >= 16 && r.height <= 90) {
        const pad = prefs.preset === 'linear-ring' ? 3 : 2;
        sim.morphRect = { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
        sim.tw = sim.morphRect.width;
        sim.th = sim.morphRect.height;
        const br = parseFloat(getComputedStyle(intEl).borderRadius) || 10;
        sim.tr = Math.min(999, br + pad);
        shellEl.style.width = `${Math.round(sim.tw)}px`;
        shellEl.style.height = `${Math.round(sim.th)}px`;
        shellEl.style.borderRadius = `${Math.round(sim.tr)}px`;
        return;
      }
    }

    if (sim.morphRect || sim.tw !== base.w || sim.th !== base.h) {
      sim.morphRect = null;
      sim.tw = base.w;
      sim.th = base.h;
      const rad = (prefs.preset === 'linear-ring' || prefs.preset === 'arc-pill' || prefs.preset === 'lusion-drop')
        ? 999
        : (prefs.preset === 'notion-beam' ? 6 : prefs.roundness);
      shellEl.style.width = `${base.w}px`;
      shellEl.style.height = `${base.h}px`;
      shellEl.style.borderRadius = `${rad}px`;
    }
  }

  function wireEvents() {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || prefs.preset === 'native' || !isFinePointer()) return;
      sim.tx = e.clientX;
      sim.ty = e.clientY;
      // Precision dot tracks mouse 1:1 with zero lag
      dotEl.style.transform = `translate3d(${sim.tx.toFixed(1)}px, ${sim.ty.toFixed(1)}px, 0)`;
      updateMorphTarget(e.target);
      if (!sim.overText && !document.documentElement.classList.contains('shanto-mode')) {
        if (!sim.visible) {
          sim.x = sim.tx; sim.y = sim.ty; sim.vx = 0; sim.vy = 0;
          sim.visible = true;
        }
        rootEl.classList.add('is-visible');
        dotEl.classList.add('is-visible');
      }
      wake();
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        spawnClickEffect(e.clientX, e.clientY, true);
        return;
      }
      if (e.pointerType !== 'mouse' || prefs.preset === 'native' || !isFinePointer()) return;
      spawnClickEffect(e.clientX, e.clientY, false);
    }, { passive: true });

    document.addEventListener('pointerup', () => {
      sim.tPress = 1;
      wake();
    }, { passive: true });

    document.addEventListener('scroll', () => {
      if (sim.morphRect) { sim.morphRect = null; updateMorphTarget(null); }
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      sim.visible = false;
      sim.morphRect = null;
      rootEl?.classList.remove('is-visible');
      dotEl?.classList.remove('is-visible');
    });

    // Re-adapt rim/bevel contrast immediately when theme toggles
    const mo = new MutationObserver(() => applyVisualTokens());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---- Interactive Cursor Studio Modal (Live 3D Glass Preview, NO Glow Controls!) ---- */
  function openStudio() {
    document.getElementById('palla-cursor-studio-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-cursor-studio-bd';
    bd.className = 'palla-modal-bd';
    document.documentElement.classList.add('palla-modal-open');

    const close = () => {
      bd.remove();
      document.documentElement.classList.remove('palla-modal-open');
    };

    const card = document.createElement('div');
    card.className = 'palla-modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', '3D গ্লাস কার্সর স্টুডিও');
    bd.appendChild(card);

    const draw = () => {
      const seg = (key, opts) => opts.map(([val, lbl]) =>
        `<button type="button" class="pcs-seg-btn ${prefs[key] === val ? 'is-active' : ''}" data-pcs-set="${key}" data-pcs-val="${val}">${lbl}</button>`
      ).join('');
      const mobileHint = !isFinePointer()
        ? '<div style="font-size:11.5px;padding:8px 10px;border-radius:10px;border:1px solid var(--pt-border);background:var(--pt-surface-elev);color:var(--pt-text-muted);">মোবাইলে ফ্লোটিং মাউস কার্সর স্বয়ংক্রিয়ভাবে বন্ধ থাকে। আপনার সেটিংস ডেস্কটপে সিঙ্ক থাকবে ও নিচের <strong>টাচ গ্লাস রিপল</strong> মোবাইলে চালু থাকবে।</div>'
        : '';

      card.innerHTML = `
        <div class="palla-modal-hdr">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span class="palla-ico" style="width:20px;height:20px;color:var(--pt-accent-text);">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l14 6.5L11.5 13 9 19.5 4 4z"/><rect x="13" y="13" width="7" height="7" rx="2.5"/></svg>
            </span>
            <strong style="font-size:14.5px;">3D গ্লাস কার্সর স্টুডিও</strong>
          </div>
          <button type="button" class="palla-peek-close" data-pcs-close aria-label="বন্ধ করো">✕</button>
        </div>
        <div class="palla-modal-body">
          ${mobileHint}
          <div class="pcs-preview-pad">
            <p>এখানে মাউস ঘোরান বা বাটনে হোভার করুন — বাংলা ও সমীকরণ গ্লাসের ভেতর দিয়ে পরিষ্কার দেখা যায় (E = mc², H₂O, ১/২)</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="pcs-preview-btn" data-pqb-goto-graph="1">গ্রাফ দেখুন</button>
              <button type="button" class="pcs-preview-btn" data-pqb-goto-formula="1">সূত্র দেখুন</button>
              <button type="button" class="pcs-preview-btn" data-pqb-reset="1">রিসেট</button>
            </div>
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>প্রিসেট স্টাইল</span><span style="opacity:.75;">কোনো গ্লো নেই</span></div>
            <div class="pcs-preset-grid">
              ${PRESETS.map((p) => `<button type="button" class="pcs-preset-card ${prefs.preset === p.id ? 'is-active' : ''}" data-pcs-preset="${p.id}"><strong>${p.name}</strong><span>${p.sub}</span></button>`).join('')}
            </div>
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>কর্নার রাউন্ডনেস</span><span>${prefs.roundness > 100 ? 'পিল' : `${prefs.roundness}px`}</span></div>
            <input type="range" min="4" max="24" step="1" value="${Math.min(24, prefs.roundness)}" data-pcs-range="roundness" style="accent-color:var(--pt-accent);width:100%;" />
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>3D গ্লাস ডেপথ / বেভেল</span><span>${prefs.depth}%</span></div>
            <input type="range" min="0" max="100" step="2" value="${prefs.depth}" data-pcs-range="depth" style="accent-color:var(--pt-accent);width:100%;" />
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>গ্লাস ট্রান্সপারেন্সি / ফ্রস্ট</span></div>
            <div class="pcs-seg">${seg('frost', [['clear', 'ক্রিস্টাল ক্লিয়ার'], ['frost', 'হালকা ফ্রস্ট'], ['lens', 'অপটিক্যাল লেন্স']])}</div>
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>সাইজ ও রিম টিন্ট (হেয়ারলাইন)</span></div>
            <div class="pcs-seg">
              ${seg('size', [['sm', 'ছোট'], ['md', 'স্ট্যান্ডার্ড'], ['lg', 'বড়']])}
              ${seg('tint', [['crystal', 'ক্রিস্টাল'], ['warm', 'ওয়ার্ম'], ['slate', 'স্লেট'], ['maroon', 'মেরুন এজ']])}
            </div>
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>জড়তা / ফিজিক্স (স্প্রিং-ড্যাম্পার)</span></div>
            <div class="pcs-seg">${seg('physics', [['tight', 'জিরো ল্যাগ'], ['fluid', 'ফ্লুইড'], ['elastic', 'ইলাস্টিক ওবল']])}</div>
          </div>

          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>ক্লিক অ্যানিমেশন (জিরো গ্লো)</span></div>
            <div class="pcs-seg">${seg('clickStyle', [['tuck', 'ট্যাকটাইল টাক'], ['ring', 'হেয়ারলাইন রিং'], ['double', 'ডাবল রিং'], ['off', 'বন্ধ']])}</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="hoverMorph" ${prefs.hoverMorph ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> হোভার মরফ / ম্যাগনেটিক আউটলাইন</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="hoverTag" ${prefs.hoverTag ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> Framer মাইক্রো ট্যাগ</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="touchRipple" ${prefs.touchRipple ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> মোবাইল টাচ গ্লাস রিপল</label>
          </div>
        </div>
        <div class="palla-modal-foot">
          <button type="button" class="pcs-seg-btn" data-pcs-reset>ডিফল্ট রিসেট</button>
          <button type="button" class="pcs-seg-btn is-active" data-pcs-close>সম্পন্ন</button>
        </div>
      `;

      card.querySelectorAll('[data-pcs-close]').forEach((b) => { b.onclick = close; });
      card.querySelectorAll('[data-pcs-preset]').forEach((b) => {
        b.onclick = () => {
          const p = PRESETS.find((x) => x.id === b.dataset.pcsPreset);
          prefs.preset = b.dataset.pcsPreset;
          if (p && p.defRound > 0 && p.defRound < 100) prefs.roundness = p.defRound;
          savePrefs(); applyVisualTokens(); draw();
        };
      });
      card.querySelectorAll('[data-pcs-set]').forEach((b) => {
        b.onclick = () => {
          prefs[b.dataset.pcsSet] = b.dataset.pcsVal;
          savePrefs(); applyVisualTokens(); draw();
        };
      });
      card.querySelectorAll('[data-pcs-range]').forEach((inp) => {
        inp.oninput = () => {
          prefs[inp.dataset.pcsRange] = Number(inp.value);
          savePrefs(); applyVisualTokens();
          const lbl = inp.previousElementSibling?.querySelector('span:last-child');
          if (lbl) lbl.textContent = inp.dataset.pcsRange === 'roundness' ? `${inp.value}px` : `${inp.value}%`;
        };
      });
      card.querySelectorAll('[data-pcs-chk]').forEach((chk) => {
        chk.onchange = () => { prefs[chk.dataset.pcsChk] = Boolean(chk.checked); savePrefs(); applyVisualTokens(); };
      });
      card.querySelector('[data-pcs-reset]')?.addEventListener('click', () => {
        prefs = { ...DEFAULT_PREFS }; savePrefs(); applyVisualTokens(); draw();
      });
    };

    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    draw();
    document.body.appendChild(bd);
  }

  function boot() {
    loadPrefs();
    removeLegacyGlowNodes();
    buildDom();
    applyVisualTokens();
    wireEvents();
  }

  window.PallaCursor = {
    openSettings: openStudio,
    cycle: openStudio,
    setMode: (m) => {
      if (PRESETS.some((p) => p.id === m)) prefs.preset = m;
      else if (m === 'off') prefs.preset = 'native';
      else prefs.preset = 'vision-glass';
      savePrefs(); applyVisualTokens();
    },
    setPreset: (id) => { if (PRESETS.some((p) => p.id === id)) { prefs.preset = id; savePrefs(); applyVisualTokens(); } },
    getPrefs: () => ({ ...prefs }),
    getMode: () => prefs.preset,
    getPresets: () => PRESETS.slice(),
    reset: () => { prefs = { ...DEFAULT_PREFS }; savePrefs(); applyVisualTokens(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
