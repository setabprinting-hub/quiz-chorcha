// High-refresh analytical 2nd-order spring cursor controller.
// Uses an exact closed-form damped harmonic oscillator ODE so movement, tilt,
// hover lift, squash/stretch, and click rebound stay mathematically identical
// at 60Hz, 90Hz, 120Hz, 144Hz, and 240Hz VRR — zero Euler drift or bounce blowup.
(function () {
  'use strict';

  const PREF_KEY = 'palla_glass_cursor_v3';
  const PRESETS = [
    { id: 'iphone-dark',  name: 'iPhone Dark',  sub: 'স্লিক কালো ডট কার্সর (iPadOS)', defRound: 999, defW: 22, defH: 22 },
    { id: 'vision-glass', name: 'Vision Glass', sub: 'Apple/VisionOS স্কোয়ার্কল', defRound: 11, defW: 26, defH: 26 },
    { id: 'linear-ring',  name: 'Linear Ring',  sub: 'Linear/Stripe হেয়ারলাইন রিং', defRound: 999, defW: 24, defH: 24 },
    { id: 'arc-pill',     name: 'Arc Pill',     sub: 'Arc/Raycast ক্যাপসুল মরফ', defRound: 999, defW: 30, defH: 20 },
    { id: 'framer-tag',   name: 'Glass Arrow',  sub: 'থিম অনুযায়ী রঙিন তীর', defRound: 8, defW: 20, defH: 20 },
    { id: 'lusion-drop',  name: 'Lusion Drop',  sub: 'ফ্লুইড গ্লাস ড্রপ + ইনর্শিয়া', defRound: 999, defW: 26, defH: 26 },
    { id: 'stripe-sheen', name: 'Stripe Sheen', sub: 'প্রিসিশন + নিউট্রাল এজ শীন', defRound: 10, defW: 24, defH: 24 },
    { id: 'notion-beam',  name: 'Notion Beam',  sub: 'রিডিং বিম (সূত্র ও বাংলা)', defRound: 6, defW: 6, defH: 28 },
    { id: 'native',       name: 'সিস্টেম কার্সর', sub: 'ডিফল্ট OS কার্সর', defRound: 0, defW: 0, defH: 0 }
  ];

  // Exact analytical 2nd-order damped harmonic oscillator:
  //   x'' + 2*zeta*omega*x' + omega^2*(x - target) = 0
  // Handles underdamped (zeta < 1), critically damped (zeta = 1), overdamped (zeta > 1).
  function stepSpring(x, v, target, omega, zeta, dt) {
    if (omega <= 0 || dt <= 0) return [target, 0];
    const d = x - target;
    if (zeta < 1 - 1e-4) {
      const wd = omega * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * omega * dt);
      const c = Math.cos(wd * dt);
      const s = Math.sin(wd * dt);
      const b = (v + zeta * omega * d) / wd;
      const nx = target + decay * (d * c + b * s);
      const nv = decay * ((b * wd - zeta * omega * d) * c - (d * wd + zeta * omega * b) * s);
      return [nx, nv];
    }
    if (zeta > 1 + 1e-4) {
      const root = omega * Math.sqrt(zeta * zeta - 1);
      const r1 = -omega * zeta + root;
      const r2 = -omega * zeta - root;
      const c2 = (v - r1 * d) / (r2 - r1);
      const c1 = d - c2;
      const e1 = Math.exp(r1 * dt);
      const e2 = Math.exp(r2 * dt);
      return [target + c1 * e1 + c2 * e2, c1 * r1 * e1 + c2 * r2 * e2];
    }
    const decay = Math.exp(-omega * dt);
    const b = v + omega * d;
    return [target + decay * (d + b * dt), decay * (v - omega * b * dt)];
  }

  const PHYSICS_MAP = {
    snappy:  { label: 'Snappy Spring', omega: 34, zeta: 0.78 },
    fluid:   { label: 'Silky Glide',   omega: 24, zeta: 0.96 },
    elastic: { label: 'Playful Spring', omega: 20, zeta: 0.56 },
    instant: { label: '1:1 Instant',   omega: 0,  zeta: 1.00 },
    custom:  { label: 'Custom Curve',  omega: 30, zeta: 0.72 }
  };

  function resolveSpring(p) {
    if (p.physics === 'custom') {
      return { omega: Math.max(12, Math.min(54, Number(p.springOmega) || 32)), zeta: Math.max(0.38, Math.min(1.25, Number(p.springZeta) || 0.78)) };
    }
    return PHYSICS_MAP[p.physics] || PHYSICS_MAP.snappy;
  }

  function springMetrics(omega, zeta) {
    if (omega <= 0) return { overshootPct: 0, settleMs: 0, path: 'M 0 110 L 4 18 L 280 18', pts: [[0, 0], [1, 1]] };
    const totalT = 0.5;
    const steps = 64;
    let x = 0, v = 0, maxX = 0, settleT = totalT;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * totalT;
      if (i > 0) {
        [x, v] = stepSpring(x, v, 1, omega, zeta, totalT / steps);
      }
      if (x > maxX) maxX = x;
      if (Math.abs(1 - x) > 0.02 || Math.abs(v) > 0.25) settleT = t;
      pts.push([t / totalT, x]);
    }
    const yOf = (val) => (108 - Math.max(-0.08, Math.min(1.28, val)) * 74).toFixed(1);
    const xOf = (u) => (u * 280).toFixed(1);
    const path = pts.map(([u, val], i) => `${i === 0 ? 'M' : 'L'} ${xOf(u)} ${yOf(val)}`).join(' ');
    const overshootPct = Math.max(0, Math.round((maxX - 1) * 1000) / 10);
    const settleMs = Math.min(500, Math.round(settleT * 1000));
    return { overshootPct, settleMs, path, pts, targetY: yOf(1) };
  }

  const SIZE_MULT = { sm: 0.84, md: 1.0, lg: 1.24 };
  const TINT_MAP = {
    obsidian:{ darkBg: 'rgba(15,23,42,0.82)',   lightBg: 'rgba(15,23,42,0.72)',    darkRim: 'rgba(255,255,255,0.62)', lightRim: 'rgba(15,23,42,0.45)',  dotDark: '#0f172a', dotLight: '#0f172a' },
    teal:    { darkBg: 'rgba(16,191,165,0.22)', lightBg: 'rgba(16,191,165,0.18)',  darkRim: 'rgba(94,234,212,0.72)',  lightRim: 'rgba(15,118,110,0.45)', dotDark: '#10bfa5', dotLight: '#0f766e' },
    violet:  { darkBg: 'rgba(121,80,232,0.24)', lightBg: 'rgba(121,80,232,0.18)',  darkRim: 'rgba(196,181,253,0.7)',  lightRim: 'rgba(109,40,217,0.45)', dotDark: '#a78bfa', dotLight: '#6d28d9' },
    sky:     { darkBg: 'rgba(56,189,248,0.22)', lightBg: 'rgba(14,165,233,0.18)',  darkRim: 'rgba(125,211,252,0.72)', lightRim: 'rgba(3,105,161,0.45)',  dotDark: '#38bdf8', dotLight: '#0369a1' },
    crystal: { darkBg: 'rgba(255,255,255,0.055)', lightBg: 'rgba(255,255,255,0.12)', darkRim: 'rgba(255,255,255,0.44)', lightRim: 'rgba(15,23,42,0.28)', dotDark: '#f8fafc', dotLight: '#0f172a' },
    warm:    { darkBg: 'rgba(254,243,199,0.055)', lightBg: 'rgba(254,243,199,0.16)', darkRim: 'rgba(253,230,138,0.4)',  lightRim: 'rgba(120,53,15,0.26)',  dotDark: '#fef3c7', dotLight: '#451a03' },
    slate:   { darkBg: 'rgba(203,213,225,0.055)', lightBg: 'rgba(100,116,139,0.08)', darkRim: 'rgba(203,213,225,0.4)',  lightRim: 'rgba(51,65,85,0.3)',    dotDark: '#e2e8f0', dotLight: '#1e293b' },
    maroon:  { darkBg: 'rgba(244,63,94,0.04)',    lightBg: 'rgba(159,18,57,0.055)',  darkRim: 'rgba(253,164,175,0.44)', lightRim: 'rgba(159,18,57,0.34)',  dotDark: '#fda4af', dotLight: '#9f1239' }
  };

  // Smooth spring movement is ON by default so Glass Arrow follows an expressive curve.
  const DEFAULT_PREFS = {
    preset: 'framer-tag', roundness: 10, depth: 28, frost: 'clear',
    arrowSize: 26, arrowColor: 'theme', arrowHex: '#7854b8',
    size: 'sm', tint: 'slate',
    physics: 'snappy', springOmega: 34, springZeta: 0.78,
    motion: true, tilt: true, echo: true, clickTint: true,
    hoverMorph: false, hoverLift: true, hoverTag: false,
    clickStyle: 'ring', touchRipple: false,
    migratedSpringV4: true
  };

  let prefs = { ...DEFAULT_PREFS };
  function loadPrefs() {
    try {
      ['palla_cursor_mode_v1', 'palla_cursor_prefs_v2', 'palla_glass_cursor_v1', 'palla_glass_cursor_v2'].forEach((k) => {
        localStorage.removeItem(k);
      });
      const s = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (s && typeof s === 'object') {
        if (PRESETS.some((p) => p.id === s.preset)) prefs.preset = s.preset;
        if (Number.isFinite(Number(s.roundness))) prefs.roundness = Math.max(4, Math.min(999, Number(s.roundness)));
        if (Number.isFinite(Number(s.depth))) prefs.depth = Math.max(0, Math.min(100, Number(s.depth)));
        if (['clear', 'frost', 'lens'].includes(s.frost)) prefs.frost = s.frost;
        if (['sm', 'md', 'lg'].includes(s.size)) prefs.size = s.size;
        prefs.arrowSize = Number.isFinite(s.arrowSize) ? Math.max(18, Math.min(44, s.arrowSize)) : { sm: 26, md: 31, lg: 38 }[prefs.size];
        if (['theme', 'ink', 'custom', 'tint'].includes(s.arrowColor)) prefs.arrowColor = s.arrowColor;
        if (/^#[a-f0-9]{6}$/i.test(s.arrowHex)) prefs.arrowHex = s.arrowHex;
        if (Object.hasOwn(TINT_MAP, s.tint)) prefs.tint = s.tint;
        if (PHYSICS_MAP[s.physics]) prefs.physics = s.physics;
        if (Number.isFinite(Number(s.springOmega))) prefs.springOmega = Math.max(12, Math.min(54, Number(s.springOmega)));
        if (Number.isFinite(Number(s.springZeta))) prefs.springZeta = Math.max(0.38, Math.min(1.25, Number(s.springZeta)));
        for (const key of ['motion', 'tilt', 'echo', 'clickTint', 'hoverLift']) {
          if (typeof s[key] === 'boolean') prefs[key] = s[key];
        }
        if (typeof s.hoverMorph === 'boolean') prefs.hoverMorph = s.hoverMorph;
        if (typeof s.hoverTag === 'boolean') prefs.hoverTag = s.hoverTag;
        if (['tuck', 'ring', 'double', 'off'].includes(s.clickStyle)) prefs.clickStyle = s.clickStyle;
        if (typeof s.touchRipple === 'boolean') prefs.touchRipple = s.touchRipple;
        // One-time migration from legacy 'tight' (zero movement spring) to 'snappy' spring.
        if (!s.migratedSpringV4 && (s.physics === 'tight' || !PHYSICS_MAP[s.physics])) {
          prefs.physics = 'snappy';
          prefs.springOmega = 34;
          prefs.springZeta = 0.78;
          prefs.echo = true;
          prefs.hoverLift = true;
          prefs.migratedSpringV4 = true;
          savePrefs();
        }
      }
    } catch (e) {}
  }
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {} }

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const isFine = () => finePointer.matches;
  const canShowCursor = () => isFine() && prefs.preset !== 'native' &&
    !document.documentElement.classList.contains('shanto-mode') &&
    (!document.fullscreenElement || document.fullscreenElement === document.documentElement ||
      document.fullscreenElement === document.body);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => !prefs.motion || reduced.matches || document.documentElement.matches('.shanto-mode,.canvas-quietMotion');

  const INTERACTIVE_SEL = 'button, a[href], [role="button"], .pqb-opt, .battle-option-btn, .finish-person, .pqb-subj-pill, .pqb-facet-pill, .palla-link-chip, .palla-fex-badge, .pcs-preview-btn';

  let rootEl = null, shellEl = null, dotEl = null, tagEl = null, ptrSvgWrap = null;
  const sim = {
    x: -200, y: -200, vx: 0, vy: 0,
    tx: -200, ty: -200,
    lean: 0, vLean: 0,
    stretch: 1, vStretch: 0, stretchAngle: 0,
    hs: 1, vhs: 0, ths: 1,
    ps: 1, vps: 0, tps: 1,
    w: 26, h: 26, vw: 0, vh: 0, tw: 26, th: 26,
    r: 11, vr: 0, tr: 11,
    raf: 0, lastTs: 0,
    vis: false, overText: false,
    cachedMorph: null,
    cachedEl: null
  };

  function resolveTag(el) {
    if (!el?.closest) return '';
    if (el.closest('[data-pqb-reset], #qbank-reset-marks-btn')) return 'রিসেট';
    if (el.closest('[data-pqb-goto-graph], .formula-graph-link-btn, [data-cv-open="graph"]')) return 'গ্রাফ';
    if (el.closest('[data-pqb-goto-formula], [data-cv-open="formula"], .palla-fex-badge')) return 'সূত্র';
    if (el.closest('[data-pqb-goto-flow], [data-cv-open="flow"]')) return 'ফ্লো';
    if (el.closest('[data-pqb-bookmark]')) return 'বুকমার্ক';
    if (el.closest('.pqb-opt, .battle-option-btn')) return 'উত্তর';
    if (el.closest('button, a, [role="button"]')) return 'খোলো';
    return '';
  }

  // Three spring-coupled echo silhouettes for smooth high-refresh motion trail.
  const echoes = [];
  function resetTrail() {
    for (const trail of echoes) {
      trail.x = sim.x; trail.y = sim.y;
      trail.vx = trail.vy = 0;
      trail.el.style.opacity = '0';
    }
  }
  function stepTrail(omega, zeta, dt, arrowScale) {
    let moving = false;
    const baseOmega = omega > 0 ? omega : 34;
    for (let i = 0; i < echoes.length; i++) {
      const trail = echoes[i];
      const leadX = i === 0 ? sim.x : echoes[i - 1].x;
      const leadY = i === 0 ? sim.y : echoes[i - 1].y;
      const tOmega = Math.max(12, baseOmega * (0.86 - i * 0.12));
      const tZeta = Math.max(0.76, zeta + 0.12);
      [trail.x, trail.vx] = stepSpring(trail.x, trail.vx, leadX, tOmega, tZeta, dt);
      [trail.y, trail.vy] = stepSpring(trail.y, trail.vy, leadY, tOmega, tZeta, dt);
      const dx = trail.x - sim.x;
      const dy = trail.y - sim.y;
      const dist = Math.hypot(dx, dy);
      const maxDist = prefs.arrowSize * (0.95 + i * 0.25);
      const clampK = dist > maxDist ? maxDist / dist : 1;
      trail.el.style.transform = `translate3d(${(dx * clampK).toFixed(2)}px,${(dy * clampK).toFixed(2)}px,0) rotate(${sim.lean.toFixed(2)}deg) scale(${(arrowScale * (0.94 - i * 0.05)).toFixed(3)})`;
      trail.el.style.opacity = String((trail.alpha * Math.min(1, dist / 7)).toFixed(3));
      moving = moving || dist > 0.22 || Math.hypot(trail.vx, trail.vy) > 6;
    }
    return moving;
  }

  function buildDom() {
    ['palla-custom-cursor', 'palla-cursor-wave', 'palla-cursor-modal'].forEach((id) => document.getElementById(id)?.remove());
    if (rootEl) return;
    rootEl = document.createElement('div');
    rootEl.id = 'palla-glass-cursor';
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.style.transition = 'opacity 120ms ease';

    shellEl = document.createElement('div');
    shellEl.className = 'pgc-shell';
    shellEl.style.transition = 'background 140ms ease, border-color 140ms ease';

    ptrSvgWrap = document.createElement('div');
    ptrSvgWrap.style.cssText = 'position:absolute;top:0;left:0;width:26px;height:26px;display:none;transform-origin:3px 2px;will-change:transform;';
    ptrSvgWrap.innerHTML = `<svg class="pgc-pointer-svg" viewBox="0 0 78 78" aria-hidden="true">
      <path d="M6 21C3 9 12 1 23 5L61 18C73 22 74 38 62 43L52 47Q47 48 46 55L44 62C41 75 22 75 18 62Z"
        fill="currentColor" stroke="var(--sc-panel,#111)" stroke-width="3.2" stroke-linejoin="round"/>
    </svg>`;

    tagEl = document.createElement('span');
    tagEl.className = 'pgc-tag';

    rootEl.appendChild(shellEl);
    for (let i = 0; i < 3; i++) {
      const el = ptrSvgWrap.cloneNode(true);
      el.firstElementChild.removeAttribute('class');
      el.firstElementChild.style.cssText = 'display:block;width:26px;height:26px;filter:none;';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      rootEl.appendChild(el);
      echoes.push({ el, alpha: [0.28, 0.17, 0.09][i], x: -200, y: -200, vx: 0, vy: 0 });
    }
    rootEl.appendChild(ptrSvgWrap);
    rootEl.appendChild(tagEl);

    dotEl = document.createElement('div');
    dotEl.className = 'pgc-dot';
    dotEl.style.transition = 'opacity 100ms ease';
    dotEl.setAttribute('aria-hidden', 'true');

    document.body.appendChild(rootEl);
    document.body.appendChild(dotEl);
  }

  function baseGeom() {
    const p = PRESETS.find((x) => x.id === prefs.preset) || PRESETS[0];
    const m = SIZE_MULT[prefs.size] || 1;
    const rad = (prefs.preset === 'linear-ring' || prefs.preset === 'arc-pill' || prefs.preset === 'lusion-drop')
      ? 999 : (prefs.preset === 'notion-beam' ? 6 : prefs.roundness);
    return { w: Math.round(p.defW * m), h: Math.round(p.defH * m), r: rad };
  }

  // Scoped suppression keeps KaTeX leaf styles untouched during pointer motion.
  let pointerHit = null;
  function setPointerHit(target) {
    if (pointerHit === target) return;
    pointerHit?.removeAttribute('data-palla-pointer-hit');
    pointerHit = target instanceof Element ? target : null;
    pointerHit?.setAttribute('data-palla-pointer-hit', '');
  }

  function hideCursor(keepActive = false) {
    setPointerHit(null);
    resetTrail();
    sim.vis = false;
    if (!keepActive) document.documentElement.classList.remove('palla-glass-cursor-active');
    sim.vx = sim.vy = sim.lean = sim.vLean = sim.vhs = sim.vps = sim.vStretch = 0;
    sim.stretch = sim.ths = sim.hs = sim.tps = sim.ps = 1;
    sim.lastTs = 0;
    if (rootEl) rootEl.classList.remove('is-visible');
    if (dotEl) dotEl.classList.remove('is-visible');
    if (sim.raf) cancelAnimationFrame(sim.raf);
    sim.raf = 0;
  }

  function applyTokens() {
    if (!rootEl || !shellEl || !dotEl) return;
    const isLight = document.documentElement.classList.contains('light-mode');
    const t = TINT_MAP[prefs.tint] || TINT_MAP.crystal;
    const color = {
      theme: 'var(--ex-accent,var(--pt-accent))',
      ink: 'var(--sc-ink)',
      custom: prefs.arrowHex,
      tint: isLight ? t.dotLight : t.dotDark
    }[prefs.arrowColor] || 'var(--ex-accent,var(--pt-accent))';
    ptrSvgWrap.style.color = color;
    resetTrail();
    for (const { el } of echoes) {
      el.style.display = prefs.echo && prefs.preset === 'framer-tag' && !isReduced() ? 'block' : 'none';
      el.style.color = color;
    }
    if (isReduced()) {
      clearMorph();
      ptrSvgWrap.firstElementChild.getAnimations().forEach((a) => a.cancel());
    }
    const preview = document.getElementById('pgc-sample');
    if (preview) {
      preview.style.color = color;
      preview.style.width = preview.style.height = prefs.arrowSize + 'px';
    }
    ptrSvgWrap.style.transform = 'scale(' + (prefs.arrowSize / 26).toFixed(3) + ')';
    if (!canShowCursor()) {
      hideCursor();
      rootEl.style.display = 'none';
      dotEl.style.display = 'none';
      return;
    }
    rootEl.style.display = '';
    const d = prefs.depth / 100;
    const bg = prefs.frost === 'frost'
      ? (isLight ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.085)')
      : (isLight ? t.lightBg : t.darkBg);
    shellEl.style.setProperty('--pgc-bg', bg);
    shellEl.style.setProperty('--pgc-rim', isLight ? t.lightRim : t.darkRim);
    shellEl.style.setProperty('--pgc-frost', prefs.frost === 'frost' ? 'blur(5px) saturate(1.12)' : (prefs.frost === 'lens' ? 'contrast(1.06) brightness(1.05)' : 'none'));
    shellEl.style.setProperty('--pgc-glint', (0.1 + d * 0.28).toFixed(2));
    shellEl.style.setProperty('--pgc-spec-top', isLight ? `rgba(255,255,255,${(0.62 + d * 0.34).toFixed(2)})` : `rgba(255,255,255,${(0.28 + d * 0.44).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-left', isLight ? `rgba(255,255,255,${(0.38 + d * 0.28).toFixed(2)})` : `rgba(255,255,255,${(0.16 + d * 0.24).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-bot', isLight ? `rgba(15,23,42,${(0.08 + d * 0.18).toFixed(2)})` : `rgba(0,0,0,${(0.2 + d * 0.3).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-spec-right', isLight ? `rgba(15,23,42,${(0.06 + d * 0.14).toFixed(2)})` : `rgba(0,0,0,${(0.14 + d * 0.22).toFixed(2)})`);
    shellEl.style.setProperty('--pgc-elev-y', `${(1 + d * 6).toFixed(1)}px`);
    shellEl.style.setProperty('--pgc-elev-blur', `${(3 + d * 10).toFixed(1)}px`);
    shellEl.style.setProperty('--pgc-elev-a', isLight ? (0.08 + d * 0.12).toFixed(2) : (0.16 + d * 0.26).toFixed(2));
    dotEl.style.setProperty('--pgc-dot', isLight ? t.dotLight : t.dotDark);
    rootEl.style.color = isLight ? '#0f172a' : '#f8fafc';

    const isFramer = prefs.preset === 'framer-tag';
    shellEl.style.display = isFramer ? 'none' : 'block';
    ptrSvgWrap.style.display = isFramer ? 'block' : 'none';
    dotEl.style.display = (isFramer || prefs.preset === 'notion-beam') ? 'none' : 'block';
    if (!sim.cachedMorph) {
      const g = baseGeom();
      sim.tw = g.w; sim.th = g.h; sim.tr = g.r;
      sim.w = g.w; sim.h = g.h; sim.r = g.r;
      shellEl.style.width = `${g.w}px`;
      shellEl.style.height = `${g.h}px`;
      shellEl.style.borderRadius = `${g.r}px`;
    }
    shellEl.style.borderWidth = (prefs.preset === 'linear-ring' || prefs.preset === 'stripe-sheen') ? '1.15px' : '1px';
  }

  function tick(ts) {
    // Support up to 240Hz+ smoothly (min dt 0.5ms, max clamp 50ms for tab-switch safety).
    const dt = sim.lastTs ? Math.min(0.05, Math.max(0.0005, (ts - sim.lastTs) / 1000)) : 1 / 120;
    sim.lastTs = ts;

    const quiet = isReduced();
    const sp = quiet ? { omega: 0, zeta: 1 } : resolveSpring(prefs);
    const m = sim.cachedMorph;
    const tgtX = m ? m.cx : sim.tx;
    const tgtY = m ? m.cy : sim.ty;
    const arrow = prefs.preset === 'framer-tag';

    // Exact 2nd-order analytical spring step for position.
    if (quiet || sp.omega <= 0) {
      sim.x = tgtX; sim.y = tgtY; sim.vx = 0; sim.vy = 0;
    } else {
      [sim.x, sim.vx] = stepSpring(sim.x, sim.vx, tgtX, sp.omega, sp.zeta, dt);
      [sim.y, sim.vy] = stepSpring(sim.y, sim.vy, tgtY, sp.omega, sp.zeta, dt);
    }

    // Spring-driven shell dimensions & radius (morphing glass presets).
    const gOmega = quiet ? 0 : 28;
    [sim.w, sim.vw] = stepSpring(sim.w, sim.vw, sim.tw, gOmega, 0.86, dt);
    [sim.h, sim.vh] = stepSpring(sim.h, sim.vh, sim.th, gOmega, 0.86, dt);
    [sim.r, sim.vr] = stepSpring(sim.r, sim.vr, sim.tr, gOmega, 0.9, dt);

    // Interactive hover lift & click rebound springs.
    const liftTarget = (!quiet && prefs.hoverLift) ? sim.ths : 1;
    [sim.hs, sim.vhs] = stepSpring(sim.hs, sim.vhs, liftTarget, quiet ? 0 : 30, 0.72, dt);
    [sim.ps, sim.vps] = stepSpring(sim.ps, sim.vps, sim.tps, quiet ? 0 : 36, 0.68, dt);

    const speed = Math.hypot(sim.vx, sim.vy);
    const leanTarget = (prefs.tilt && !quiet)
      ? 14 * Math.tanh((sim.vx - 0.34 * sim.vy) / 920)
      : 0;
    [sim.lean, sim.vLean] = stepSpring(sim.lean, sim.vLean, leanTarget, quiet ? 0 : 26, 0.74, dt);

    // Subtle velocity stretch keeps high-speed flicks silky without distorting shape.
    const stretchTarget = (prefs.tilt && !quiet)
      ? 1 + Math.min(0.065, speed / 9500)
      : 1;
    [sim.stretch, sim.vStretch] = stepSpring(sim.stretch, sim.vStretch, stretchTarget, quiet ? 0 : 32, 0.84, dt);
    const sx = sim.stretch;
    const sy = 1 / Math.sqrt(sx);

    const combinedScale = sim.ps * sim.hs;
    let trailing = false;

    if (arrow) {
      const baseScale = combinedScale * (prefs.arrowSize / 26);
      rootEl.style.transform = `translate3d(${(sim.x - 3).toFixed(2)}px, ${(sim.y - 2).toFixed(2)}px, 0)`;
      ptrSvgWrap.style.transform = `rotate(${sim.lean.toFixed(2)}deg) scale(${(baseScale * sx).toFixed(3)}, ${(baseScale * sy).toFixed(3)})`;
      if (prefs.echo && !quiet) {
        trailing = stepTrail(sp.omega, sp.zeta, dt, baseScale);
      }
    } else {
      rootEl.style.transform = `translate3d(${sim.x.toFixed(2)}px, ${sim.y.toFixed(2)}px, 0)`;
      shellEl.style.width = `${Math.max(4, sim.w).toFixed(1)}px`;
      shellEl.style.height = `${Math.max(4, sim.h).toFixed(1)}px`;
      shellEl.style.borderRadius = `${Math.round(Math.max(0, sim.r))}px`;
      if (prefs.preset === 'lusion-drop' && speed > 4 && !quiet) {
        const ang = Math.atan2(sim.vy, sim.vx) * (180 / Math.PI);
        shellEl.style.transform = `translate3d(${(-sim.w * 0.5).toFixed(1)}px, ${(-sim.h * 0.5).toFixed(1)}px, 0) rotate(${ang.toFixed(1)}deg) scale(${(combinedScale * sx).toFixed(3)}, ${(combinedScale * sy).toFixed(3)})`;
      } else {
        shellEl.style.transform = `translate3d(${(-sim.w * 0.5).toFixed(1)}px, ${(-sim.h * 0.5).toFixed(1)}px, 0) scale(${combinedScale.toFixed(3)})`;
      }
    }

    const posDone = Math.abs(tgtX - sim.x) < 0.12 && Math.abs(tgtY - sim.y) < 0.12 && Math.hypot(sim.vx, sim.vy) < 2.2;
    const tiltDone = Math.abs(sim.lean) < 0.04 && Math.abs(sim.vLean) < 0.8 && Math.abs(sim.stretch - 1) < 0.002;
    const geomDone = Math.abs(sim.tw - sim.w) < 0.2 && Math.abs(sim.th - sim.h) < 0.2 && Math.abs(sim.tr - sim.r) < 0.3;
    const scaleDone = Math.abs(sim.tps - sim.ps) < 0.003 && Math.abs(sim.vps) < 0.04 && Math.abs(liftTarget - sim.hs) < 0.003 && Math.abs(sim.vhs) < 0.04;

    if (!trailing && posDone && tiltDone && geomDone && scaleDone) {
      sim.x = tgtX; sim.y = tgtY; sim.vx = sim.vy = 0;
      sim.lean = sim.vLean = 0;
      sim.stretch = 1; sim.vStretch = 0;
      sim.w = sim.tw; sim.h = sim.th; sim.r = sim.tr;
      sim.vw = sim.vh = sim.vr = 0;
      sim.ps = sim.tps; sim.vps = 0;
      sim.hs = liftTarget; sim.vhs = 0;
      if (arrow) {
        const finalScale = sim.ps * sim.hs * (prefs.arrowSize / 26);
        rootEl.style.transform = `translate3d(${(sim.x - 3).toFixed(2)}px, ${(sim.y - 2).toFixed(2)}px, 0)`;
        ptrSvgWrap.style.transform = `scale(${finalScale.toFixed(3)})`;
      }
      sim.raf = 0; sim.lastTs = 0;
    } else {
      sim.raf = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!sim.raf && sim.vis && canShowCursor()) {
      sim.lastTs = 0;
      sim.raf = requestAnimationFrame(tick);
    }
  }

  function spawnClick(x, y, isTouch) {
    if (isReduced()) return;
    if (isTouch) {
      if (!prefs.touchRipple) return;
      const el = document.createElement('span');
      el.className = 'pgc-touch-ripple';
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 380);
      return;
    }
    if (prefs.clickStyle !== 'off') {
      sim.tps = 0.88;
      wake();
      if (prefs.preset === 'framer-tag') {
        const arrow = ptrSvgWrap.firstElementChild;
        arrow.getAnimations().forEach((a) => a.cancel());
        arrow.style.transformOrigin = '3px 2px';
        if (prefs.clickTint) {
          arrow.animate(
            [{ color: 'color-mix(in srgb, currentColor 65%, white)' }, { color: 'currentColor' }],
            { duration: 245, easing: 'ease-out', id: 'palla-cursor-tint' }
          );
        }
      }
    }
    if (prefs.clickStyle === 'ring' || prefs.clickStyle === 'double') {
      const r1 = document.createElement('span');
      r1.className = 'pgc-ring';
      r1.style.left = `${x}px`; r1.style.top = `${y}px`;
      document.body.appendChild(r1);
      setTimeout(() => r1.remove(), 410);
      if (prefs.clickStyle === 'double') {
        const r2 = document.createElement('span');
        r2.className = 'pgc-ring is-second';
        r2.style.left = `${x}px`; r2.style.top = `${y}px`;
        document.body.appendChild(r2);
        setTimeout(() => r2.remove(), 550);
      }
    }
  }

  function clearMorph() {
    sim.cachedMorph = null;
    sim.cachedEl = null;
    const g = baseGeom();
    sim.tw = g.w; sim.th = g.h; sim.tr = g.r;
  }

  function wire() {
    const editable = 'input:not([type="checkbox"],[type="radio"],[type="range"],[type="button"],[type="submit"]),textarea,[contenteditable]:not([contenteditable="false"])';
    // Zero layout reads in pointermove; sample coalesced high-refresh events!
    function movePointer(e) {
      if (e.pointerType !== 'mouse' || !canShowCursor()) return;
      if (!(e.target instanceof Element)) return;
      if (pointerHit !== e.target && e.target.closest(editable)) {
        sim.overText = true;
        if (sim.vis) hideCursor(true);
        return;
      }
      sim.overText = false;
      const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
      const latest = evs && evs.length ? evs[evs.length - 1] : e;
      sim.tx = latest.clientX;
      sim.ty = latest.clientY;
      if (prefs.preset !== 'framer-tag') dotEl.style.transform = `translate3d(${sim.tx}px, ${sim.ty}px, 0)`;
      if (!sim.vis) {
        sim.x = sim.tx;
        sim.y = sim.ty;
        sim.vx = sim.vy = 0;
        sim.ps = sim.tps = 1;
        sim.hs = sim.ths = 1;
        resetTrail();
        sim.vis = true;
        rootEl.classList.add('is-visible');
        dotEl.classList.add('is-visible');
        tick(performance.now());
        document.documentElement.classList.add('palla-glass-cursor-active');
      }
      setPointerHit(e.target);
      wake();
    }
    document.addEventListener('pointermove', movePointer, { passive: true, capture: true });
    document.addEventListener('pointerenter', movePointer, { passive: true });
    if ('onpointerrawupdate' in document) {
      document.addEventListener('pointerrawupdate', movePointer, { passive: true, capture: true });
    }

    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || prefs.preset === 'native' || !isFine()) return;
      const t = e.target;
      const isText = Boolean(t?.closest?.(editable));
      sim.overText = isText;
      if (isText) {
        sim.ths = 1;
        clearMorph();
        hideCursor(true);
        return;
      }
      if (!sim.vis) movePointer(e);
      else setPointerHit(t);
      if (window.__pallaIsScrolling) return;

      const interactive = t?.closest?.(INTERACTIVE_SEL);
      const nextLift = (interactive && prefs.hoverLift && !isReduced()) ? 1.12 : 1;
      if (sim.ths !== nextLift) { sim.ths = nextLift; wake(); }

      if (prefs.preset === 'framer-tag') {
        const lbl = prefs.hoverTag ? resolveTag(t) : '';
        if (tagEl.textContent !== lbl) tagEl.textContent = lbl;
        tagEl.classList.toggle('is-shown', Boolean(lbl));
        clearMorph();
        return;
      }
      const el = prefs.hoverMorph && !isReduced() ? t?.closest?.('button, a, [role="button"], .pqb-subj-pill, .pqb-facet-pill, .palla-link-chip, .palla-fex-badge, .pcs-preview-btn') : null;
      if (el && (prefs.preset === 'linear-ring' || prefs.preset === 'arc-pill' || prefs.preset === 'vision-glass' || prefs.preset === 'stripe-sheen')) {
        if (el !== sim.cachedEl) {
          const r = el.getBoundingClientRect();
          if (r.width >= 16 && r.width <= 260 && r.height >= 16 && r.height <= 90) {
            const pad = prefs.preset === 'linear-ring' ? 3 : 2;
            sim.cachedEl = el;
            sim.cachedMorph = { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
            sim.tw = r.width + pad * 2;
            sim.th = r.height + pad * 2;
            const br = parseFloat(getComputedStyle(el).borderRadius) || 10;
            sim.tr = Math.min(999, br + pad);
            wake();
            return;
          }
        } else return;
      }
      if (sim.cachedMorph) { clearMorph(); wake(); }
    }, { passive: true, capture: true });

    const invalidate = () => { if (sim.cachedMorph) { clearMorph(); wake(); } };
    window.addEventListener('scroll', invalidate, { passive: true, capture: true });
    window.addEventListener('resize', invalidate, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (sim.vis) hideCursor(); return; }
      if (e.pointerType !== 'mouse' || prefs.preset === 'native' || !isFine()) return;
      if (e.target?.closest?.(editable)) {
        sim.overText = true;
        hideCursor(true);
        return;
      }
      if (!sim.vis || sim.overText) movePointer(e);
      if (sim.vis) spawnClick(e.clientX, e.clientY, false);
    }, { passive: true, capture: true });
    document.addEventListener('click', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen' || (!e.pointerType && e.detail && e.sourceCapabilities?.firesTouchEvents)) {
        spawnClick(e.clientX, e.clientY, true);
      }
    }, { passive: true, capture: true });
    document.addEventListener('pointerup', () => { if (sim.tps !== 1) { sim.tps = 1; wake(); } }, { passive: true });
    const restoreNative = () => {
      sim.overText = false;
      clearMorph();
      hideCursor();
    };
    document.addEventListener('pointerleave', restoreNative);
    reduced.addEventListener('change', applyTokens);
    document.addEventListener('pointercancel', restoreNative);
    window.addEventListener('blur', restoreNative);
    document.addEventListener('visibilitychange', restoreNative);
    document.addEventListener('fullscreenchange', () => { restoreNative(); applyTokens(); });
    finePointer.addEventListener('change', () => { restoreNative(); applyTokens(); });
    let theme = '';
    new MutationObserver(() => {
      const next = ['light-mode', 'shanto-mode', 'canvas-quietMotion'].map((key) => document.documentElement.classList.contains(key)).join();
      if (next === theme) return;
      theme = next;
      applyTokens();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  function openStudio() {
    document.getElementById('palla-cursor-studio-bd')?.remove();
    const bd = document.createElement('div');
    bd.id = 'palla-cursor-studio-bd';
    bd.className = 'palla-modal-bd';
    document.documentElement.classList.add('palla-modal-open');
    const previous = document.activeElement;
    let demoRaf = 0;
    const stopDemo = () => { if (demoRaf) cancelAnimationFrame(demoRaf); demoRaf = 0; };
    const close = () => {
      stopDemo();
      bd.remove();
      if (!document.querySelector('.palla-modal-bd')) document.documentElement.classList.remove('palla-modal-open');
      previous?.focus({ preventScroll: true });
    };
    bd.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    const card = document.createElement('div');
    card.className = 'palla-modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'স্প্রিং কার্সর স্টুডিও');
    bd.appendChild(card);

    const drawGraphInto = (host) => {
      if (!host) return;
      const sp = resolveSpring(prefs);
      const gm = springMetrics(sp.omega, sp.zeta);
      const regime = sp.omega <= 0 ? '১:১ ইনস্ট্যান্ট' : (sp.zeta < 0.99 ? 'আন্ডার-ড্যাম্পড স্প্রিং' : (sp.zeta <= 1.02 ? 'ক্রিটিক্যালি ড্যাম্পড' : 'ওভার-ড্যাম্পড'));
      host.innerHTML = `
        <div class="pcs-graph-head">
          <strong>স্প্রিং রেসপন্স গ্রাফ (${regime})</strong>
          <span class="pcs-graph-meta">${sp.omega <= 0 ? '০মি.সে. • ০%' : `ওভারশুট ${gm.overshootPct}% • সেটেল ${gm.settleMs}মি.সে.`}</span>
        </div>
        <div class="pcs-graph-wrap">
          <svg class="pcs-spring-svg" viewBox="0 0 280 120" aria-label="স্প্রিং স্টেপ রেসপন্স কার্ভ">
            <line x1="0" y1="108" x2="280" y2="108" class="pcs-axis" />
            <line x1="0" y1="${gm.targetY || 34}" x2="280" y2="${gm.targetY || 34}" class="pcs-target" stroke-dasharray="4 4" />
            <path d="${gm.path}" class="pcs-curve" />
            <circle cx="0" cy="108" r="4.5" class="pcs-curve-dot" />
          </svg>
          <div class="pcs-spring-lane" aria-hidden="true"><span class="pcs-lane-dot"></span><span class="pcs-lane-goal"></span></div>
          <button type="button" class="pcs-seg-btn pcs-graph-test" id="pgc-test-spring">▶ স্প্রিং টেস্ট</button>
        </div>`;
      const btn = host.querySelector('#pgc-test-spring');
      const dot = host.querySelector('.pcs-curve-dot');
      const laneDot = host.querySelector('.pcs-lane-dot');
      btn?.addEventListener('click', () => {
        stopDemo();
        const t0 = performance.now();
        let x = 0, v = 0, last = t0;
        const step = (now) => {
          const elapsed = (now - t0) / 1000;
          const dt = Math.min(0.03, Math.max(0.001, (now - last) / 1000));
          last = now;
          if (sp.omega <= 0) { x = 1; v = 0; }
          else { [x, v] = stepSpring(x, v, 1, sp.omega, sp.zeta, dt); }
          const u = Math.min(1, elapsed / 0.5);
          const cy = 108 - Math.max(-0.08, Math.min(1.28, x)) * 74;
          if (dot) { dot.setAttribute('cx', (u * 280).toFixed(1)); dot.setAttribute('cy', cy.toFixed(1)); }
          const laneW = Math.max(120, (laneDot?.parentElement?.clientWidth || 320) - 36);
          if (laneDot) laneDot.style.transform = `translate3d(${(x * laneW * 0.78).toFixed(1)}px, 0, 0)`;
          if (elapsed < 0.65) demoRaf = requestAnimationFrame(step);
          else demoRaf = 0;
        };
        demoRaf = requestAnimationFrame(step);
      });
    };

    const draw = () => {
      const sp = resolveSpring(prefs);
      const seg = (k, arr) => arr.map(([v, l]) => `<button type="button" class="pcs-seg-btn ${prefs[k] === v ? 'is-active' : ''}" data-pcs-set="${k}" data-pcs-val="${v}">${l}</button>`).join('');
      const scroll = card.querySelector('.palla-modal-body')?.scrollTop || 0;
      card.innerHTML = `
        <div class="palla-modal-hdr">
          <strong style="font-size:14.5px;">কার্সর স্টুডিও (হাই-রিফ্রেশ স্প্রিং)</strong>
          <button type="button" class="palla-peek-close" data-pcs-close aria-label="বন্ধ করো">✕</button>
        </div>
        <div class="palla-modal-body">
          ${!isFine() ? '<div style="font-size:11.5px;padding:8px 10px;border-radius:10px;border:1px solid var(--pt-border);background:var(--pt-surface-elev);color:var(--pt-text-muted);">মোবাইলে ফ্লোটিং কার্সর বন্ধ থাকে; নিচের <strong>টাচ গ্লাস রিপল</strong> কাজ করবে।</div>' : ''}
          <div class="pcs-ctrl-row pcs-spring-graph" id="pgc-spring-graph"></div>
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>স্প্রিং ফিজিক্স প্রিসেট</span></div>
            <div class="pcs-seg">${seg('physics', [['snappy', 'Snappy Spring'], ['fluid', 'Silky Glide'], ['elastic', 'Playful'], ['instant', '1:1']])}</div>
            <div class="pcs-slider-pair">
              <label class="pcs-slider-box"><span>স্টিফনেস (ω₀): <b id="pgc-omega-val">${Math.round(sp.omega || 34)}</b></span><input type="range" min="14" max="50" step="1" id="pgc-omega-range" value="${Math.round(sp.omega || 34)}" data-pcs-spring="springOmega"></label>
              <label class="pcs-slider-box"><span>ড্যাম্পিং (ζ): <b id="pgc-zeta-val">${Number(sp.zeta).toFixed(2)}</b></span><input type="range" min="0.42" max="1.20" step="0.02" id="pgc-zeta-range" value="${Number(sp.zeta).toFixed(2)}" data-pcs-spring="springZeta"></label>
            </div>
          </div>
          <div class="pcs-ctrl-row pcs-arrow">
            <div class="pcs-ctrl-lbl"><label for="pgc-arrow-size">তীরের আকার</label><span id="pgc-sample" aria-hidden="true"></span><output for="pgc-arrow-size">${prefs.arrowSize}px</output></div>
            <input type="range" min="18" max="44" step="1" id="pgc-arrow-size" value="${prefs.arrowSize}" data-pcs-range="arrowSize">
            <div class="pcs-seg">${seg('arrowColor', [['theme', 'থিমের রং'], ['ink', 'সাদা / কালো'], ['custom', 'নিজের রং']])}
              <input id="pgc-custom-color" type="color" aria-label="তীরের নিজস্ব রং" value="${prefs.arrowHex}">
            </div>
          </div>
          <div class="pcs-preview-pad">
            <p>কার্সর এখানে দ্রুত ঘুরিয়ে স্প্রিং ট্রানজিশন দেখো</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button type="button" class="pcs-preview-btn" data-pqb-goto-graph="1">গ্রাফ</button>
              <button type="button" class="pcs-preview-btn" data-pqb-goto-formula="1">সূত্র</button>
              <button type="button" class="pcs-preview-btn" data-pqb-reset="1">রিসেট</button>
            </div>
          </div>
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>প্রিসেট (৮টি)</span><span style="opacity:.75;">কোনো গ্লো নেই</span></div>
            <div class="pcs-preset-grid">
              ${PRESETS.map((p) => `<button type="button" class="pcs-preset-card ${prefs.preset === p.id ? 'is-active' : ''}" data-pcs-preset="${p.id}"><strong>${p.name}</strong><span>${p.sub}</span></button>`).join('')}
            </div>
          </div>
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>কর্নার রাউন্ডনেস</span><span>${prefs.roundness > 100 ? 'পিল' : `${prefs.roundness}px`}</span></div>
            <input type="range" min="4" max="24" value="${Math.min(24, prefs.roundness)}" data-pcs-range="roundness" style="accent-color:var(--pt-accent);width:100%;" />
          </div>
          <div class="pcs-ctrl-row">
            <div class="pcs-ctrl-lbl"><span>3D গ্লাস ডেপথ / বেভেল</span><span>${prefs.depth}%</span></div>
            <input type="range" min="0" max="100" step="2" value="${prefs.depth}" data-pcs-range="depth" style="accent-color:var(--pt-accent);width:100%;" />
          </div>
          <div class="pcs-ctrl-row"><div class="pcs-ctrl-lbl"><span>গ্লাস ফ্রস্ট</span></div><div class="pcs-seg">${seg('frost', [['clear', 'ক্রিস্টাল ক্লিয়ার'], ['frost', 'হালকা ফ্রস্ট'], ['lens', 'অপটিক্যাল লেন্স']])}</div></div>
          <div class="pcs-ctrl-row"><div class="pcs-ctrl-lbl"><span>সাইজ ও রং</span></div><div class="pcs-seg">${seg('size', [['sm', 'ছোট'], ['md', 'স্ট্যান্ডার্ড'], ['lg', 'বড়']])}${seg('tint', [['crystal', 'ক্রিস্টাল'], ['warm', 'ওয়ার্ম'], ['slate', 'স্লেট'], ['maroon', 'মেরুন এজ']])}</div></div>
          <fieldset style="border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:10px 16px;font-size:13px">
            <legend style="margin-bottom:8px;font-weight:700">কার্সরের গতি ও ক্লিক</legend>
            ${[['motion', 'অ্যানিমেশন'], ['tilt', 'হেলানো ও স্ট্রেচ'], ['echo', 'স্প্রিং ট্রেইল'], ['hoverLift', 'হোভার লিফট'], ['clickTint', 'ক্লিকে রং বদল']].map(([key, label]) =>
              `<label style="display:flex;align-items:center;gap:6px;min-height:36px"><input type="checkbox" data-pcs-chk="${key}" ${prefs[key] ? 'checked' : ''} style="accent-color:var(--pt-accent)">${label}</label>`).join('')}
          </fieldset>
          <div class="pcs-ctrl-row"><div class="pcs-ctrl-lbl"><span>ক্লিক অ্যানিমেশন (জিরো গ্লো)</span></div><div class="pcs-seg">${seg('clickStyle', [['tuck', 'টাক'], ['ring', 'হেয়ারলাইন রিং'], ['double', 'ডাবল রিং'], ['off', 'বন্ধ']])}</div></div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="hoverMorph" ${prefs.hoverMorph ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> ম্যাগনেটিক আউটলাইন</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="hoverTag" ${prefs.hoverTag ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> মাইক্রো ট্যাগ</label>
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-pcs-chk="touchRipple" ${prefs.touchRipple ? 'checked' : ''} style="accent-color:var(--pt-accent);" /> মোবাইল টাচ রিপল</label>
          </div>
        </div>
        <div class="palla-modal-foot">
          <button type="button" class="pcs-seg-btn" data-pcs-reset>ডিফল্ট</button>
          <button type="button" class="pcs-seg-btn is-active" data-pcs-close>সম্পন্ন</button>
        </div>`;
      card.querySelector('.palla-modal-body').scrollTop = scroll;
      const sample = ptrSvgWrap.firstElementChild.cloneNode(true);
      sample.removeAttribute('class');
      card.querySelector('#pgc-sample').append(sample);
      drawGraphInto(card.querySelector('#pgc-spring-graph'));
      applyTokens();
      const picker = card.querySelector('#pgc-custom-color');
      picker.oninput = () => {
        prefs.arrowHex = picker.value;
        prefs.arrowColor = 'custom';
        prefs.preset = 'framer-tag';
        card.querySelectorAll('[data-pcs-set=arrowColor]').forEach((b) => b.classList.toggle('is-active', b.dataset.pcsVal === 'custom'));
        applyTokens();
      };
      picker.onchange = () => { savePrefs(); draw(); };
      card.querySelectorAll('[data-pcs-spring]').forEach((inp) => {
        inp.onchange = savePrefs;
        inp.oninput = () => {
          prefs.physics = 'custom';
          prefs[inp.dataset.pcsSpring] = Number(inp.value);
          card.querySelectorAll('[data-pcs-set="physics"]').forEach((b) => b.classList.remove('is-active'));
          const oEl = card.querySelector('#pgc-omega-val');
          const zEl = card.querySelector('#pgc-zeta-val');
          if (oEl) oEl.textContent = String(Math.round(prefs.springOmega));
          if (zEl) zEl.textContent = Number(prefs.springZeta).toFixed(2);
          drawGraphInto(card.querySelector('#pgc-spring-graph'));
        };
      });
      card.querySelectorAll('[data-pcs-close]').forEach((b) => { b.onclick = close; });
      card.querySelectorAll('[data-pcs-preset]').forEach((b) => {
        b.onclick = () => {
          const p = PRESETS.find((x) => x.id === b.dataset.pcsPreset);
          prefs.preset = b.dataset.pcsPreset;
          if (p && p.defRound > 0 && p.defRound < 100) prefs.roundness = p.defRound;
          savePrefs(); clearMorph(); applyTokens(); draw();
        };
      });
      card.querySelectorAll('[data-pcs-set]').forEach((b) => {
        b.onclick = () => {
          const { pcsSet: key, pcsVal: value } = b.dataset;
          prefs[key] = value;
          if (key === 'physics' && PHYSICS_MAP[value] && value !== 'instant') {
            prefs.springOmega = PHYSICS_MAP[value].omega;
            prefs.springZeta = PHYSICS_MAP[value].zeta;
          }
          if (key === 'size') prefs.arrowSize = { sm: 22, md: 30, lg: 38 }[value];
          if (key === 'tint') prefs.arrowColor = 'tint';
          if (key === 'arrowColor') prefs.preset = 'framer-tag';
          savePrefs(); clearMorph(); draw();
          card.querySelector('[data-pcs-set="' + key + '"][data-pcs-val="' + value + '"]')?.focus({ preventScroll: true });
        };
      });
      card.querySelectorAll('[data-pcs-range]').forEach((inp) => {
        inp.onchange = savePrefs;
        inp.oninput = () => {
          if (inp.dataset.pcsRange === 'arrowSize') {
            prefs.arrowSize = Number(inp.value);
            prefs.preset = 'framer-tag';
            card.querySelectorAll('[data-pcs-preset]').forEach((b) => b.classList.toggle('is-active', b.dataset.pcsPreset === prefs.preset));
            card.querySelector('output').value = inp.value + 'px';
            applyTokens();
            return;
          }
          prefs[inp.dataset.pcsRange] = Number(inp.value); applyTokens();
          const l = inp.previousElementSibling?.querySelector('span:last-child');
          if (l) l.textContent = inp.dataset.pcsRange === 'roundness' ? `${inp.value}px` : `${inp.value}%`;
        };
      });
      card.querySelectorAll('[data-pcs-chk]').forEach((c) => { c.onchange = () => { prefs[c.dataset.pcsChk] = Boolean(c.checked); savePrefs(); applyTokens(); }; });
      card.querySelector('[data-pcs-reset]')?.addEventListener('click', () => { prefs = { ...DEFAULT_PREFS }; savePrefs(); clearMorph(); applyTokens(); draw(); });
    };
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    document.body.appendChild(bd);
    draw();
    card.querySelector('#pgc-arrow-size').focus({ preventScroll: true });
  }

  function boot() {
    loadPrefs(); buildDom(); applyTokens(); wire();
    document.getElementById('study-cursor-prefs')?.addEventListener('click', openStudio);
  }
  window.PallaCursor = {
    openSettings: openStudio, cycle: openStudio,
    setMode: (m) => { prefs.preset = PRESETS.some((p) => p.id === m) ? m : (m === 'off' ? 'native' : 'vision-glass'); savePrefs(); clearMorph(); applyTokens(); },
    setPreset: (id) => { if (PRESETS.some((p) => p.id === id)) { prefs.preset = id; savePrefs(); clearMorph(); applyTokens(); } },
    setTint: (t) => { if (TINT_MAP[t]) { prefs.tint = t; prefs.arrowColor = 'tint'; savePrefs(); applyTokens(); } },
    setPhysics: (p, omega, zeta) => {
      if (PHYSICS_MAP[p]) {
        prefs.physics = p;
        if (Number.isFinite(omega)) prefs.springOmega = Math.max(12, Math.min(54, omega));
        if (Number.isFinite(zeta)) prefs.springZeta = Math.max(0.38, Math.min(1.25, zeta));
        savePrefs();
      }
    },
    stepSpring,
    springMetrics,
    getState: () => ({ x: sim.x, y: sim.y, vx: sim.vx, vy: sim.vy, tx: sim.tx, ty: sim.ty, lean: sim.lean, stretch: sim.stretch, hs: sim.hs, ps: sim.ps, vis: sim.vis }),
    getPrefs: () => ({ ...prefs }),
    getMode: () => prefs.preset,
    getPresets: () => PRESETS.slice(),
    reset: () => { prefs = { ...DEFAULT_PREFS }; savePrefs(); clearMorph(); applyTokens(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
