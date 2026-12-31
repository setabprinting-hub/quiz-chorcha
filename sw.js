// Palla Local-First Service Worker palla-pwa-v110 — Full Precache + Cache-First Hashed Assets + Network-First HTML
const CACHE_NAME = 'palla-pwa-v110';
const PRECACHE_ASSETS = [
  "./index.html",
  "./palla.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./assets/css/fonts.8fe0705d.css",
  "./assets/css/tailwind.8dbd7fc6.css",
  "./assets/css/app.4c6b3f13.css",
  "./assets/css/design-tokens.54712470.css",
  "./assets/css/minimal-theme-v85.8cb5b5a4.css",
  "./assets/css/v98-design-system.61b20b9b.css",
  "./assets/css/rebuild-ui.68429c49.css",
  "./assets/css/quiz-canvas.0a23400c.css",
  "./assets/js/qb-topic-classifier.26fada7e.js",
  "./assets/js/qb-engine.374b05ce.js",
  "./assets/js/store.418d83f3.js",
  "./assets/js/compute-worker.3e47a3d0.js",
  "./assets/js/module-app.0a54fcf6.js",
  "./assets/js/chrome-ui.1538f63c.js",
  "./assets/js/glass-cursor.c85d3dac.js",
  "./assets/js/live-room-studio.6e3387d8.js",
  "./assets/js/layout-schema.b6270c7f.js",
  "./assets/js/book-sheet-engine.36fabbfd.js",
  "./assets/js/flowchart-engine.4ad7176f.js",
  "./assets/js/quick-peek.debeb73e.js",
  "./assets/js/auto-hide-header.501b62dc.js",
  "./assets/js/universal-filter.83983e7a.js",
  "./assets/js/desktop-sidebar-modes.abd400c1.js",
  "./assets/js/pro-features.ad909547.js",
  "./assets/js/unified-header-ux.df0f3886.js",
  "./assets/js/icon-first-ui.bbe30768.js",
  "./assets/js/unified-command-bar.41ca8bd0.js",
  "./assets/js/cross-vault.4859dcd4.js",
  "./assets/js/qbank-upgrade.f49c9e9b.js",
  "./assets/js/rebuild-ui.d54429df.js",
  "./assets/vendor/katex/katex.min.css",
  "./assets/vendor/katex/katex.min.js",
  "./assets/vendor/katex/auto-render.min.js",
  "./assets/fonts/anek-bangla-var-normal-bengali.woff2",
  "./assets/fonts/baloo-da-2-400-bengali.woff2",
  "./assets/fonts/baloo-da-2-600-bengali.woff2",
  "./assets/fonts/hind-siliguri-400-bengali.woff2",
  "./assets/fonts/hind-siliguri-400-latin.woff2",
  "./assets/fonts/hind-siliguri-500-bengali.woff2",
  "./assets/fonts/hind-siliguri-500-latin.woff2",
  "./assets/fonts/hind-siliguri-600-bengali.woff2",
  "./assets/fonts/hind-siliguri-600-latin.woff2",
  "./assets/fonts/hind-siliguri-700-bengali.woff2",
  "./assets/fonts/hind-siliguri-700-latin.woff2",
  "./assets/fonts/mina-400-normal-bengali.woff2",
  "./assets/fonts/mina-700-normal-bengali.woff2",
  "./assets/fonts/noto-sans-bengali-400-bengali.woff2",
  "./assets/fonts/noto-sans-bengali-600-bengali.woff2",
  "./assets/fonts/noto-serif-bengali-var-normal-bengali.woff2",
  "./assets/fonts/sora-800-latin.woff2",
  "./assets/fonts/tiro-bangla-400-bengali.woff2",
  "./assets/fonts/tiro-bangla-400-italic-bengali.woff2",
  "./assets/vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "./assets/vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
  "./assets/vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
  "./assets/vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Script-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "./assets/vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
  "./data/formulas/chemistry-1.bd3de92f.json",
  "./data/formulas/chemistry-2.89abb66d.json",
  "./data/formulas/math-1.523a3187.json",
  "./data/formulas/math-2.b08dc136.json",
  "./data/formulas/physics-1.0714a0f9.json",
  "./data/formulas/physics-2.23926f1d.json",
  "./data/default-qbank.da950523.json",
  "./data/manifest.50cbdba5.json"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/sw.js') || url.pathname === '/' || url.pathname.endsWith('/quiz-chorcha/');
  if (isHtml) {
    event.respondWith((() => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 2500) : 0;
      const fetchOpts = ctrl ? { cache: 'no-cache', signal: ctrl.signal } : { cache: 'no-cache' };
      return fetch(req, fetchOpts)
        .then((resp) => {
          if (tid) clearTimeout(tid);
          if (resp && resp.status === 200) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => {
          if (tid) clearTimeout(tid);
          return caches.match(req, { ignoreSearch: true }).then((m) => m || caches.match('./palla.html'));
        });
    })());
    return;
  }

  // Cache-First for immutable content-hashed assets, fonts, KaTeX, and formula JSON chunks
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return resp;
      }).catch(() => cached);
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
