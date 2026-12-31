// Bump the version when the list of cached files changes.
// The root service-worker.js deletes the old 'scope-sighting-' caches, so do not reuse that prefix.
const CACHE_PREFIX = 'zeromyscope-app-';
const CACHE_NAME = CACHE_PREFIX + 'v2';
// Relative paths, so the app works from a subfolder (GitHub Pages).
const urlsToCache = [
    './',
    './index.html',
    './style.css',
    './calc.js',
    './app.js',
    './photo.js',
    './target.html',
    './target.js',
    './target.pdf',
    './target-large.pdf',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// Some hosts (Cloudflare Pages) redirect "page.html" to "page". Safari will not
// open a page from a redirected response, so keep a clean copy instead.
function unredirected(response) {
    return response.redirected
        ? new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers })
        : response;
}

// Install the service worker and cache fresh copies of the static assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => Promise.all(urlsToCache.map(url => fetch(url, { cache: 'reload' }).then(response => {
                if (!response.ok) {
                    throw new Error(`Could not cache ${url}`);
                }
                return cache.put(url, unredirected(response));
            }))))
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

    // A shortened page address such as "target" is stored as "target.html"
    const cached = caches.open(CACHE_NAME).then(cache => cache.match(request).then(match => {
        if (match || request.mode !== 'navigate') {
            return match;
        }
        const url = new URL(request.url);
        return url.pathname.endsWith('/') ? undefined : cache.match(`${url.pathname}.html`);
    }));
    const fresh = fetch(request.url, { cache: 'no-cache' }).then(original => {
        const response = unredirected(original);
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