// Wait until the last previous-version window closes. Leave user data and
// other registrations alone. Existing installations can keep their start URL.
self.addEventListener('activate', event => {
  event.waitUntil(self.registration.unregister());
});
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  const target = new URL('../palla.html', self.location);
  target.search = new URL(event.request.url).search;
  event.respondWith(Response.redirect(target.href, 302));
});
