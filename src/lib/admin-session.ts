// Signed admin session tokens (HMAC-SHA256) using the Web Crypto API.
// Server-only. The signing secret and the admin password live in env vars.

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface AdminSession {
    email: string;
    exp: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function base64url(bytes: Uint8Array): string {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64url(value: string): Uint8Array<ArrayBuffer> {
    const padded = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + padded);
    const out = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
}

function secret(): string | null {
    const value = (process.env.ADMIN_SESSION_SECRET ?? '').trim();
    return value.length >= 16 ? value : null;
}

function adminPassword(): string | null {
    const value = process.env.ADMIN_PASSWORD ?? '';
    return value.trim() !== '' ? value : null;
}

export function isAdminAuthConfigured(): boolean {
    return secret() !== null && adminPassword() !== null;
}

async function hmacKey(): Promise<CryptoKey> {
    const value = secret();
    if (!value) throw new Error('ADMIN_SESSION_SECRET is not set');
    return crypto.subtle.importKey(
        'raw',
        encoder.encode(value),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign', 'verify'],
    );
}

async function sha256(value: string): Promise<Uint8Array<ArrayBuffer>> {
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
    const out = new Uint8Array(new ArrayBuffer(digest.byteLength));
    out.set(new Uint8Array(digest));
    return out;
}

/** Constant-time password check against ADMIN_PASSWORD. */
export async function verifyAdminPassword(password: string): Promise<boolean> {
    const expected = adminPassword();
    if (!expected) return false;
    const [a, b] = await Promise.all([sha256(password), sha256(expected)]);
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
    return diff === 0;
}

export async function createAdminSession(email: string, ttlMs = SESSION_TTL_MS): Promise<{ token: string; expires_at: number }> {
    const exp = Date.now() + ttlMs;
    const payload = base64url(encoder.encode(JSON.stringify({ email, exp } satisfies AdminSession)));
    const signature = await crypto.subtle.sign('HMAC', await hmacKey(), encoder.encode(payload));
    return { token: `v1.${payload}.${base64url(new Uint8Array(signature))}`, expires_at: exp };
}

export async function verifyAdminSession(token: string): Promise<AdminSession | null> {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'v1') return null;
    const [, payload, sig] = parts;

    try {
        const valid = await crypto.subtle.verify(
            'HMAC',
            await hmacKey(),
            fromBase64url(sig),
            encoder.encode(payload),
        );
        if (!valid) return null;

        const data: unknown = JSON.parse(decoder.decode(fromBase64url(payload)));
        if (!data || typeof data !== 'object') return null;
        const { email, exp } = data as Partial<AdminSession>;
        if (typeof email !== 'string' || typeof exp !== 'number') return null;
        if (exp <= Date.now()) return null;
        return { email, exp };
    } catch {
        return null;
    }
}
