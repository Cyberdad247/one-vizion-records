import { NextRequest, NextResponse } from 'next/server';
import { isDbConfigured } from '@/lib/db';
import { createApplication, hashIp, parseApplication } from '@/lib/applications';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';

// 5 applications per IP per hour.
const LIMIT = 5;
const WINDOW_MS = 60 * 60_000;

export async function POST(req: NextRequest) {
    if (!isDbConfigured()) {
        return NextResponse.json({ error: 'Applications are not open yet. Check back soon.' }, { status: 503 });
    }

    const ip = getClientIp(req);
    const limit = rateLimit(`apply:${ip}`, LIMIT, WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Too many applications from this connection. Try again later.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    // Hidden field that real people never fill in. Bots get a normal-looking answer and nothing is stored.
    if (typeof body.company === 'string' && body.company.trim()) return NextResponse.json({ ok: true, ref: 'OVR-0000' });

    const parsed = parseApplication(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    try {
        const result = await createApplication(parsed.value, hashIp(ip));
        if (!result.ok) {
            return NextResponse.json({ error: 'We already have an open application for this artist and email.' }, { status: 409 });
        }
        return NextResponse.json({ ok: true, ref: `OVR-${result.id.slice(0, 8).toUpperCase()}` }, { status: 201 });
    } catch (err) {
        console.error('[api/apply] save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save your application. Please try again.' }, { status: 500 });
    }
}
