const CACHE_NAME = 'golf-score-v17';
const PRECACHE = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Noto+Sans+JP:wght@300;400;700&display=swap';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE).then(() => cache.add(FONT_CSS).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const NETWORK_FIRST_FILES = ['sw.js', 'index.html'];

function isShell(request) {
  const path = (request.url || '').split(/[?#]/)[0];
  return request.mode === 'navigate' || NETWORK_FIRST_FILES.some(f => path === f || path.endsWith('/' + f));
}

// The page and the worker itself: ask the network first so an updated index.html reaches the phone;
// the cached copy answers only when the network fails (offline).
function networkFirst(request) {
  return fetch(request).then(response => {
    if (response && response.status === 200 && response.type !== 'opaque') {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')));
}

function cacheFirst(request) {
  return caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response && response.status === 200 && response.type !== 'opaque') {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    });
  });
}

self.addEventListener('fetch', event => {
  event.respondWith(isShell(event.request) ? networkFirst(event.request) : cacheFirst(event.request));
});
