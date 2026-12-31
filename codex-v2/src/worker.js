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
