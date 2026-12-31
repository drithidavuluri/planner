// Lets the planner open with no connection. Online it always checks for the latest files first.
const CACHE = 'planner-v8';
const FILES = ['./', 'styles.css', 'js/app.js', 'js/core.js', 'js/areas.js', 'js/cards.js', 'js/ui.js', 'js/pictures.js', 'js/town.js', 'js/game.js', 'js/sync.js', 'js/foods.js', 'js/fun.js', 'js/photos.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('planner-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // GitHub API calls are never cached
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r; });
    fresh.catch(() => {});
    if (!saved) return fresh;
    const slow = new Promise(r => setTimeout(() => r(saved), 3000));
    return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), slow]);
  })());
});
