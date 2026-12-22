import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const origin = 'https://preview.invalid';
const publicFile = path => new URL('../public' + path, import.meta.url);
const webmanifest = '/booth/manifest.webmanifest';
const manifest = JSON.parse(readFileSync(publicFile(webmanifest), 'utf8'));

test('installable game and Creator Club have all offline assets, including correct icon dimensions', async () => {
  const events = {};
  const cached = new Set();
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        const url = new URL(request.url);
        assert.equal(url.origin, origin);
        assert.ok(existsSync(publicFile(url.pathname)), url.pathname);
        cached.add(url.pathname);
      }
    },
    async match(path) { return cached.has(path) ? new Response(path) : undefined; }
  };
  const removed = [];
  runInNewContext(readFileSync(publicFile('/sw.js'), 'utf8'), {
    self: { addEventListener(name, fn) { events[name] = fn; }, skipWaiting() {}, clients: { claim() {} } },
    location: { origin }, URL, Request, Response,
    caches: { open: async () => cache, keys: async () => ['other-app', 'ovr-booth-v5'], delete: async k => removed.push(k) },
    fetch: async () => { throw new Error('Offline'); }
  });
  for (const name of ['install', 'activate']) {
    let promise;
    events[name]({waitUntil(p) { promise = p; }});
    await promise;
  }
  assert.deepEqual(removed, ['ovr-booth-v5']);
  for (const icon of manifest.icons) {
    const path = new URL(icon.src, origin + webmanifest).pathname;
    assert.ok(cached.has(path));
    const bytes = readFileSync(publicFile(path));
    assert.equal(icon.sizes, bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20));
  }
  const game = new URL(manifest.start_url, origin + webmanifest);
  assert.equal(game.origin, origin);
  for (const path of [game.pathname, webmanifest, '/club.html', '/register-game.js', '/booth/rig.js', '/booth/live.js']) {
    assert.ok(cached.has(path), path);
  }
  function simulate(path, mode='navigate', method='GET', headers={}) {
    let promise;
    events.fetch({request: {url:new URL(path,origin).href, method, mode, headers:new Headers(headers)}, respondWith(p){promise=p;}});
    return promise;
  }
  assert.equal((await simulate('/app')).headers.get('location'), game.href);
  assert.equal(await (await simulate(game.href)).text(), game.pathname);
  assert.equal(await (await simulate('/club.html#shop')).text(), '/club.html');
  for (const path of ['/api/club/tips?amount=5','/api/members/setlist','https://other.invalid/booth/index.html']) {
    assert.equal(simulate(path), undefined);
  }
  assert.equal(simulate('/booth/live.js','cors','POST'), undefined);
  assert.equal(simulate('/booth/live.js','cors','GET',{range:'bytes=0-5'}), undefined);
  assert.equal(simulate('/private.mp3','cors'), undefined);
  assert.equal(await (await simulate('/members')).text(), '/offline.html');
  assert.match(readFileSync(publicFile('/offline.html'),'utf8'), /Connection lost/);
});
