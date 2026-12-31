// The app used to live at this address and now lives in app/, with its own worker.
// This one replaces the old worker, removes its offline copy, then removes itself.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith('scope-sighting-')).map(key => caches.delete(key)));
        await self.registration.unregister();
        const pages = await self.clients.matchAll({ type: 'window' });
        await Promise.all(pages.map(page => page.navigate(page.url).catch(() => {})));
    })());
});
