// Cyber Tornado service worker: offline support.
// When you push a new version of the game, bump VERSION so students get the update.
const VERSION = 'signal-tornado-v9';

const CORE = [
  './',
  './index.html',
  './manifest.json',
  './install.html',
  './board.html',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Only handle this site's own files; never cache the class leaderboard or other sites.
  if (new URL(req.url).origin !== self.location.origin) return;

  // Pages: network first (fresh questions when online), cache fallback offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      // no-cache: always check GitHub for a newer page (GitHub Pages lets browsers reuse a page for 10 minutes otherwise)
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Everything else (icons, fonts, CDN libs): cache first, then network and save a copy.
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
