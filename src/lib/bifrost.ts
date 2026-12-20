// Server-only client for the Bifrost gateway (services/bifrost), which fronts the ACE Music engine.
// Every request is signed with HMAC-SHA256 over method, path, timestamp, nonce and body hash.
// Never import this from a "use client" component: the secret stays on the server.
import crypto from 'node:crypto';

function settings(): { base: string; keyId: string; secret: string } | null {
    const base = (process.env.BIFROST_URL ?? '').trim().replace(/\/+$/, '');
    const keyId = (process.env.BIFROST_KEY_ID ?? '').trim();
    const secret = (process.env.BIFROST_SECRET ?? '').trim();
    if (!base || !keyId || secret.length < 32) return null;
    return { base, keyId, secret };
}

export function isBifrostConfigured(): boolean {
    return settings() !== null;
}

/** Signed request to Bifrost. `path` starts with /v1. Returns the raw Response (JSON or audio). */
export async function bifrost(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Response> {
    const s = settings();
    if (!s) throw new Error('Bifrost is not configured');
    const raw = body === undefined ? '' : JSON.stringify(body);
    const ts = String(Date.now());
    const nonce = crypto.randomBytes(16).toString('hex');
    const bodyHash = crypto.createHash('sha256').update(raw).digest('hex');
    const signature = crypto.createHmac('sha256', s.secret).update([method, path, ts, nonce, bodyHash].join('\n')).digest('hex');
    return fetch(`${s.base}${path}`, {
        method,
        body: raw || undefined,
        cache: 'no-store',
        signal: AbortSignal.timeout(method === 'GET' && path.endsWith('/audio') ? 120_000 : 20_000),
        headers: {
            'Content-Type': 'application/json',
            'X-Bifrost-Key': s.keyId,
            'X-Bifrost-Ts': ts,
            'X-Bifrost-Nonce': nonce,
            'X-Bifrost-Signature': signature,
        },
    });
}

/** Forward a Bifrost JSON reply, or a short error when Bifrost cannot be reached. */
export async function relay(call: () => Promise<Response>): Promise<Response> {
    if (!isBifrostConfigured()) {
        return Response.json({ error: 'The Studio is not connected yet. Set BIFROST_URL, BIFROST_KEY_ID and BIFROST_SECRET.' }, { status: 503 });
    }
    try {
        const res = await call();
        const json = await res.json().catch(() => ({ error: `Bifrost answered ${res.status}` }));
        return Response.json(json, { status: res.status, headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
        console.error('[bifrost] request failed:', err instanceof Error ? err.message : err);
        return Response.json({ error: 'The Studio gateway did not respond' }, { status: 502 });
    }
}
