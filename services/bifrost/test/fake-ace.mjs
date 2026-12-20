// Stand-in for the acemusic HTTP API (only what Bifrost uses), for tests and local development.
// Mirrors the real service's rule: requests must carry a loopback Host header.
import http from 'node:http';
import crypto from 'node:crypto';

export function startFakeAce({ port = 0, songSeconds = 0.6, readiness = 'ready' } = {}) {
    const sessions = new Map();
    const state = { readiness, down: false };
    const mp3 = Buffer.concat([Buffer.from('ID3'), crypto.randomBytes(4096)]);
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    const server = http.createServer((req, res) => {
        const host = (req.headers.host ?? '').split(':')[0];
        const send = (code, obj, type = 'application/json') => { const b = Buffer.isBuffer(obj) ? obj : Buffer.from(JSON.stringify(obj)); res.writeHead(code, { 'Content-Type': type, 'Content-Length': b.length }); res.end(b); };
        if (state.down) { req.socket.destroy(); return; }
        if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) return send(403, { error: 'host not allowed' });
        const url = new URL(req.url, 'http://x');
        const m = url.pathname.match(/^\/api\/sessions\/([0-9a-f]{32})(?:\/(\w+))?$/);
        let body = '';
        req.on('data', c => (body += c));
        req.on('end', () => {
            if (url.pathname === '/api/info') return send(200, { readiness: state.readiness, busy: [...sessions.values()].some(s => s.status === 'running') });
            if (url.pathname === '/api/sessions' && req.method === 'POST') {
                const opts = JSON.parse(body || '{}');
                if (!opts.caption) return send(400, { error: 'caption is required' });
                const id = crypto.randomBytes(16).toString('hex');
                sessions.set(id, { id, status: 'running', started: Date.now(), options: { seed: 7, ...opts } });
                return send(200, { id, status: 'running', options: { seed: 7, ...opts }, song: { title: opts.caption }, batch: [id] });
            }
            const s = m && sessions.get(m[1]);
            if (m && !s) return send(404, { error: 'unknown session or range' });
            if (s) {
                const elapsed = (Date.now() - s.started) / 1000;
                if (s.status === 'running' && elapsed > songSeconds) s.status = 'complete';
                if (!m[2]) return send(200, { id: s.id, status: s.status, options: s.options });
                if (m[2] === 'events') {
                    const events = [{ seq: 1, event: 'status', status: 'running', seed: 7 }, { seq: 2, event: 'metadata', metadata: { bpm: 118, keyscale: 'A minor', duration: 30, language: 'en' } }];
                    if (s.status === 'complete') events.push({ seq: 3, event: 'audio', start: 0, end: 48000 * 30, sample_rate: 48000 }, { seq: 4, event: 'status', status: 'complete' });
                    const since = Number(url.searchParams.get('since') ?? 0);
                    return send(200, { events: events.filter(e => e.seq > since), status: s.status, progress: s.status === 'running' ? { stage: 'dit', current: 4, total: 8 } : null });
                }
                if (m[2] === 'stop') { s.status = 'stopped'; return send(200, { id: s.id, status: s.status }); }
                if (m[2] === 'mp3') return s.status === 'running' ? send(400, { error: 'no audio yet' }) : send(200, mp3, 'audio/mpeg');
                if (m[2] === 'cover') return send(200, png, 'image/png');
            }
            send(404, { error: 'not found' });
        });
    });
    return new Promise(r => server.listen(port, '127.0.0.1', () => r({ server, port: server.address().port, state, mp3 })));
}

if (process.argv[1]?.endsWith('fake-ace.mjs')) {
    const { port } = await startFakeAce({ port: Number(process.env.PORT ?? 23765), songSeconds: Number(process.env.SONG_SECONDS ?? 4) });
    console.log(`fake acemusic on 127.0.0.1:${port}`);
}
