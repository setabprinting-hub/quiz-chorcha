const version='palla-codex-v2-91cf2cdf30fc';
const resources=["./index.html","./manifest.webmanifest","./favicon.svg","./icon-192.png","./icon-512.png","./icon-maskable-512.png","../assets/css/fonts.8fe0705d.css","../assets/css/tailwind.8dbd7fc6.css","../assets/css/app.4c6b3f13.css","../assets/css/design-tokens.54712470.css","../assets/css/minimal-theme-v85.e9752712.css","../assets/css/v98-design-system.61b20b9b.css","../assets/css/rebuild-ui.68429c49.css","../assets/css/quiz-canvas.cdbb4804.css","../assets/js/qb-topic-classifier.26fada7e.js","../assets/js/qb-engine.374b05ce.js","../assets/js/store.418d83f3.js","../assets/js/compute-worker.3e47a3d0.js","../assets/js/module-app.a0beddb4.js","../assets/js/chrome-ui.360e44a8.js","../assets/js/glass-cursor.ac5da61a.js","../assets/js/live-room-studio.6e3387d8.js","../assets/js/layout-schema.b6270c7f.js","../assets/js/book-sheet-engine.d6d61c6c.js","../assets/js/flowchart-engine.4ad7176f.js","../assets/js/quick-peek.d048fa01.js","../assets/js/auto-hide-header.501b62dc.js","../assets/js/universal-filter.83983e7a.js","../assets/js/desktop-sidebar-modes.abd400c1.js","../assets/js/pro-features.ad909547.js","../assets/js/unified-header-ux.df0f3886.js","../assets/js/icon-first-ui.9fe7e3c2.js","../assets/js/unified-command-bar.b7ce9d0a.js","../assets/js/cross-vault.4859dcd4.js","../assets/js/qbank-upgrade.4242db8c.js","../assets/js/rebuild-ui.ae4a47b9.js","../assets/vendor/katex/katex.min.css","../assets/vendor/katex/katex.min.js","../assets/vendor/katex/auto-render.min.js","../assets/fonts/anek-bangla-var-normal-bengali.woff2","../assets/fonts/baloo-da-2-400-bengali.woff2","../assets/fonts/baloo-da-2-600-bengali.woff2","../assets/fonts/hind-siliguri-400-bengali.woff2","../assets/fonts/hind-siliguri-400-latin.woff2","../assets/fonts/hind-siliguri-500-bengali.woff2","../assets/fonts/hind-siliguri-500-latin.woff2","../assets/fonts/hind-siliguri-600-bengali.woff2","../assets/fonts/hind-siliguri-600-latin.woff2","../assets/fonts/hind-siliguri-700-bengali.woff2","../assets/fonts/hind-siliguri-700-latin.woff2","../assets/fonts/mina-400-normal-bengali.woff2","../assets/fonts/mina-700-normal-bengali.woff2","../assets/fonts/noto-sans-bengali-400-bengali.woff2","../assets/fonts/noto-sans-bengali-600-bengali.woff2","../assets/fonts/noto-serif-bengali-var-normal-bengali.woff2","../assets/fonts/sora-800-latin.woff2","../assets/fonts/tiro-bangla-400-bengali.woff2","../assets/fonts/tiro-bangla-400-italic-bengali.woff2","../assets/vendor/katex/fonts/KaTeX_AMS-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2","../assets/vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2","../assets/vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Main-Bold.woff2","../assets/vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2","../assets/vendor/katex/fonts/KaTeX_Main-Italic.woff2","../assets/vendor/katex/fonts/KaTeX_Main-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2","../assets/vendor/katex/fonts/KaTeX_Math-Italic.woff2","../assets/vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2","../assets/vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2","../assets/vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Script-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Size1-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Size2-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Size3-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Size4-Regular.woff2","../assets/vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2","../data/formulas/chemistry-1.bd3de92f.json","../data/formulas/chemistry-2.89abb66d.json","../data/formulas/math-1.523a3187.json","../data/formulas/math-2.b08dc136.json","../data/formulas/physics-1.0714a0f9.json","../data/formulas/physics-2.23926f1d.json","../data/default-qbank.da950523.json","./data/manifest.307b21a1.json","./catalog.json","./src/workspace.css","./src/workspace.js","./src/study.js"];
const local = new Set(resources.map(path => new URL(path, self.location).pathname));
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(version);
  await cache.addAll(resources.map(path => new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys())
    if (key.startsWith('palla-codex-v2-') && key !== version) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // The install panel probes these URLs with HEAD. A failed network probe
  // while offline says nothing about whether the cached app is installed.
  if (e.request.method === 'HEAD' && (local.has(url.pathname) || url.href === self.location.href)) {
    e.respondWith(fetch(e.request).catch(async () => {
      const cache = await caches.open(version);
      const present = url.href === self.location.href || await cache.match(url.href);
      return new Response(null,{status:present ? 200 : 503});
    }));
    return;
  }
  if (e.request.method !== 'GET') return;
  const page = e.request.mode === 'navigate' && [self.registration.scope,new URL('index.html',self.location).href].includes(url.origin+url.pathname);
  if (!page && !local.has(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(version);
    const cached = await cache.match(page?'./index.html':e.request,{ignoreSearch:true});
    return cached || fetch(e.request);
  })());
});
