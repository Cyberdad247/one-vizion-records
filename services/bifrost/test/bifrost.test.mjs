import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createBifrost, loadConfig, Ledger, Heimdall, worst } from '../bifrost.mjs';
import { startFakeAce } from './fake-ace.mjs';

const SECRET = 'x'.repeat(40);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quiet = { info() {}, warn() {}, error() {} };

async function boot(extra = {}) {
    const ace = await startFakeAce({ songSeconds: 0.3 });
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bifrost-'));
    const cfg = loadConfig({ BIFROST_KEYS: `site:${SECRET}`, BIFROST_DATA_DIR: dir, ACE_URL: `http://127.0.0.1:${ace.port}`, BIFROST_PUBLIC_BASE_URL: 'https://hub.example/bifrost', BIFROST_PROBE_MS: '100', BIFROST_POLL_MS: '50', ...extra });
    const b = await createBifrost(cfg, { log: quiet });
    await new Promise(r => b.server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${b.server.address().port}`;
    const call = async (method, p, body, { secret = SECRET, key = 'site', nonce = crypto.randomBytes(12).toString('hex'), ts = Date.now() } = {}) => {
        const raw = body === undefined ? '' : JSON.stringify(body);
        const sig = crypto.createHmac('sha256', secret).update([method, p, String(ts), nonce, crypto.createHash('sha256').update(raw).digest('hex')].join('\n')).digest('hex');
        const res = await fetch(base + p, { method, body: raw || undefined, headers: { 'x-bifrost-key': key, 'x-bifrost-ts': String(ts), 'x-bifrost-nonce': nonce, 'x-bifrost-signature': sig, 'content-type': 'application/json' } });
        const type = res.headers.get('content-type') ?? '';
        return { status: res.status, body: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()), headers: res.headers };
    };
    return { ace, b, base, call, dir, async stop() { await b.close(); ace.server.close(); } };
}

test('lattice picks the worst decision', () => {
    assert.equal(worst(['allow', 'warn', 'review']), 'review');
    assert.equal(worst(['block', 'quarantine', 'allow']), 'quarantine');
    assert.equal(worst([]), 'allow');
});

test('config refuses short secrets', () => {
    assert.throws(() => loadConfig({ BIFROST_KEYS: 'site:short' }), /32\+/);
    assert.throws(() => loadConfig({}), /required/);
});

test('Heimdall moves through its states', () => {
    const h = new Heimdall();
    h.observe(true, 'warming'); assert.equal(h.state, 'DEGRADED');
    h.observe(true, 'ready'); assert.equal(h.state, 'OPEN');
    h.observe(false); h.observe(false); h.observe(false); assert.equal(h.state, 'SEALED');
    h.observe(true, 'ready'); assert.equal(h.state, 'RECOVERING');
    h.observe(true, 'ready'); assert.equal(h.state, 'OPEN');
    h.ragnarok(); h.observe(true, 'ready'); assert.equal(h.state, 'RAGNAROK');
});

test('a song goes from request to published file, and the ledger verifies', async () => {
    const t = await boot();
    try {
        const health = await fetch(t.base + '/health').then(r => r.json());
        assert.equal(health.heimdall, 'OPEN');
        const made = await t.call('POST', '/v1/songs', { caption: 'Crimson gold anthem, trap, 120 BPM', lyrics: '[Verse]\nOne Vizion', duration: 30, actor: { id: 'vashawn@example.com', role: 'admin' } });
        assert.equal(made.status, 202);
        let song;
        for (let i = 0; i < 60; i++) { song = (await t.call('GET', `/v1/songs/${made.body.id}`)).body; if (song.state === 'complete') break; await sleep(50); }
        assert.equal(song.state, 'complete');
        assert.equal(song.metadata.bpm, 118);
        assert.equal(song.seconds, 30);
        const audio = await t.call('GET', `/v1/songs/${made.body.id}/audio`);
        assert.equal(audio.status, 200);
        assert.deepEqual(audio.body.subarray(0, 3), Buffer.from('ID3'));
        const pub = await t.call('POST', `/v1/songs/${made.body.id}/publish`, { actor: { id: 'vashawn@example.com' } });
        assert.equal(pub.status, 200);
        assert.match(pub.body.published.audio_url, /^https:\/\/hub\.example\/bifrost\/public\/songs\/[0-9a-f]{32}\.mp3$/);
        const file = pub.body.published.audio_url.split('/public/')[1];
        const pubRes = await fetch(`${t.base}/public/${file}`, { headers: { Range: 'bytes=0-2' } });
        assert.equal(pubRes.status, 206);
        assert.equal(Buffer.from(await pubRes.arrayBuffer()).toString(), 'ID3');
        const list = await t.call('GET', '/v1/songs?limit=5');
        assert.equal(list.body.songs[0].id, made.body.id);
        const root = await t.call('GET', '/v1/ledger/root');
        await t.stop();
        const v = await Ledger.verify(path.join(t.dir, 'ledger.jsonl'));
        assert.ok(v.ok);
        // Shutdown records Heimdall entering RAGNAROK, so the final root is one entry past the one read above.
        assert.equal(v.root, t.b.ledger.head);
        assert.equal(v.seq, root.body.seq + 1);
    } finally { await t.stop().catch(() => {}); }
});

test('bad signatures, stale timestamps and replays are refused; repeated failures quarantine the key', async () => {
    const t = await boot();
    try {
        assert.equal((await t.call('GET', '/v1/songs', undefined, { secret: 'y'.repeat(40) })).status, 401);
        assert.equal((await t.call('GET', '/v1/songs', undefined, { ts: Date.now() - 10 * 60_000 })).status, 401);
        assert.equal((await t.call('GET', '/v1/songs', undefined, { key: 'nobody' })).status, 401);
        const nonce = 'fixednonce1234567890';
        assert.equal((await t.call('GET', '/v1/songs', undefined, { nonce })).status, 200);
        assert.equal((await t.call('GET', '/v1/songs', undefined, { nonce })).status, 403);
        for (let i = 0; i < 4; i++) await t.call('GET', '/v1/songs', undefined, { secret: 'z'.repeat(40) });
        assert.equal((await t.call('GET', '/v1/songs')).status, 403, 'key is quarantined even with a good signature');
    } finally { await t.stop(); }
});

test('rate limit, queue bound and review flag', async () => {
    const t = await boot({ BIFROST_RATE_PER_HOUR: '2', BIFROST_QUEUE_MAX: '50' });
    try {
        const a = { id: 'artist-1', role: 'artist' };
        const first = await t.call('POST', '/v1/songs', { caption: 'see https://example.com', actor: a });
        assert.equal(first.status, 202);
        assert.equal(first.body.review, true);
        assert.equal((await t.call('POST', '/v1/songs', { caption: 'two', actor: a })).status, 202);
        assert.equal((await t.call('POST', '/v1/songs', { caption: 'three', actor: a })).status, 429);
        assert.equal((await t.call('POST', '/v1/songs', { actor: { id: 'artist-2' } })).status, 400);
    } finally { await t.stop(); }
    const q = await boot({ BIFROST_QUEUE_MAX: '1' });
    try {
        q.ace.state.readiness = 'warming';
        await sleep(250);
        assert.equal((await q.call('POST', '/v1/songs', { caption: 'one', actor: { id: 'a' } })).body.state, 'queued');
        assert.equal((await q.call('POST', '/v1/songs', { caption: 'two', actor: { id: 'b' } })).status, 429);
    } finally { await q.stop(); }
});

test('Heimdall seals when the engine disappears and new songs are refused', async () => {
    const t = await boot();
    try {
        t.ace.state.down = true;
        await sleep(600);
        assert.equal((await fetch(t.base + '/health').then(r => r.json())).heimdall, 'SEALED');
        assert.equal((await t.call('POST', '/v1/songs', { caption: 'x', actor: { id: 'a' } })).status, 503);
        t.ace.state.down = false;
        await sleep(400);
        assert.equal((await fetch(t.base + '/health').then(r => r.json())).heimdall, 'OPEN');
    } finally { await t.stop(); }
});
