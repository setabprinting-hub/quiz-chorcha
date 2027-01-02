// One refresh-driven controller. The tip tracks the pointer while the body
// leans with velocity. Only morphing presets need to update shell dimensions.
(function () {
  'use strict';

  const PREF_KEY = 'palla_glass_cursor_v3';
  const PRESETS = [
    { id: 'iphone-dark',  name: 'iPhone Dark',  sub: 'স্লিক কালো ডট কার্সর (iPadOS)', defRound: 999, defW: 22, defH: 22 },
    { id: 'vision-glass', name: 'Vision Glass', sub: 'Apple/VisionOS স্কোয়ার্কল', defRound: 11, defW: 26, defH: 26 },
    { id: 'linear-ring',  name: 'Linear Ring',  sub: 'Linear/Stripe হেয়ারলাইন রিং', defRound: 999, defW: 24, defH: 24 },
    { id: 'arc-pill',     name: 'Arc Pill',     sub: 'Arc/Raycast ক্যাপসুল মরফ', defRound: 999, defW: 30, defH: 20 },
    { id: 'framer-tag',   name: 'Glass Arrow',   sub: 'থিম অনুযায়ী রঙিন তীর', defRound: 8, defW: 20, defH: 20 },
    { id: 'lusion-drop',  name: 'Lusion Drop',  sub: 'ফ্লুইড গ্লাস ড্রপ + ইনর্শিয়া', defRound: 999, defW: 26, defH: 26 },
    { id: 'stripe-sheen', name: 'Stripe Sheen', sub: 'প্রিসিশন + নিউট্রাল এজ শীন', defRound: 10, defW: 24, defH: 24 },
    { id: 'notion-beam',  name: 'Notion Beam',  sub: 'রিডিং বিম (সূত্র ও বাংলা)', defRound: 6, defW: 6, defH: 28 },
    { id: 'native',       name: 'সিস্টেম কার্সর', sub: 'ডিফল্ট OS কার্সর', defRound: 0, defW: 0, defH: 0 }
  ];

  // Strictly monotonic exponential-lerp rates (MATHEMATICALLY IMPOSSIBLE to bounce or explode at any FPS!)
  const PHYSICS_MAP = {
    tight:   { rate: 42 },
    fluid:   { rate: 24 },
    elastic: { rate: 16 }
  };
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
  // Saved choices take precedence over this first-run pointer.
  const DEFAULT_PREFS = {
    preset: 'framer-tag', roundness: 10, depth: 28, frost: 'clear',
    arrowSize: 26, arrowColor: 'theme', arrowHex: '#7854b8',
    size: 'sm', tint: 'slate', physics: 'tight',
    motion: true, tilt: true, echo: false, clickTint: true,
    hoverMorph: false, hoverTag: false, clickStyle: 'ring', touchRipple: false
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
        prefs.arrowSize = Number.isFinite(s.arrowSize) ? Math.max(18, Math.min(44, s.arrowSize)) : {sm:26,md:31,lg:38}[prefs.size];
        if (['theme','ink','custom','tint'].includes(s.arrowColor)) prefs.arrowColor = s.arrowColor;
        if (/^#[a-f0-9]{6}$/i.test(s.arrowHex)) prefs.arrowHex = s.arrowHex;
        if (Object.hasOwn(TINT_MAP,s.tint)) prefs.tint = s.tint;
        if (PHYSICS_MAP[s.physics]) prefs.physics = s.physics;
        for (const key of ['motion','tilt','echo','clickTint']) {
          if (typeof s[key] === 'boolean') prefs[key] = s[key];
        }
        if (typeof s.hoverMorph === 'boolean') prefs.hoverMorph = s.hoverMorph;
        if (typeof s.hoverTag === 'boolean') prefs.hoverTag = s.hoverTag;
        if (['tuck', 'ring', 'double', 'off'].includes(s.clickStyle)) prefs.clickStyle = s.clickStyle;
        if (typeof s.touchRipple === 'boolean') prefs.touchRipple = s.touchRipple;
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

  let rootEl = null, shellEl = null, dotEl = null, tagEl = null, ptrSvgWrap = null;
  const sim = {
    x: -200, y: -200, lean: 0, angularSpeed: 0,
    tx: -200, ty: -200,
    w: 26, h: 26, vw: 0, vh: 0, tw: 26, th: 26,
    r: 11, tr: 11,
    ps: 1, tps: 1,
    raf: 0, lastTs: 0,
    vis: false, overText: false,
    cachedMorph: null, // cached ONLY on pointerover — NEVER read in pointermove!
    cachedEl: null
  };

  function resolveTag(el) {
    if (!el?.closest) return '';
    if (el.closest('[data-pqb-reset], #qbank-reset-marks-btn')) return 'রিসেট';
    if (el.closest('[data-pqb-goto-graph], .formula-graph-link-btn, [data-cv-open="graph"]')) return 'গ্রাফ';
    if (el.closest('[data-pqb-goto-formula], [data-cv-open="formula"], .palla-fex-badge')) return 'সূত্র';
    if (el.closest('[data-pqb-goto-flow], [data-cv-open="flow"]')) return 'ফ্লো';
    if (el.closest('[data-pqb-bookmark]')) return 'বুকমার্ক';
    if (el.closest('.pqb-opt')) return 'উত্তর';
    if (el.closest('button, a, [role="button"]')) return 'খোলো';
    return '';
  }

  // Three short, time-based echoes. The arrow tip itself tracks the actual hit
  // point. Only the silhouettes ease behind it, even on a high-refresh display.
  const echoes = [];
  function resetTrail() {
    for (const trail of echoes) {
      trail.x = trail.y = 0;
      trail.el.style.opacity = '0';
    }
  }
  function paintTrail(dx, dy, dt) {
    let moving = false;
    for (const trail of echoes) {
      const decay = Math.exp(-dt / trail.lag);
      trail.x = (trail.x - dx) * decay;
      trail.y = (trail.y - dy) * decay;
      const r = Math.hypot(trail.x,trail.y);
      const limit = Math.min(1, prefs.arrowSize / (r || 1));
      trail.el.style.transform = `translate3d(${(trail.x*limit).toFixed(2)}px,${(trail.y*limit).toFixed(2)}px,0) ${ptrSvgWrap.style.transform}`;
      trail.el.style.opacity = String(trail.alpha * Math.min(1,r / 6));
      moving ||= r > .1;
    }
    return moving;
  }

  function buildDom() {
    ['palla-custom-cursor', 'palla-cursor-wave', 'palla-cursor-modal'].forEach((id) => document.getElementById(id)?.remove());
    if (rootEl) return;
    rootEl = document.createElement('div');
    rootEl.id = 'palla-glass-cursor';
    rootEl.setAttribute('aria-hidden', 'true');
    // Force zero CSS transitions on geometry so CSS NEVER fights rAF!
    rootEl.style.transition = 'opacity 120ms ease';

    shellEl = document.createElement('div');
    shellEl.className = 'pgc-shell';
    shellEl.style.transition = 'background 140ms ease, border-color 140ms ease';

    ptrSvgWrap = document.createElement('div');
    ptrSvgWrap.style.cssText = 'position:absolute;top:0;left:0;width:26px;height:26px;display:none;transform-origin:3px 2px;';
    // Pivot the silhouette at the same hotspot at every size.
    ptrSvgWrap.innerHTML = `<svg class="pgc-pointer-svg" viewBox="0 0 78 78" aria-hidden="true">
      <path d="M6 21C3 9 12 1 23 5L61 18C73 22 74 38 62 43L52 47Q47 48 46 55L44 62C41 75 22 75 18 62Z"
        fill="currentColor" stroke="var(--sc-panel,#111)" stroke-width="3"/>
    </svg>`;

    tagEl = document.createElement('span');
    tagEl.className = 'pgc-tag';

    rootEl.appendChild(shellEl);
    for (let i = 3; i >= 1; --i) {
      const el = ptrSvgWrap.cloneNode(true);
      el.firstElementChild.removeAttribute('class');
      el.firstElementChild.style.cssText = 'display:block;width:26px;height:26px';
      el.style.opacity = '0';
      rootEl.appendChild(el);
      echoes.push({el, lag:i*.009, alpha:.32/i, x:0, y:0});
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

  // A global cursor rule invalidates every KaTeX leaf when the mouse enters.
  // Only suppress the native pointer on the hit element. Use a data attribute
  // so control-class observers don't mistake pointer movement for new content.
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
    sim.lean = sim.angularSpeed = sim.lastTs = 0;
    sim.tps = sim.ps = 1;
    rootEl.classList.remove('is-visible');
    dotEl.classList.remove('is-visible');
    if (sim.raf) cancelAnimationFrame(sim.raf);
    sim.raf = 0;
  }

  function applyTokens() {
    if (!rootEl || !shellEl || !dotEl) return;
    const isLight = document.documentElement.classList.contains('light-mode');
    const t = TINT_MAP[prefs.tint] || TINT_MAP.crystal;
    const color = {theme:'var(--ex-accent,var(--pt-accent))', ink:'var(--sc-ink)', custom:prefs.arrowHex,
      tint:isLight ? t.dotLight : t.dotDark}[prefs.arrowColor];
    ptrSvgWrap.style.color = color;
    resetTrail();
    for (const {el} of echoes) {
      el.style.display = prefs.echo && prefs.preset === 'framer-tag' && !isReduced() ? 'block' : 'none';
      el.style.color = color;
    }
    if (isReduced()) {
      clearMorph();
      ptrSvgWrap.firstElementChild.getAnimations().forEach(a=>a.cancel());
    }
    const preview = document.getElementById('pgc-sample');
    if (preview) {
      preview.style.color = color;
      preview.style.width = preview.style.height = prefs.arrowSize + 'px';
    }
    ptrSvgWrap.style.transform = 'scale(' + prefs.arrowSize/26 + ')';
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
    const dt = sim.lastTs ? Math.min(.05,Math.max(.001,(ts-sim.lastTs)/1000)) : 1/60;
    sim.lastTs = ts;

    const quiet = isReduced();
    const ph = quiet ? PHYSICS_MAP.tight : (PHYSICS_MAP[prefs.physics] || PHYSICS_MAP.fluid);
    const m = sim.cachedMorph;
    const tgtX = m ? m.cx : sim.tx;
    const tgtY = m ? m.cy : sim.ty;

    const arrow = prefs.preset === 'framer-tag';
    const posA = quiet || (arrow && prefs.physics === 'tight') ? 1 : -Math.expm1(-ph.rate * dt);
    const dimA = quiet ? 1 : -Math.expm1(-30 * dt);
    if (arrow && prefs.tilt && !quiet) {
      // Exact damped spring step, independent of the display refresh rate.
      // Cap tilt, not frame rate, and rotate around the tip (3px, 2px).
      const speed = ((tgtX-sim.x) - .32*(tgtY-sim.y))*posA/dt;
      const target = 10*Math.tanh(speed/1150);
      const x = sim.lean-target, v = sim.angularSpeed;
      const decay = Math.exp(-24*dt), c = Math.cos(17*dt), k = Math.sin(17*dt)/17;
      sim.lean = target + decay*(x*c+(v+24*x)*k);
      sim.angularSpeed = decay*(v*c-(865*x+24*v)*k);
    } else sim.lean = sim.angularSpeed = 0;
    const previousX = sim.x, previousY = sim.y;
    sim.x += (tgtX - sim.x) * posA;
    sim.y += (tgtY - sim.y) * posA;
    sim.w += (sim.tw - sim.w) * dimA;
    sim.h += (sim.th - sim.h) * dimA;
    sim.r += (sim.tr - sim.r) * dimA;
    sim.ps += (sim.tps - sim.ps) * dimA;

    if (prefs.preset === 'framer-tag') {
      rootEl.style.transform = `translate3d(${(sim.x - 3).toFixed(2)}px, ${(sim.y - 2).toFixed(2)}px, 0)`;
      ptrSvgWrap.style.transform = `rotate(${sim.lean.toFixed(2)}deg) scale(${(sim.ps * prefs.arrowSize / 26).toFixed(3)})`;
    } else {
      rootEl.style.transform = `translate3d(${sim.x.toFixed(2)}px, ${sim.y.toFixed(2)}px, 0)`;
      shellEl.style.width = `${sim.w.toFixed(1)}px`;
      shellEl.style.height = `${sim.h.toFixed(1)}px`;
      shellEl.style.borderRadius = `${Math.round(sim.r)}px`;
      shellEl.style.transform = `translate3d(${(-sim.w * 0.5).toFixed(1)}px, ${(-sim.h * 0.5).toFixed(1)}px, 0) scale(${sim.ps.toFixed(3)})`;
    }

    const trailing = arrow && prefs.echo && !quiet && paintTrail(sim.x-previousX,sim.y-previousY,dt);
    const done = !trailing && Math.abs(sim.lean)<.025 && Math.abs(sim.angularSpeed)<.6 && Math.abs(tgtX - sim.x) < 0.15 && Math.abs(tgtY - sim.y) < 0.15 &&
                 Math.abs(sim.tw - sim.w) < 0.2 && Math.abs(sim.th - sim.h) < 0.2 &&
                 Math.abs(sim.tps - sim.ps) < 0.004;
    if (done) {
      sim.x = tgtX; sim.y = tgtY; sim.w = sim.tw; sim.h = sim.th; sim.r = sim.tr; sim.ps = sim.tps;
      sim.lean = sim.angularSpeed = 0;
      if (arrow) ptrSvgWrap.style.transform = 'scale(' + prefs.arrowSize*sim.ps/26 + ')';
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
      if (prefs.preset === 'framer-tag') {
        const arrow = ptrSvgWrap.firstElementChild;
        arrow.getAnimations().forEach(a=>a.cancel());
        arrow.style.transformOrigin='3px 2px';
        if (prefs.clickTint) {
          arrow.animate([{color:'color-mix(in srgb, currentColor 65%, white)'},{color:'currentColor'}],
            {duration:245,easing:'ease-out',id:'palla-cursor-tint'});
        }
        arrow.animate([
          {transform:'scale(1)',easing:'ease-out'},
          {transform:'perspective(90px) rotateX(26deg) skewX(-6deg) scale(.96,.84)',offset:.24,easing:'cubic-bezier(.22,.72,.35,1)'},
          {transform:'perspective(90px) rotateX(-5deg) skewX(1deg) scale(1.06,1.09)',offset:.61,easing:'ease-in-out'},
          {transform:'scale(1)'}
        ],{duration:325,id:'palla-cursor-click'});
      } else { sim.tps = .9; wake(); }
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
    // Keep pointer events free of layout reads. Paint the latest sample on each refresh.
    function movePointer(e) {
      if (e.pointerType !== 'mouse' || !canShowCursor()) return;
      if (!(e.target instanceof Element)) return;
      if (pointerHit !== e.target && e.target.closest(editable)) {
        sim.overText = true;
        if (sim.vis) hideCursor(true);
        return;
      }
      sim.overText = false;
      sim.tx = e.clientX;
      sim.ty = e.clientY;
      if (prefs.preset !== 'framer-tag') dotEl.style.transform = `translate3d(${sim.tx}px, ${sim.ty}px, 0)`;
      if (!sim.vis) {
        sim.x = sim.tx;
        sim.y = sim.ty;
        sim.ps = sim.tps = 1;
        sim.vis = true;
        rootEl.classList.add('is-visible');
        dotEl.classList.add('is-visible');
        tick(performance.now());
        // The replacement is positioned before cursor suppression takes effect.
        document.documentElement.classList.add('palla-glass-cursor-active');
      }
      setPointerHit(e.target);
      wake();
    }
    document.addEventListener('pointermove', movePointer, {passive:true,capture:true});
    document.addEventListener('pointerenter', movePointer, {passive:true});

    // Cache target rect ONLY on pointerover (never every frame!)
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || prefs.preset === 'native' || !isFine()) return;
      const t = e.target;
      const isText = Boolean(t?.closest?.(editable));
      sim.overText = isText;
      // CSS supplies the native I-beam. Do not invalidate the cursor style
      // on thousands of math nodes each time a text field passes underneath.
      if (isText) {
        clearMorph();
        hideCursor(true);
        return;
      }
      if (!sim.vis) movePointer(e);
      else setPointerHit(t);
      if (window.__pallaIsScrolling) return;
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
    document.addEventListener('click', e => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen' || (!e.pointerType && e.detail && e.sourceCapabilities?.firesTouchEvents)) spawnClick(e.clientX,e.clientY,true);
    }, {passive:true,capture:true});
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
      const next = ['light-mode', 'shanto-mode','canvas-quietMotion'].map(key => document.documentElement.classList.contains(key)).join();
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
    const previous=document.activeElement;
    const close = () => {
      bd.remove();
      if (!document.querySelector('.palla-modal-bd')) document.documentElement.classList.remove('palla-modal-open');
      previous?.focus({preventScroll:true});
    };
    bd.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
    const card = document.createElement('div');
    card.className = 'palla-modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', '3D গ্লাস কার্সর স্টুডিও');
    bd.appendChild(card);

    const draw = () => {
      const seg = (k, arr) => arr.map(([v, l]) => `<button type="button" class="pcs-seg-btn ${prefs[k] === v ? 'is-active' : ''}" data-pcs-set="${k}" data-pcs-val="${v}">${l}</button>`).join('');
      const scroll = card.querySelector('.palla-modal-body')?.scrollTop || 0;
      card.innerHTML = `
        <div class="palla-modal-hdr">
          <strong style="font-size:14.5px;">কার্সর স্টুডিও</strong>
          <button type="button" class="palla-peek-close" data-pcs-close aria-label="বন্ধ করো">✕</button>
        </div>
        <div class="palla-modal-body">
          ${!isFine() ? '<div style="font-size:11.5px;padding:8px 10px;border-radius:10px;border:1px solid var(--pt-border);background:var(--pt-surface-elev);color:var(--pt-text-muted);">মোবাইলে ফ্লোটিং কার্সর বন্ধ থাকে; নিচের <strong>টাচ গ্লাস রিপল</strong> কাজ করবে।</div>' : ''}
          <div class="pcs-ctrl-row pcs-arrow">
            <div class="pcs-ctrl-lbl"><label for="pgc-arrow-size">তীরের আকার</label><span id="pgc-sample" aria-hidden="true"></span><output for="pgc-arrow-size">${prefs.arrowSize}px</output></div>
            <input type="range" min="18" max="44" step="1" id="pgc-arrow-size" value="${prefs.arrowSize}" data-pcs-range="arrowSize">
            <div class="pcs-seg">${seg('arrowColor',[['theme','থিমের রং'],['ink','সাদা / কালো'],['custom','নিজের রং']])}
              <input id="pgc-custom-color" type="color" aria-label="তীরের নিজস্ব রং" value="${prefs.arrowHex}">
            </div>
          </div>
          <div class="pcs-preview-pad">
            <p>কার্সর এখানে পরীক্ষা করুন (E = mc², H₂O, ১/২)</p>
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
            ${[['motion','অ্যানিমেশন'],['tilt','চলার সময় হেলানো'],['echo','পেছনে ছাপ'],['clickTint','ক্লিকে রং বদল']].map(([key,label])=>
              `<label style="display:flex;align-items:center;gap:6px;min-height:36px"><input type="checkbox" data-pcs-chk="${key}" ${prefs[key]?'checked':''} style="accent-color:var(--pt-accent)">${label}</label>`).join('')}
          </fieldset>
          <div class="pcs-ctrl-row"><div class="pcs-ctrl-lbl"><span>ফিজিক্স / ইনর্শিয়া</span></div><div class="pcs-seg">${seg('physics', [['tight', 'Instant Snap'], ['fluid', 'Fluid Optical'], ['elastic', 'Elastic Wobble']])}</div></div>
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
      applyTokens();
      const picker = card.querySelector('#pgc-custom-color');
      picker.oninput = () => {
        prefs.arrowHex = picker.value;
        prefs.arrowColor = 'custom';
        prefs.preset = 'framer-tag';
        card.querySelectorAll('[data-pcs-set=arrowColor]').forEach(b => b.classList.toggle('is-active', b.dataset.pcsVal === 'custom'));
        applyTokens();
      };
      picker.onchange = () => {savePrefs();draw()};
      card.querySelectorAll('[data-pcs-close]').forEach((b) => { b.onclick = close; });
      card.querySelectorAll('[data-pcs-preset]').forEach((b) => {
        b.onclick = () => {
          const p = PRESETS.find((x) => x.id === b.dataset.pcsPreset);
          prefs.preset = b.dataset.pcsPreset;
          if (p && p.defRound > 0 && p.defRound < 100) prefs.roundness = p.defRound;
          savePrefs(); clearMorph(); applyTokens(); draw();
        };
      });
      card.querySelectorAll('[data-pcs-set]').forEach((b) => { b.onclick = () => { const {pcsSet:key,pcsVal:value}=b.dataset;
        prefs[key] = value;
        if (key === 'size') prefs.arrowSize={sm:22,md:30,lg:38}[value];
        if (key === 'tint') prefs.arrowColor='tint';
        if (key === 'arrowColor') prefs.preset='framer-tag';
        savePrefs();clearMorph();draw();
        card.querySelector('[data-pcs-set="'+key+'"][data-pcs-val="'+value+'"]')?.focus({preventScroll:true}); }; });
      card.querySelectorAll('[data-pcs-range]').forEach((inp) => {
        inp.onchange = savePrefs;
        inp.oninput = () => {
          if (inp.dataset.pcsRange === 'arrowSize') {
            prefs.arrowSize = Number(inp.value);
            prefs.preset = 'framer-tag';
            card.querySelectorAll('[data-pcs-preset]').forEach(b=>b.classList.toggle('is-active',b.dataset.pcsPreset===prefs.preset));
            card.querySelector('output').value = inp.value+'px';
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
    card.querySelector('#pgc-arrow-size').focus({preventScroll:true});
  }

  function boot() {
    loadPrefs(); buildDom(); applyTokens(); wire();
    document.getElementById('study-cursor-prefs')?.addEventListener('click',openStudio);
  }
  window.PallaCursor = {
    openSettings: openStudio, cycle: openStudio,
    setMode: (m) => { prefs.preset = PRESETS.some((p) => p.id === m) ? m : (m === 'off' ? 'native' : 'vision-glass'); savePrefs(); clearMorph(); applyTokens(); },
    setPreset: (id) => { if (PRESETS.some((p) => p.id === id)) { prefs.preset = id; savePrefs(); clearMorph(); applyTokens(); } },
    setTint: (t) => { if (TINT_MAP[t]) { prefs.tint = t; prefs.arrowColor = 'tint'; savePrefs(); applyTokens(); } },
    getPrefs: () => ({ ...prefs }),
    getMode: () => prefs.preset,
    getPresets: () => PRESETS.slice(),
    reset: () => { prefs = { ...DEFAULT_PREFS }; savePrefs(); clearMorph(); applyTokens(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
