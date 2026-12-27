// Ana ekrana eklenen uygulama bağlantı yokken de açılsın.
// Sürüm klasörleri (js-…, css-…) hiç değişmez, bir kez indirilir. Gerisi her açılışta sunucuya sorulur, olmazsa son kopya kullanılır.
const CACHE = 'filmpresso';
const FIXED = /\/(js|css)-([0-9a-f]{8})\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const ask = (request) => fetch(request, { cache: 'no-cache' }).catch(() => fetch(request)); // tarayıcının sakladığı eski kopyayla yetinme
async function dropOld(cache, [, kind, version]) {
  for (const old of await cache.keys()) { const m = FIXED.exec(old.url); if (m && m[1] === kind && m[2] !== version) cache.delete(old); }
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const fixed = FIXED.exec(url.pathname);
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const kept = await cache.match(e.request, { ignoreSearch: true });
    if (kept && fixed) return kept;
    try {
      const fresh = await ask(e.request);
      if (fresh.ok) { cache.put(e.request, fresh.clone()); if (fixed) dropOld(cache, fixed); }
      return fresh;
    } catch { return kept || Response.error(); }
  }));
});
