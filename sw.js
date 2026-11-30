const store = 'gamesquare-v1', lasting = /^https:\/\/cdn\.emulatorjs\.org\/\d|\/(gc\/cores|emulators|assets)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== store).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const isolate = res => {
  if (!res.status) return res;
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  if (r.method === 'GET' && !r.headers.has('range') && lasting.test(r.url)) {
    e.respondWith(caches.open(store).then(async cache => {
      const hit = await cache.match(r);
      if (hit) return hit;
      const res = isolate(await fetch(r).catch(() => fetch(r)));
      if (res.status === 200 && res.type !== 'opaque') cache.put(r, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }
  e.respondWith(fetch(r).catch(() => fetch(r)).then(isolate, () => caches.match(r).then(hit => hit || Response.error())));
});
