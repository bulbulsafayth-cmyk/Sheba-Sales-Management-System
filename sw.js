/* Sheba Sales - service worker.
   Keeps the app window opening fast. Data is NEVER cached: every sale, report and login always goes to Supabase live. */
const VER = 'seawave-sales-v66';
const SHELL = ['./', './index.html', './manifest.webmanifest?v=6', './icons/sanguine-sales-icon-v6.svg?v=6','./icons/sanguine-sales-icon-maskable-v6.svg?v=6'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)));
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;            // live data: never cached

  /* Version 7.1 (Afia 31-12-2026): NO auto update. The page itself is
     served from this version's own cache, so opening the app never
     loads a new version by itself. A new version activates only when
     the user taps Update Now (SKIP_WAITING), or on a first-ever open
     with no cache yet. */
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(VER).then(c => c.match('./index.html')).then(hit => {
        if (hit) return hit;
        return fetch(req).then(res => { const copy = res.clone(); caches.open(VER).then(c => c.put('./index.html', copy)); return res; });
      }).catch(() => fetch(req))
    );
    return;
  }

  /* icons and the two helper libraries: serve from cache, refresh in the background */
  if (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
