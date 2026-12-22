// Offline shell for the 1VIZION phone app. Pages, the set list and beat maps are network-first
// with a cached fallback. The members API, audio and video always go to the network and are never cached.
const CACHE = 'ovr-booth-v4';
const SHELL = ['./rig.js', './live.js', './index.html?app=1', './index.html', './manifest.webmanifest', './icons/app-192.png', './icons/app-512.png'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ovr-booth-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
    const req = e.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || /\.(mp3|mp4|webm)$/i.test(url.pathname)) return;
    e.respondWith(
        fetch(req).then(res => {
            if (res.ok) caches.open(CACHE).then(c => c.put(req, res.clone()));
            return res;
        }).catch(async () => (await caches.match(req)) || (req.mode === 'navigate' ? caches.match('./index.html?app=1') : Response.error())),
    );
});
