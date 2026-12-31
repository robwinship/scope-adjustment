// Bump the version when the list of cached files changes.
const CACHE_PREFIX = 'scope-sighting-';
const CACHE_NAME = CACHE_PREFIX + 'v5';
// Relative paths, so the app works from a subfolder (GitHub Pages).
const urlsToCache = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './photo.js',
    './target.html',
    './target.pdf',
    './target-large.pdf',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// Install the service worker and cache fresh copies of the static assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(urlsToCache.map(url => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

// Remove this app's old caches. Other apps on the same origin are left alone.
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys
                .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                .map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Serve from cache right away, then refresh the cache in the background.
// Changes show up the next time the app is opened.
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) {
        return;
    }

    const cached = caches.open(CACHE_NAME).then(cache => cache.match(request));
    const fresh = fetch(request.url, { cache: 'no-cache' }).then(response => {
        if (!response.ok) {
            return response;
        }
        const copy = response.clone();
        return caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy))
            .then(() => response);
    });

    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(cached.then(response => response || fresh));
});