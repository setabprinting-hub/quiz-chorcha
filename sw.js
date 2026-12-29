// Palla Local-First Service Worker palla-pwa-v69 — Full Precache + Cache-First Hashed Assets + Network-First HTML
const CACHE_NAME = 'palla-pwa-v69';
const PRECACHE_ASSETS = [
  "./index.html",
  "./palla.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./assets/css/fonts.8fa18691.css",
  "./assets/css/tailwind.ba07a97d.css",
  "./assets/css/app.93f6b0d6.css",
  "./assets/css/design-tokens.ab3378f7.css",
  "./assets/js/qb-topic-classifier.26fada7e.js",
  "./assets/js/qb-engine.2b87d761.js",
  "./assets/js/store.294042e6.js",
  "./assets/js/compute-worker.3e47a3d0.js",
  "./assets/js/module-app.36409266.js",
  "./assets/js/chrome-ui.37a4a090.js",
  "./assets/js/glass-cursor.ca83da20.js",
  "./assets/js/live-room-studio.c51330ac.js",
  "./assets/js/book-sheet-engine.2a42c51b.js",
  "./assets/js/cross-vault.3d94e922.js",
  "./assets/js/qbank-upgrade.12dd841b.js",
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
  "./data/formulas/chemistry-1.09ca9b7b.json",
  "./data/formulas/chemistry-2.eb926b47.json",
  "./data/formulas/math-1.12740655.json",
  "./data/formulas/math-2.f42c77fc.json",
  "./data/formulas/physics-1.d623c57d.json",
  "./data/formulas/physics-2.0394c797.json",
  "./data/default-qbank.7e8f7606.json",
  "./data/manifest.665256dc.json"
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
