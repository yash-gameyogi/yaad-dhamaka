/* Used only when Yaad Dhamaka is opened from a website: keeps a copy on the device so it opens with no internet. */
const CACHE = 'yaad-1';
const SHELL = ['./', 'index.html', 'app.css', 'stage.css', 'app.js', 'core.js', 'stage.js', 'emoji.js', 'memes.js', 'baloo.ttf', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = () => fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  });
  // Pictures never change, so the saved copy wins. Pages and code try the internet first, so updates arrive.
  const picture = /\.(webp|png|ttf)$/.test(url.pathname);
  e.respondWith(picture ? caches.match(e.request).then((r) => r || fresh()) : fresh().catch(() => caches.match(e.request, { ignoreSearch: true })));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => (open.length ? open[0].focus() : self.clients.openWindow('./'))));
});
