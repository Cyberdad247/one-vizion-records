#!/usr/bin/env node
// Bifrost: the trust gateway between the One Vizion Records site and the ACE Music engine.
//
// The ACE Music service (acemusic) has no login and answers only on loopback. Bifrost runs on the
// same machine, is the only public way in, and adds what production needs:
//   - signed envelopes: every /v1 request carries an HMAC-SHA256 signature, timestamp and nonce
//   - trust lattice: each check returns allow < warn < review < block < quarantine; the worst wins
//   - Heimdall: a 7-state health machine for the engine (BOOT, PROBING, OPEN, DEGRADED, SEALED,
//     RECOVERING, RAGNAROK) that decides when new songs may start
//   - a bounded priority queue and per-actor rate limits in front of the GPU
//   - a hash-chained provenance ledger whose head is the Yggdrasil root (GET /v1/ledger/root)
//   - publishing: a finished song is copied to a public folder so the site can list it
// No dependencies: Node 22 or newer.

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

// ── configuration ───────────────────────────────────────────────────────────
const env = process.env;
export function loadConfig(e = env) {
    const keys = new Map();
    for (const pair of (e.BIFROST_KEYS ?? '').split(',').map(s => s.trim()).filter(Boolean)) {
        const i = pair.indexOf(':');
        const id = pair.slice(0, i), secret = pair.slice(i + 1);
        if (i < 1 || secret.length < 32) throw new Error(`BIFROST_KEYS entry "${id || pair.slice(0, 8)}" needs id:secret with a secret of 32+ characters`);
        keys.set(id, secret);
    }
    if (!keys.size) throw new Error('BIFROST_KEYS is required (keyId:secret[,keyId2:secret2])');
    const dataDir = path.resolve(e.BIFROST_DATA_DIR ?? './data');
    return {
        port: Number(e.BIFROST_PORT ?? 8787),
        host: e.BIFROST_HOST ?? '127.0.0.1',
        aceUrl: new URL(e.ACE_URL ?? 'http://127.0.0.1:23765'),
        keys,
        dataDir,
        publicDir: path.resolve(e.BIFROST_PUBLIC_DIR ?? path.join(dataDir, 'public')),
        publicBaseUrl: (e.BIFROST_PUBLIC_BASE_URL ?? '').replace(/\/+$/, ''),
        maxActive: Math.max(1, Number(e.BIFROST_MAX_ACTIVE ?? 1)),
        queueMax: Math.max(1, Number(e.BIFROST_QUEUE_MAX ?? 20)),
        ratePerHour: Math.max(1, Number(e.BIFROST_RATE_PER_HOUR ?? 20)),
        probeMs: Number(e.BIFROST_PROBE_MS ?? 10_000),
        pollMs: Number(e.BIFROST_POLL_MS ?? 2_000),
        skewMs: 5 * 60_000,
    };
}

