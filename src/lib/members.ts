// Members area: people you give an access code to can sign in and stream the private set list.
// Server-only. Codes, the cookie signing secret and the private media location live in env vars:
//   MEMBERS_ACCESS_CODES   one or more codes, separated by commas or new lines (each 6+ characters)
//   MEMBERS_SESSION_SECRET random string, 32+ characters, signs the member cookie
//   MEMBERS_MEDIA_URL      https base URL of the private media folder on your hub
//   MEMBERS_MEDIA_TOKEN    bearer token the hub requires for that folder (24+ characters)
// Removing a code from MEMBERS_ACCESS_CODES signs out everyone who used it.

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const MEMBER_COOKIE = 'ovr_member';
export const MEMBER_TTL_S = 30 * 24 * 60 * 60; // 30 days

export interface MemberSession {
    /** Short hash of the code used, so revoking a code ends its sessions. */
    c: string;
    exp: number;
}

function codes(): string[] {
    return (process.env.MEMBERS_ACCESS_CODES ?? '')
        .split(/[\n,]/)
        .map(c => c.trim())
        .filter(c => c.length >= 6);
}

function secret(): string | null {
    const value = (process.env.MEMBERS_SESSION_SECRET ?? '').trim();
    return value.length >= 32 ? value : null;
}

export function isMembersConfigured(): boolean {
    return secret() !== null && codes().length > 0;
}

export function membersMedia(): { base: string; token: string } | null {
    const base = (process.env.MEMBERS_MEDIA_URL ?? '').trim().replace(/\/+$/, '');
    const token = (process.env.MEMBERS_MEDIA_TOKEN ?? '').trim();
    if (!/^https:\/\//i.test(base) || token.length < 24) return null;
    return { base, token };
}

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

async function sha256(value: string): Promise<Uint8Array> {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function codeId(code: string): Promise<string> {
    return base64url((await sha256(`ovr-member:${code}`)).slice(0, 9));
}

async function hmacKey(): Promise<CryptoKey> {
    const value = secret();
    if (!value) throw new Error('MEMBERS_SESSION_SECRET is not set');
    return crypto.subtle.importKey('raw', encoder.encode(value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Constant-time check of a submitted code against every configured code. Returns the matching code's id. */
export async function checkAccessCode(input: string): Promise<string | null> {
    const submitted = input.trim();
    if (!submitted) return null;
    const a = await sha256(submitted);
    let match: string | null = null;
    for (const code of codes()) {
        const b = await sha256(code);
        let diff = 0;
        for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
        if (diff === 0) match = code;
    }
    return match ? codeId(match) : null;
}

export async function createMemberSession(id: string): Promise<string> {
    const exp = Date.now() + MEMBER_TTL_S * 1000;
    const payload = base64url(encoder.encode(JSON.stringify({ c: id, exp } satisfies MemberSession)));
    const sig = await crypto.subtle.sign('HMAC', await hmacKey(), encoder.encode(payload));
    return `m1.${payload}.${base64url(new Uint8Array(sig))}`;
}

export async function verifyMemberSession(token: string | undefined | null): Promise<MemberSession | null> {
    if (!token || !isMembersConfigured()) return null;
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'm1') return null;
    const [, payload, sig] = parts;
    try {
        const valid = await crypto.subtle.verify('HMAC', await hmacKey(), fromBase64url(sig), encoder.encode(payload));
        if (!valid) return null;
        const data = JSON.parse(decoder.decode(fromBase64url(payload))) as Partial<MemberSession>;
        if (typeof data.c !== 'string' || typeof data.exp !== 'number' || data.exp <= Date.now()) return null;
        const active = await Promise.all(codes().map(codeId));
        if (!active.includes(data.c)) return null; // the code was revoked
        return { c: data.c, exp: data.exp };
    } catch {
        return null;
    }
}

/** Read and verify the member cookie from a request. */
export async function getMember(req: { cookies: { get(name: string): { value: string } | undefined } }): Promise<MemberSession | null> {
    return verifyMemberSession(req.cookies.get(MEMBER_COOKIE)?.value);
}

export function memberCookieOptions(maxAge = MEMBER_TTL_S) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/',
        maxAge,
    };
}
