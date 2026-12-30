/* Palla Local-First Store (IndexedDB + Hot Memory Map + Non-Blocking Preload) */
(function () {
  'use strict';
  const DB_NAME = 'palla-local-v1';
  const DB_VER = 1;
  const STORE_CHUNKS = 'formula_chunks';
  const STORE_META = 'meta';

  const manifest = window.__PALLA_MANIFEST__ || { version: 'v1', chunks: [], totalFormulas: 0 };
  const mem = {
    db: null,
    formulas: [],
    byId: new Map(),
    byTopicKey: new Map(),
    loadedChunks: 0,
    totalChunks: (manifest.chunks || []).length,
    ready: false,
    listeners: new Set(),
    worker: null,
    workerSeq: 0,
    workerPending: new Map()
  };
  window.__PALLA_DEFAULT_FORMULAS__ = mem.formulas;

  function ensureBootCurtain() {
    let c = document.getElementById('palla-boot-curtain');
    if (c || mem.ready) return c;
    if (!document.body) return null;
    c = document.createElement('div');
    c.id = 'palla-boot-curtain';
    c.setAttribute('aria-label', 'লোড হচ্ছে');
    c.innerHTML = '<div style="font-size:18px;font-weight:800;letter-spacing:-0.01em;">Palla</div><div class="pbc-track"><div id="palla-boot-bar" class="pbc-bar"></div></div><div id="palla-boot-lbl" style="font-size:11.5px;opacity:0.78;font-weight:600;">সব সূত্র ও ডেটা প্রিলোড হচ্ছে…</div>';
    document.body.appendChild(c);
    setTimeout(() => hideBootCurtain(), 2400);
    return c;
  }

  function hideBootCurtain() {
    const c = document.getElementById('palla-boot-curtain');
    if (!c || c.classList.contains('is-done')) return;
    c.classList.add('is-done');
    setTimeout(() => { try { c.remove(); } catch (e) {} }, 260);
  }

  function emitStatus(text, done, total) {
    mem.listeners.forEach((fn) => {
      try { fn({ text, done, total, ready: done >= total && total > 0 }); } catch (e) {}
    });
    const bar = document.getElementById('palla-boot-bar');
    const lbl = document.getElementById('palla-boot-lbl');
    if (bar && total > 0) bar.style.width = Math.min(100, Math.round((done / total) * 100)) + '%';
    if (lbl && total > 0) lbl.textContent = done >= total ? 'প্রস্তুত ✓' : `প্রিলোড হচ্ছে… (${done}/${total})`;
    if (total > 0 && done >= total) hideBootCurtain();
    const pill = document.getElementById('palla-offline-status-pill');
    const txt = document.getElementById('palla-offline-status-txt');
    if (pill && txt) {
      if (total > 0 && done >= total) {
        txt.textContent = `অফলাইন প্রস্তুত: ${done}/${total}`;
        pill.setAttribute('data-ready', '1');
      } else if (total > 0) {
        txt.textContent = `প্রস্তুত হচ্ছে: ${done}/${total}`;
        pill.setAttribute('data-ready', '0');
      }
    }
  }
  if (document.body) ensureBootCurtain();
  else document.addEventListener('DOMContentLoaded', ensureBootCurtain, { once: true });

  function openDb() {
    if (mem.db) return Promise.resolve(mem.db);
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { resolve(null); return; }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE_CHUNKS)) db.createObjectStore(STORE_CHUNKS);
        if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META);
      };
      req.onsuccess = () => { mem.db = req.result; resolve(mem.db); };
      req.onerror = () => resolve(null);
    });
  }

  function idbGet(storeName, key) {
    return openDb().then((db) => new Promise((resolve) => {
      if (!db) { resolve(undefined); return; }
      try {
        const tx = db.transaction(storeName, 'readonly');
        const r = tx.objectStore(storeName).get(key);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => resolve(undefined);
      } catch (e) { resolve(undefined); }
    }));
  }

  function idbPut(storeName, key, val) {
    return openDb().then((db) => new Promise((resolve) => {
      if (!db) { resolve(false); return; }
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    }));
  }

  function idbClearChunksOnly() {
    return openDb().then((db) => new Promise((resolve) => {
      if (!db) { resolve(false); return; }
      try {
        const tx = db.transaction([STORE_CHUNKS], 'readwrite');
        tx.objectStore(STORE_CHUNKS).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    }));
  }

  function idbClearAll() {
    return openDb().then((db) => new Promise((resolve) => {
      if (!db) { resolve(false); return; }
      try {
        const tx = db.transaction([STORE_CHUNKS, STORE_META], 'readwrite');
        tx.objectStore(STORE_CHUNKS).clear();
        tx.objectStore(STORE_META).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    }));
  }

  function ingestChunkRecords(records) {
    if (!Array.isArray(records)) return;
    for (let i = 0; i < records.length; i++) {
      const f = records[i];
      if (!f || !f.id || mem.byId.has(f.id)) continue;
      mem.byId.set(f.id, f);
      mem.formulas.push(f);
      const tk = `${f.subject || 'physics'}__${f.paper || '1'}__${f.topic || 'সাধারণ'}`;
      if (!mem.byTopicKey.has(tk)) mem.byTopicKey.set(tk, []);
      mem.byTopicKey.get(tk).push(f);
    }
  }

  async function loadChunk(chunk, cacheVer) {
    const key = `${cacheVer}:${chunk.key}`;
    let data = await idbGet(STORE_CHUNKS, key);
    if (!Array.isArray(data) || !data.length) {
      const res = await fetch(chunk.url, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`Chunk fetch failed: ${chunk.url}`);
      data = await res.json();
      idbPut(STORE_CHUNKS, key, data);
    }
    ingestChunkRecords(data);
    mem.loadedChunks++;
    emitStatus('loading', mem.loadedChunks, mem.totalChunks);
    return data;
  }

  function initWorker() {
    const wUrl = window.__PALLA_WORKER_URL__;
    if (!wUrl || typeof Worker === 'undefined') return null;
    try {
      const w = new Worker(wUrl);
      w.onmessage = (ev) => {
        const msg = ev.data || {};
        const pend = mem.workerPending.get(msg.id);
        if (pend) {
          mem.workerPending.delete(msg.id);
          if (msg.error) pend.reject(new Error(msg.error));
          else pend.resolve(msg.result);
        }
      };
      w.onerror = () => {};
      mem.worker = w;
      return w;
    } catch (e) {
      return null;
    }
  }

  function workerCall(type, payload) {
    if (!mem.worker) initWorker();
    if (!mem.worker) return Promise.reject(new Error('Worker unavailable'));
    const id = ++mem.workerSeq;
    return new Promise((resolve, reject) => {
      mem.workerPending.set(id, { resolve, reject });
      mem.worker.postMessage({ id, type, payload });
      setTimeout(() => {
        if (mem.workerPending.has(id)) {
          mem.workerPending.delete(id);
          reject(new Error('Worker timeout'));
        }
      }, 6000);
    });
  }

  async function bootAll() {
    const ver = manifest.version || 'v1';
    const chunks = manifest.chunks || [];
    mem.totalChunks = chunks.length;
    mem.loadedChunks = 0;
    if (!chunks.length) {
      mem.ready = true;
      emitStatus('ready', 0, 0);
      return mem.formulas;
    }
    emitStatus('loading', 0, mem.totalChunks);
    try {
      const prevVer = await idbGet(STORE_META, 'version');
      if (prevVer && prevVer !== ver) {
        await idbClearChunksOnly();
      }
      await Promise.all(chunks.map((c) => loadChunk(c, ver)));
      idbPut(STORE_META, 'version', ver);
      idbPut(STORE_META, 'count', mem.formulas.length);
      mem.ready = true;
      emitStatus('ready', mem.loadedChunks, mem.totalChunks);
      window.__PALLA_DEFAULT_FORMULAS__ = mem.formulas;
      window.dispatchEvent(new CustomEvent('palla:formulas-ready', { detail: { count: mem.formulas.length } }));
      if (typeof window.__pallaOnFormulasHydrated === 'function') {
        try { window.__pallaOnFormulasHydrated(mem.formulas); } catch (e) {}
      }
      // Build Worker index in background without blocking main thread
      if (mem.worker || initWorker()) {
        workerCall('indexFormulas', mem.formulas.map((f) => ({
          id: f.id, subject: f.subject, paper: f.paper, topic: f.topic, title: f.title, tip: f.tip || ''
        }))).catch(() => {});
      }
    } catch (e) {
      console.warn('[PallaStore] chunk load issue:', e);
    }
    return mem.formulas;
  }

  const readyPromise = bootAll();

  window.PallaStore = {
    manifest,
    ready: readyPromise,
    isReady: () => mem.ready,
    getAllFormulas: () => mem.formulas,
    getFormulaById: (id) => mem.byId.get(id) || null,
    getByTopicKey: (k) => mem.byTopicKey.get(k) || [],
    getStatus: () => ({ done: mem.loadedChunks, total: mem.totalChunks, ready: mem.ready, count: mem.formulas.length }),
    onStatus: (fn) => { mem.listeners.add(fn); return () => mem.listeners.delete(fn); },
    getMeta: (key) => idbGet(STORE_META, key),
    setMeta: (key, val) => idbPut(STORE_META, key, val),
    workerCall,
    refreshCache: async () => {
      await idbClearAll();
      if (window.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if (navigator.serviceWorker?.controller) {
        navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
      }
      window.location.reload();
    }
  };
})();
