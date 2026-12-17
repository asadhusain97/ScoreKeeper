// Offline support for the Home Screen app.
// Strategy: try the network first (so updates show up), but give up after
// a short timeout and serve the cached copy. With no connection at all,
// everything is served from the cache.
const CACHE = 'scorekeeper-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/apple-touch-icon.png'
];
const TIMEOUT_MS = 2500;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fromCache(req) {
  return caches.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === 'navigate' ? caches.match('/') : undefined))
    .then(r => r || Response.error());
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  e.respondWith(new Promise(resolve => {
    let settled = false;
    const fallback = () => { if (!settled) { settled = true; resolve(fromCache(req)); } };
    const timer = setTimeout(fallback, TIMEOUT_MS);

    fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      clearTimeout(timer);
      if (!settled) { settled = true; resolve(res); }
    }).catch(() => { clearTimeout(timer); fallback(); });
  }));
});
