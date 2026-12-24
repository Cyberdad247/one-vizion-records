import { NextRequest, NextResponse } from 'next/server';
import { isDbConfigured } from '@/lib/db';
import { createMusician, hashIp, listPublicMusicians, parseMusician } from '@/lib/musicians';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Public list: approved musicians, never with an email. */
export async function GET() {
    if (!isDbConfigured()) return NextResponse.json({ open: false, musicians: [] });
    try {
        return NextResponse.json({ open: true, musicians: await listPublicMusicians() });
    } catch (err) {
        console.error('[api/jobs/musicians] list failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ open: false, musicians: [] }, { status: 503 });
    }
}

// 5 sign-ups per IP per hour.
export async function POST(req: NextRequest) {
    if (!isDbConfigured()) return NextResponse.json({ error: 'The job board is not open yet. Check back soon.' }, { status: 503 });
    const ip = getClientIp(req);
    const limit = rateLimit(`musician:${ip}`, 5, 60 * 60_000);
    if (!limit.ok) return NextResponse.json({ error: 'Too many tries from this connection. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    if (typeof body.company === 'string' && body.company.trim()) return NextResponse.json({ ok: true }); // honeypot
    const parsed = parseMusician(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    try {
        const result = await createMusician(parsed.value, hashIp(ip));
        if (!result.ok) return NextResponse.json({ error: 'That email is already on the list.' }, { status: 409 });
        return NextResponse.json({ ok: true }, { status: 201 });
    } catch (err) {
        console.error('[api/jobs/musicians] create failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save that. Please try again.' }, { status: 500 });
    }
}
