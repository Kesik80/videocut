const CACHE = 'videocut-v1';
const LIB = 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/dist/bundles/mediabunny.min.mjs';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', LIB];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('videocut-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const own = new URL(req.url).origin === location.origin;
  if (req.method !== 'GET' || (!own && req.url !== LIB)) return;

  const fromNet = () => fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
    }
    return res;
  });

  // библиотека с фиксированной версией: сначала кэш; свои файлы: сначала сеть, чтобы обновления приходили сразу
  e.respondWith(own
    ? fromNet().catch(() => caches.match(req).then(r => r || Response.error()))
    : caches.match(req).then(r => r || fromNet()));
});
