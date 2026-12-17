const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
    return typeof value === 'string' && UUID_RE.test(value);
}

/** Trim a string and cap its length. Returns null if not a string. */
export function cleanString(value: unknown, maxLength: number): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > maxLength) return null;
    return trimmed;
}

/** Integer within [min, max]. Accepts numeric strings from JSON. */
export function intInRange(value: unknown, min: number, max: number): number | null {
    const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof n !== 'number' || !Number.isFinite(n) || !Number.isInteger(n)) return null;
    if (n < min || n > max) return null;
    return n;
}

export function numberInRange(value: unknown, min: number, max: number): number | null {
    const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof n !== 'number' || !Number.isFinite(n)) return null;
    if (n < min || n > max) return null;
    return n;
}

/** Only plain https URLs are accepted. */
export function isHttpsUrl(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    try {
        const u = new URL(value);
        return u.protocol === 'https:' && !!u.hostname;
    } catch {
        return false;
    }
}

/** Read a JSON body safely. Returns null when the body is not valid JSON. */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
    try {
        const body = await req.json();
        if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
        return body as Record<string, unknown>;
    } catch {
        return null;
    }
}
