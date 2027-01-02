// Palla Local-First Service Worker palla-pwa-v128 — Full Precache + Cache-First Hashed Assets + Network-First HTML
const CACHE_NAME = 'palla-pwa-v128';
const PRECACHE_ASSETS = [
  "./index.html",
  "./codex-v2/index.html",
  "./palla.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./assets/css/fonts.716dad69.css",
  "./assets/css/tailwind.8dbd7fc6.css",
  "./assets/css/app.8dc5eea7.css",
  "./assets/css/design-tokens.d3982da1.css",
  "./assets/css/minimal-theme-v85.802fe4fd.css",
  "./assets/css/v98-design-system.61b20b9b.css",
  "./assets/css/rebuild-ui.68429c49.css",
  "./assets/css/quiz-canvas.3fa378b2.css",
  "./assets/js/qb-topic-classifier.513fe189.js",
  "./assets/js/qb-engine.b3b7fe03.js",
  "./assets/js/store.418d83f3.js",
  "./assets/js/compute-worker.3e47a3d0.js",
  "./assets/js/module-app.86e2bcff.js",
  "./assets/js/chrome-ui.a9f3444c.js",
  "./assets/js/glass-cursor.fd55efe7.js",
  "./assets/js/live-room-studio.6e3387d8.js",
  "./assets/js/layout-schema.b6270c7f.js",
  "./assets/js/book-sheet-engine.36cc126d.js",
  "./assets/js/flowchart-engine.02879f64.js",
  "./assets/js/quick-peek.cba4a8d5.js",
  "./assets/js/auto-hide-header.54a11ba8.js",
  "./assets/js/universal-filter.83983e7a.js",
  "./assets/js/desktop-sidebar-modes.abd400c1.js",
  "./assets/js/pro-features.ad909547.js",
  "./assets/js/unified-header-ux.8063236e.js",
  "./assets/js/icon-first-ui.9bd02748.js",
  "./assets/js/unified-command-bar.2cc47d13.js",
  "./assets/js/cross-vault.8609b904.js",
  "./assets/js/qbank-upgrade.397f69ab.js",
  "./assets/js/rebuild-ui.55ed709a.js",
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
  "./assets/fonts/tatsam-round-300.ttf",
  "./assets/fonts/tatsam-round-400.ttf",
  "./assets/fonts/tatsam-round-500.ttf",
  "./assets/fonts/tatsam-round-600.ttf",
  "./assets/fonts/tatsam-round-700.ttf",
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
  "./data/formulas/chemistry-1.ce55773b.json",
  "./data/formulas/chemistry-2.b04d99c9.json",
  "./data/formulas/math-1.d3b02b9f.json",
  "./data/formulas/math-2.5ba443b7.json",
  "./data/formulas/physics-1.1f269203.json",
  "./data/formulas/physics-2.849012c3.json",
  "./data/default-qbank.a41a6fa7.json",
  "./data/manifest.5547bff4.json"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^palla-pwa-v[0-9]+$/.test(k) && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' && url.pathname === new URL('./codex-v2/', self.location).pathname) {
    const target = new URL('./palla.html', self.location);
    target.search = url.search;
    event.respondWith(Response.redirect(target.href, 302));
    return;
  }
  // New shells must not reference chunks evicted by an earlier worker.
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith((async () => {
      const fallback = async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(req, {ignoreSearch:true})) || cache.match('./palla.html');
      };
      if (self.navigator.onLine === false) return fallback();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      try {
        const response = await fetch(req, {cache:'no-cache', signal:ctrl.signal});
        if (response.status === 200) {
          const copy = response.clone();
          url.search = '';
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(url.href, copy)).catch(() => {}));
        }
        return response;
      } catch {
        return fallback();
      } finally {
        clearTimeout(timer);
      }
    })());
    return;
  }

  // Cache-First for immutable content-hashed assets, fonts, KaTeX, and formula JSON chunks
  event.respondWith(
    caches.match(req, { cacheName: CACHE_NAME }).then((cached) => {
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

// No forced takeover. Activation waits for existing sessions to finish.