// ── small helpers ───────────────────────────────────────────────────────────
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const now = () => Date.now();
const ID = /^[0-9a-f]{32}$/;
function json(res, status, body, headers = {}) {
    const data = JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(data), 'Cache-Control': 'no-store', ...headers });
    res.end(data);
}
async function readBody(req, limit = 64 * 1024) {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
        size += c.length;
        if (size > limit) throw Object.assign(new Error('Body too large'), { status: 413 });
        chunks.push(c);
    }
    return Buffer.concat(chunks);
}
async function writeAtomic(file, text) {
    const tmp = `${file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, text);
    await fsp.rename(tmp, file);
}
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, max) : undefined);
const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : undefined);

// ── trust lattice ───────────────────────────────────────────────────────────
export const LATTICE = ['allow', 'warn', 'review', 'block', 'quarantine'];
export const worst = decisions => decisions.reduce((a, b) => (LATTICE.indexOf(b) > LATTICE.indexOf(a) ? b : a), 'allow');

// ── provenance ledger (hash chain; the head hash is the Yggdrasil root) ─────
export class Ledger {
    constructor(file) { this.file = file; this.seq = 0; this.head = '0'.repeat(64); this.ok = true; }
    static hash(prev, entry) { return sha256(prev + JSON.stringify(entry)); }
    async open() {
        let raw = '';
        try { raw = await fsp.readFile(this.file, 'utf8'); } catch { /* new ledger */ }
        for (const line of raw.split('\n').filter(Boolean)) {
            const { hash, ...entry } = JSON.parse(line);
            if (entry.prev !== this.head || Ledger.hash(this.head, entry) !== hash) this.ok = false;
            this.head = hash; this.seq = entry.seq;
        }
        this.stream = fs.createWriteStream(this.file, { flags: 'a' });
        return this;
    }
    append(record) {
        const entry = { seq: this.seq + 1, ts: new Date().toISOString(), prev: this.head, ...record };
        const hash = Ledger.hash(this.head, entry);
        this.stream.write(JSON.stringify({ ...entry, hash }) + '\n');
        this.seq = entry.seq; this.head = hash;
        return hash;
    }
    async close() { await new Promise(r => (this.stream ? this.stream.end(r) : r())); }
    static async verify(file) {
        let head = '0'.repeat(64), seq = 0;
        const lines = (await fsp.readFile(file, 'utf8')).split('\n').filter(Boolean);
        for (const [i, line] of lines.entries()) {
            const { hash, ...entry } = JSON.parse(line);
            if (entry.prev !== head || Ledger.hash(head, entry) !== hash) return { ok: false, brokenAt: i + 1, seq, root: head };
            head = hash; seq = entry.seq;
        }
        return { ok: true, seq, root: head };
    }
}

// ── Heimdall: engine health state machine ───────────────────────────────────
export class Heimdall {
    constructor(onChange) { this.state = 'BOOT'; this.fails = 0; this.oks = 0; this.readiness = null; this.onChange = onChange; }
    set(next, why) { if (next !== this.state) { const prev = this.state; this.state = next; this.onChange?.(prev, next, why); } }
    canStart() { return this.state === 'OPEN' || this.state === 'RECOVERING'; }
    canRead() { return this.state !== 'RAGNAROK' && this.state !== 'BOOT'; }
    observe(ok, readiness) {
        if (this.state === 'RAGNAROK') return;
        this.readiness = readiness ?? null;
        if (!ok) {
            this.oks = 0; this.fails++;
            if (this.fails >= 3) this.set('SEALED', 'engine unreachable 3 times');
            else if (this.state === 'OPEN') this.set('DEGRADED', 'engine probe failed');
            else if (this.state === 'BOOT') this.set('PROBING', 'first probe failed');
            return;
        }
        this.fails = 0;
        if (readiness !== 'ready') { this.oks = 0; this.set('DEGRADED', `engine ${readiness}`); return; }
        this.oks++;
        if (this.state === 'SEALED') this.set('RECOVERING', 'engine answered again');
        else if (this.state === 'RECOVERING' && this.oks >= 2) this.set('OPEN', 'engine stable');
        else if (this.state !== 'RECOVERING') this.set('OPEN', 'engine ready');
    }
    ragnarok() { this.set('RAGNAROK', 'shutting down'); }
}

// ── engine client (loopback only, loopback Host header as acemusic requires) ─
export function makeEngine(aceUrl) {
    const request = (method, p, body, { stream = false, timeout = 15_000 } = {}) => new Promise((resolve, reject) => {
        const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
        const req = http.request({
            host: aceUrl.hostname, port: aceUrl.port || 80, path: p, method,
            headers: { Host: `localhost:${aceUrl.port || 80}`, Accept: 'application/json', ...(data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {}) },
            timeout,
        }, res => {
            if (stream) return resolve(res);
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => {
                const raw = Buffer.concat(chunks).toString('utf8');
                let parsed = null;
                try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = { error: raw.slice(0, 200) }; }
                resolve({ status: res.statusCode, body: parsed });
            });
        });
        req.on('timeout', () => req.destroy(new Error('engine timeout')));
        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
    return {
        info: () => request('GET', '/api/info'),
        create: opts => request('POST', '/api/sessions', opts),
        get: id => request('GET', `/api/sessions/${id}`),
        events: (id, since) => request('GET', `/api/sessions/${id}/events?since=${since}&progress=1`),
        stop: id => request('POST', `/api/sessions/${id}/stop`, {}),
        file: (id, kind) => request('GET', `/api/sessions/${id}/${kind}`, undefined, { stream: true, timeout: 120_000 }),
    };
}

// ── the gateway ─────────────────────────────────────────────────────────────
export async function createBifrost(cfg, { engine = makeEngine(cfg.aceUrl), log = console } = {}) {
    await fsp.mkdir(path.join(cfg.publicDir, 'songs'), { recursive: true });
    const ledger = await new Ledger(path.join(cfg.dataDir, 'ledger.jsonl')).open();
    if (!ledger.ok) log.warn('[bifrost] ledger chain is broken; new entries keep chaining from the last line. Run `node bifrost.mjs verify` for details.');
    const heimdall = new Heimdall((from, to, why) => { ledger.append({ actor: 'heimdall', action: 'state', decision: 'allow', from, to, why }); log.info(`[heimdall] ${from} → ${to} (${why})`); });

    const jobsFile = path.join(cfg.dataDir, 'jobs.json');
    let jobs = [];
    try { jobs = JSON.parse(await fsp.readFile(jobsFile, 'utf8')); } catch { jobs = []; }
    let saveTimer = null;
    const persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => writeAtomic(jobsFile, JSON.stringify(jobs.slice(-500))).catch(e => log.error('[bifrost] save failed', e)), 200); };
    const byId = id => jobs.find(j => j.id === id);
    const queued = () => jobs.filter(j => j.state === 'queued').sort((a, b) => a.priority - b.priority || a.created - b.created);
    const active = () => jobs.filter(j => j.state === 'running' || j.state === 'submitting');

    // replay protection and key quarantine
    const nonces = new Map();
    const badSigs = new Map();
    const quarantine = new Map();
    const buckets = new Map();

    function verifyEnvelope(req, raw, url) {
        const keyId = req.headers['x-bifrost-key'], ts = Number(req.headers['x-bifrost-ts']), nonce = req.headers['x-bifrost-nonce'], sig = req.headers['x-bifrost-signature'];
        const decisions = [];
        if (typeof keyId !== 'string' || !cfg.keys.has(keyId)) return { decision: 'block', reason: 'unknown key' };
        if ((quarantine.get(keyId) ?? 0) > now()) return { decision: 'quarantine', reason: 'key quarantined after repeated bad signatures', keyId };
        if (!Number.isFinite(ts) || Math.abs(now() - ts) > cfg.skewMs) decisions.push('block');
        if (typeof nonce !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(nonce)) decisions.push('block');
        const canonical = [req.method, url.pathname + url.search, String(ts), String(nonce), sha256(raw)].join('\n');
        const expected = crypto.createHmac('sha256', cfg.keys.get(keyId)).update(canonical).digest();
        const given = typeof sig === 'string' && /^[0-9a-f]{64}$/.test(sig) ? Buffer.from(sig, 'hex') : Buffer.alloc(0);
        const sigOk = given.length === expected.length && crypto.timingSafeEqual(given, expected);
        if (!sigOk) {
            const recent = (badSigs.get(keyId) ?? []).filter(t => t > now() - 10 * 60_000);
            recent.push(now()); badSigs.set(keyId, recent);
            if (recent.length >= 5) { quarantine.set(keyId, now() + 15 * 60_000); return { decision: 'quarantine', reason: 'repeated bad signatures', keyId }; }
            return { decision: 'block', reason: 'bad signature', keyId };
        }
        const seen = nonces.get(nonce);
        if (seen && seen > now()) return { decision: 'quarantine', reason: 'replayed nonce', keyId };
        nonces.set(nonce, now() + 2 * cfg.skewMs);
        if (nonces.size > 50_000) for (const [n, exp] of nonces) if (exp < now()) nonces.delete(n);
        const decision = worst(decisions);
        return { decision, reason: decision === 'allow' ? 'ok' : 'stale or malformed envelope', keyId };
    }

    function takeToken(actorId) {
        const b = buckets.get(actorId) ?? { tokens: cfg.ratePerHour, at: now() };
        b.tokens = Math.min(cfg.ratePerHour, b.tokens + ((now() - b.at) / 3_600_000) * cfg.ratePerHour);
        b.at = now();
        if (b.tokens < 1) { buckets.set(actorId, b); return false; }
        b.tokens -= 1; buckets.set(actorId, b); return true;
    }

    function cleanSongRequest(body) {
        const actor = body?.actor ?? {};
        const req = {
            caption: text(body?.caption, 1000)?.trim(),
            lyrics: text(body?.lyrics, 5000),
            duration: int(body?.duration, 10, 600),
            seed: int(body?.seed, 0, 2 ** 31 - 1),
            bpm: int(body?.bpm, 40, 240),
            keyscale: text(body?.keyscale, 24)?.trim() || undefined,
            language: /^[a-z]{2,3}$/.test(body?.language ?? '') ? body.language : undefined,
        };
        const who = { id: text(actor.id, 120)?.trim() || 'unknown', role: actor.role === 'admin' ? 'admin' : 'artist' };
        const decisions = [];
        if (!req.caption) decisions.push('block');
        if (/https?:\/\//i.test(`${req.caption} ${req.lyrics ?? ''}`)) decisions.push('review');
        return { req: Object.fromEntries(Object.entries(req).filter(([, v]) => v !== undefined && v !== '')), who, decision: worst(decisions) };
    }

    const view = j => ({
        id: j.id, state: j.state, status: j.status ?? null, created: new Date(j.created).toISOString(),
        actor: j.actor, review: j.review || undefined, options: j.options, metadata: j.metadata ?? null,
        progress: j.progress ?? null, seconds: j.seconds ?? 0, error: j.error ?? null,
        position: j.state === 'queued' ? queued().findIndex(q => q.id === j.id) + 1 : undefined,
        published: j.published ?? null,
    });

    // ── engine loops ────────────────────────────────────────────────────────
    async function probe() {
        try {
            const r = await engine.info();
            heimdall.observe(r.status === 200, r.body?.readiness);
        } catch { heimdall.observe(false); }
    }
    async function pump() {
        while (heimdall.canStart() && active().length < cfg.maxActive && queued().length) {
            const job = queued()[0];
            job.state = 'submitting';
            try {
                const r = await engine.create({ ...job.options, streaming: true });
                if (r.status !== 200 || !ID.test(r.body?.id ?? '')) throw new Error(r.body?.error ?? `engine answered ${r.status}`);
                Object.assign(job, { upstream: r.body.id, state: 'running', status: r.body.status, since: 0 });
                ledger.append({ actor: job.actor.id, action: 'song.start', decision: 'allow', job: job.id, upstream: r.body.id });
            } catch (e) {
                Object.assign(job, { state: 'failed', error: String(e.message ?? e).slice(0, 200) });
                ledger.append({ actor: job.actor.id, action: 'song.start', decision: 'block', job: job.id, why: job.error });
            }
            persist();
        }
    }
    async function poll() {
        for (const job of active().filter(j => j.upstream)) {
            try {
                const r = await engine.events(job.upstream, job.since ?? 0);
                if (r.status === 404) { Object.assign(job, { state: 'failed', error: 'engine lost the song' }); continue; }
                if (r.status !== 200) continue;
                for (const ev of r.body.events ?? []) {
                    job.since = Math.max(job.since ?? 0, ev.seq ?? 0);
                    if (ev.event === 'metadata') job.metadata = ev.metadata;
                    if (ev.event === 'audio' && ev.end) job.seconds = Math.round(ev.end / (ev.sample_rate || 48000));
                    if (ev.event === 'error') job.error = String(ev.message ?? 'engine error').slice(0, 200);
                    if (ev.event === 'status' && ev.seed !== undefined) job.options.seed = ev.seed;
                }
                job.progress = r.body.progress ?? null;
                job.status = r.body.status;
                if (['complete', 'failed', 'stopped'].includes(r.body.status)) {
                    job.state = r.body.status;
                    ledger.append({ actor: job.actor.id, action: `song.${r.body.status}`, decision: 'allow', job: job.id, seconds: job.seconds });
                }
            } catch { /* engine blip: Heimdall decides */ }
        }
        persist();
    }
    const timers = [setInterval(probe, cfg.probeMs), setInterval(() => { pump(); poll(); }, cfg.pollMs)];
    await probe();

    // ── HTTP ────────────────────────────────────────────────────────────────
    async function servePublic(req, res, url) {
        const name = decodeURIComponent(url.pathname.slice('/public/songs/'.length));
        if (!/^[0-9a-f]{32}\.(mp3|jpg|png|webp)$/.test(name)) return json(res, 404, { error: 'not found' });
        const file = path.join(cfg.publicDir, 'songs', name);
        let st;
        try { st = await fsp.stat(file); } catch { return json(res, 404, { error: 'not found' }); }
        const type = { mp3: 'audio/mpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[name.split('.').pop()];
        const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' };
        const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
        if (m && (m[1] || m[2])) {
            let start = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));
            let end = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
            if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
            res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
            return pipeline(fs.createReadStream(file, { start, end }), res).catch(() => {});
        }
        res.writeHead(200, { ...head, 'Content-Length': st.size });
        if (req.method === 'HEAD') return res.end();
        return pipeline(fs.createReadStream(file), res).catch(() => {});
    }

    async function publish(job) {
        const dir = path.join(cfg.publicDir, 'songs');
        const audio = await engine.file(job.upstream, 'mp3');
        if (audio.statusCode !== 200) { audio.resume(); throw new Error(`engine has no audio (${audio.statusCode})`); }
        const tmp = path.join(dir, `${job.upstream}.mp3.tmp`);
        await pipeline(audio, fs.createWriteStream(tmp));
        await fsp.rename(tmp, path.join(dir, `${job.upstream}.mp3`));
        let cover = null;
        try {
            const img = await engine.file(job.upstream, 'cover');
            const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[(img.headers['content-type'] ?? '').split(';')[0]];
            if (img.statusCode === 200 && ext) { await pipeline(img, fs.createWriteStream(path.join(dir, `${job.upstream}.${ext}`))); cover = `${job.upstream}.${ext}`; }
            else img.resume();
        } catch { /* cover is optional */ }
        const base = `${cfg.publicBaseUrl}/public/songs`;
        return { audio_url: `${base}/${job.upstream}.mp3`, cover_url: cover ? `${base}/${cover}` : null };
    }

    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, 'http://bifrost.local');
        try {
            if (req.method === 'GET' && url.pathname === '/health') {
                return json(res, 200, { heimdall: heimdall.state, engine: heimdall.readiness, queued: queued().length, active: active().length, ledger: { seq: ledger.seq, ok: ledger.ok } });
            }
            if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname.startsWith('/public/songs/')) return servePublic(req, res, url);
            if (!url.pathname.startsWith('/v1/')) return json(res, 404, { error: 'not found' });
            if (heimdall.state === 'RAGNAROK') return json(res, 503, { error: 'Bifrost is shutting down' }, { 'Retry-After': '30' });

            const raw = await readBody(req);
            const env = verifyEnvelope(req, raw, url);
            if (env.decision === 'block' || env.decision === 'quarantine') {
                ledger.append({ actor: env.keyId ?? 'anonymous', action: `${req.method} ${url.pathname}`, decision: env.decision, why: env.reason });
                return json(res, env.decision === 'quarantine' ? 403 : 401, { error: env.decision === 'quarantine' ? 'Key quarantined' : 'Invalid signature' });
            }
            let body = {};
            if (raw.length) { try { body = JSON.parse(raw.toString('utf8')); } catch { return json(res, 400, { error: 'Body must be JSON' }); } }

            const parts = url.pathname.split('/').filter(Boolean); // v1, …
            if (parts[1] === 'ledger' && parts[2] === 'root' && req.method === 'GET') return json(res, 200, { seq: ledger.seq, root: ledger.head, ok: ledger.ok });
            if (parts[1] !== 'songs') return json(res, 404, { error: 'not found' });

            if (parts.length === 2 && req.method === 'POST') {
                const { req: options, who, decision } = cleanSongRequest(body);
                if (decision === 'block') return json(res, 400, { error: 'caption is required' });
                if (!takeToken(who.id)) {
                    ledger.append({ actor: who.id, action: 'song.create', decision: 'block', why: 'rate limit' });
                    return json(res, 429, { error: `Limit of ${cfg.ratePerHour} songs per hour reached` }, { 'Retry-After': '300' });
                }
                if (queued().length >= cfg.queueMax) {
                    ledger.append({ actor: who.id, action: 'song.create', decision: 'block', why: 'queue full' });
                    return json(res, 429, { error: 'The studio queue is full. Try again soon.' }, { 'Retry-After': '60' });
                }
                if (heimdall.state === 'SEALED') return json(res, 503, { error: 'The song engine is offline' }, { 'Retry-After': '60' });
                const job = { id: crypto.randomBytes(16).toString('hex'), state: 'queued', created: now(), actor: who, priority: who.role === 'admin' ? 0 : 1, options, review: decision === 'review' };
                jobs.push(job); persist();
                ledger.append({ actor: who.id, action: 'song.create', decision, job: job.id, caption: sha256(options.caption).slice(0, 16) });
                pump();
                return json(res, 202, view(job));
            }
            if (parts.length === 2 && req.method === 'GET') {
                const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));
                return json(res, 200, { songs: jobs.slice(-limit).reverse().map(view) });
            }
            const job = ID.test(parts[2] ?? '') ? byId(parts[2]) : null;
            if (!job) return json(res, 404, { error: 'unknown song' });

            if (parts.length === 3 && req.method === 'GET') return json(res, 200, view(job));
            if (parts[3] === 'audio' && req.method === 'GET') {
                if (!job.upstream || !heimdall.canRead()) return json(res, 409, { error: 'No audio yet' });
                const audio = await engine.file(job.upstream, 'mp3');
                if (audio.statusCode !== 200) { audio.resume(); return json(res, 409, { error: 'No audio yet' }); }
                res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', ...(audio.headers['content-length'] ? { 'Content-Length': audio.headers['content-length'] } : {}) });
                return pipeline(audio, res).catch(() => {});
            }
            if (parts[3] === 'stop' && req.method === 'POST') {
                if (job.state === 'queued') { job.state = 'stopped'; persist(); }
                else if (job.upstream && job.state === 'running') await engine.stop(job.upstream);
                ledger.append({ actor: text(body?.actor?.id, 120) ?? env.keyId, action: 'song.stop', decision: 'allow', job: job.id });
                return json(res, 200, view(job));
            }
            if (parts[3] === 'publish' && req.method === 'POST') {
                if (job.state !== 'complete' || !job.upstream) return json(res, 409, { error: 'Only a finished song can be published' });
                if (!cfg.publicBaseUrl) return json(res, 503, { error: 'BIFROST_PUBLIC_BASE_URL is not set' });
                if (!job.published) {
                    job.published = await publish(job);
                    persist();
                    ledger.append({ actor: text(body?.actor?.id, 120) ?? env.keyId, action: 'song.publish', decision: 'allow', job: job.id, audio: job.published.audio_url });
                }
                return json(res, 200, view(job));
            }
            return json(res, 404, { error: 'not found' });
        } catch (e) {
            const status = e.status ?? 500;
            if (status >= 500) log.error('[bifrost]', e);
            if (!res.headersSent) json(res, status, { error: status === 413 ? 'Request too large' : 'Gateway error' });
            else res.destroy();
        }
    });

    async function close() {
        heimdall.ragnarok();
        timers.forEach(clearInterval);
        await new Promise(r => server.close(r));
        clearTimeout(saveTimer);
        await writeAtomic(jobsFile, JSON.stringify(jobs.slice(-500)));
        await ledger.close();
    }
    return { server, heimdall, ledger, close, jobs: () => jobs };
}

// ── CLI ─────────────────────────────────────────────────────────────────────
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
    const cmd = process.argv[2] ?? 'serve';
    if (cmd === 'verify') {
        const file = path.join(path.resolve(env.BIFROST_DATA_DIR ?? './data'), 'ledger.jsonl');
        const r = await Ledger.verify(file);
        console.log(JSON.stringify(r));
        process.exit(r.ok ? 0 : 1);
    }
    if (cmd === 'keygen') { console.log(`site:${crypto.randomBytes(32).toString('base64url')}`); process.exit(0); }
    const cfg = loadConfig();
    await fsp.mkdir(cfg.dataDir, { recursive: true });
    const b = await createBifrost(cfg);
    b.server.listen(cfg.port, cfg.host, () => console.info(`[bifrost] listening on ${cfg.host}:${cfg.port}, engine ${cfg.aceUrl.origin}`));
    let stopping = false;
    for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => {
        if (stopping) return; stopping = true;
        console.info(`[bifrost] ${sig}: draining`);
        await b.close();
        process.exit(0);
    });
}
