const CACHE_NAME = 'ritm-app-shell-v3';
const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './pwa.js',
  './manifest.webmanifest',
  './icons/ritm-192.png',
  './icons/ritm-512.png',
  './icons/defaultbackground.jpg',
  './songs/tutorial.js',
  './songs/sweden.js',
  './songs/sillybnuy.js',
  './songs/sillybilly.js',
  './songs/etude.js',
  './songs/freedomdive.js',
  './songs/nightdance.js',
  './songs/megalovania.js',
  './songs/badapple.js',
  './songs/hallway.js',
  './songs/universalcollapse.js',
  './songs/dadbattle.js',
  './songs/sigma.js',
  './songs/sevenseas.js',
  './songs/retrynow.js',
  './songs/ghost.js',
  './songs/wonderwall.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.headers.has('range')) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.status === 200) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const appPage = await caches.match(new URL('./index.html', self.registration.scope).href);
        if (appPage) return appPage;
      }
      throw error;
    }
  })());
});
