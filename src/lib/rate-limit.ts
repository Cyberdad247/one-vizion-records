/**
 * Small in-memory fixed-window rate limiter for API routes.
 * Each server instance keeps its own counters. This is enough to stop
 * casual spam on a single instance. For strict global limits, use a
 * shared store (for example Upstash Redis) later.
 */

const buckets = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 10_000;

export type RateLimitResult =
    | { ok: true }
    | { ok: false; retryAfter: number };

/** Best-effort client IP. Vercel sets x-forwarded-for. */
export function getClientIp(req: Request): string {
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) {
        const first = forwarded.split(',')[0]?.trim();
        if (first) return first;
    }
    const real = req.headers.get('x-real-ip');
    if (real) return real.trim();
    return 'unknown';
}

/** Allow `limit` requests per `windowMs` for one key. */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
        if (buckets.size >= MAX_KEYS) {
            for (const [k, v] of buckets) {
                if (v.resetAt <= now) buckets.delete(k);
            }
            if (buckets.size >= MAX_KEYS) buckets.clear();
        }
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true };
    }

    if (existing.count >= limit) {
        return { ok: false, retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
    }

    existing.count += 1;
    return { ok: true };
}
