const CACHE = 'hinan-route-v2';
const FILES = [
  'hinan-route.html', 'hinan-pref.js', 'hinan-region.js', 'hinan-extra.js', 'hinan-wide.js', 'hinan-muni.js',
  'hinan-manifest.json', 'hinan-icon-192.png', 'hinan-icon-512.png',
  'hinan-icon-maskable-512.png', 'hinan-apple-touch-icon.png'
].map(file => new URL(file, self.location.href).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('hinan-route-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // 検索語や住所を含むURLも同じHTMLとして保存する
  url.search = '';
  if (!url.href.startsWith(self.registration.scope) && !FILES.includes(url.href)) return;

  event.respondWith((async () => {
    let res;
    try {
      res = await fetch(req, { cache: 'no-store' });
    } catch (err) {
      const cached = await caches.match(url.href, { cacheName: CACHE });
      if (cached) return cached;
      throw err;
    }
    if (!res.ok) return (await caches.match(url.href, { cacheName: CACHE })) || res;
    if (new URL(res.url).origin === self.location.origin) {
      const copy = res.clone();
      await caches.open(CACHE).then(cache => cache.put(url.href, copy)).catch(() => {});
    }
    return res;
  })());
});
