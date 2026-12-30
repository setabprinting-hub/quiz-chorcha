/* ============================================================================
   Palla Live Quiz Layout Schema v2 (Single Source of Truth)
   - Validated JSON schema with safe defaults & legacy migration
   - One responsive Study Canvas preset with validated custom controls
   ============================================================================ */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'palla_live_layout_v2';
  const SCHEMA_VERSION = 2;

  // Single responsive study composition; independent layout controls still
  // validate individual choices. Old preset IDs fall back to this template.
  const PRESETS = {
    'study-canvas': {
      id: 'study-canvas', name: 'স্টাডি ক্যানভাস',
      desc: 'বড় প্রশ্ন, রঙিন গ্রিড ও সংক্ষিপ্ত আইকন',
      optionsMode: 'grid', expPlacement: 'bottom',
      controlBarPos: 'top', playerStrip: 'compact',
      dialStyle: 'chrono', density: 'optimum'
    }
  };

  const VALID = {
    presetId: Object.keys(PRESETS),
    optionsMode: ['grid', 'stack'],
    expPlacement: ['bottom', 'side', 'auto'],
    controlBarPos: ['top', 'side', 'minimal'],
    playerStrip: ['compact', 'rail', 'hidden'],
    density: ['compact', 'optimum', 'spacious']
  };

  function getDefaultConfig() {
    return Object.assign({ version: SCHEMA_VERSION, presetId: 'study-canvas' }, PRESETS['study-canvas']);
  }

  function validateAndMigrate(raw) {
    const base = getDefaultConfig();
    if (!raw || typeof raw !== 'object') return base;
    const out = Object.assign({}, base);

    // Legacy migration: map older property names gracefully
    const pid = String(raw.presetId || raw.preset || 'study-canvas');
    if (VALID.presetId.indexOf(pid) !== -1) {
      out.presetId = pid;
      Object.assign(out, PRESETS[pid]);
    }
    const optMode = raw.optionsMode || (raw.optionColumns === 1 ? 'stack' : (raw.optionColumns === 2 ? 'grid' : undefined));
    if (optMode && VALID.optionsMode.indexOf(optMode) !== -1) out.optionsMode = optMode;

    const expPos = raw.expPlacement || raw.explanationPos || raw.expPos;
    if (expPos && VALID.expPlacement.indexOf(expPos) !== -1) out.expPlacement = expPos;

    const barPos = raw.controlBarPos || raw.controlsPos;
    if (barPos && VALID.controlBarPos.indexOf(barPos) !== -1) out.controlBarPos = barPos;

    const pStrip = raw.playerStrip;
    if (pStrip && VALID.playerStrip.indexOf(pStrip) !== -1) out.playerStrip = pStrip;

    const dens = raw.density || raw.optionBoxStyle;
    const densMap = { card: 'optimum', small: 'compact', large: 'spacious' };
    const normDens = densMap[dens] || dens;
    if (normDens && VALID.density.indexOf(normDens) !== -1) out.density = normDens;

    out.version = SCHEMA_VERSION;
    return out;
  }

  function loadConfig() {
    try {
      const raw = root.localStorage?.getItem(STORAGE_KEY);
      if (!raw) return getDefaultConfig();
      return validateAndMigrate(JSON.parse(raw));
    } catch (_) {
      return getDefaultConfig();
    }
  }

  function saveConfig(cfg) {
    const safe = validateAndMigrate(cfg);
    try { root.localStorage?.setItem(STORAGE_KEY, JSON.stringify(safe)); } catch (_) {}
    applyToDom(safe);
    return safe;
  }

  function applyToDom(cfg) {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const safe = validateAndMigrate(cfg);
    const el = document.documentElement;
    el.setAttribute('data-pl-preset', safe.presetId);
    el.setAttribute('data-pl-options', safe.optionsMode);
    el.setAttribute('data-pl-exp', safe.expPlacement);
    el.setAttribute('data-pl-bar', safe.controlBarPos);
    el.setAttribute('data-pl-players', safe.playerStrip);
    el.setAttribute('data-pl-density', safe.density);
  }

  function applyPreset(presetId) {
    const p = PRESETS[presetId] || PRESETS['study-canvas'];
    return saveConfig(Object.assign({ version: SCHEMA_VERSION, presetId: p.id }, p));
  }

  const API = {
    SCHEMA_VERSION,
    PRESETS,
    getDefaultConfig,
    validateAndMigrate,
    loadConfig,
    saveConfig,
    applyPreset,
    applyToDom
  };

  root.PallaLayoutSchema = API;

  if (typeof document !== 'undefined') {
    applyToDom(loadConfig());
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
