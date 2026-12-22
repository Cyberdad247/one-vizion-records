// Only immutable-in-this-version public game files. Never store arbitrary requests.
const CACHE = 'ovr-booth-v7';
const GAME = '/booth/index.html';
const SHELL = [GAME, '/offline.html', '/label.webmanifest', '/club.html', '/register-game.js', '/booth/rig.js', '/booth/live.js', '/booth/manifest.webmanifest',
    '/booth/icons/app-192.png', '/booth/icons/app-180.png', '/booth/icons/app-512.png',
    '/booth/icons/app-maskable-512.png'];
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(SHELL.map(path => new Request(location.origin + path, {cache:'reload', redirect:'error'})));
        await self.skipWaiting();
    })());
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (/^ovr-booth-v[1-6]$/.test(name)) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== location.origin ||
        url.pathname.startsWith('/api/') || req.headers.has('range')) return;
    const nav = req.mode === 'navigate';
    const shell = SHELL.includes(url.pathname);
    if (!nav && !shell) return;
    event.respondWith((async () => {
        try { return await fetch(req); }
        catch {
            if (nav && url.pathname === '/app') {
                return Response.redirect(location.origin + GAME + '?app=1', 302);
            }
            if (shell) {
                const cache = await caches.open(CACHE);
                const hit = await cache.match(url.pathname);
                if (hit) return hit;
            }
            if (!nav) return Response.error();
            const fallback=await (await caches.open(CACHE)).match('/offline.html');
            if(fallback)return fallback;
            return new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="background:#100c1c;color:white;font:18px system-ui;padding:8%"><h1>Connection lost</h1><p>Reconnect to use this page. The built-in beat works offline.</p><a style="color:#ffda87" href="/booth/index.html?app=1">Play Vizionville</a></body></html>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
        }
    })());
});
