import { NextRequest, NextResponse } from 'next/server';
import { isDbConfigured } from '@/lib/db';
import { createRequest, hashIp, parseRequest } from '@/lib/musicians';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';

// 5 requests per IP per hour. The label team reads each one and makes the introduction.
export async function POST(req: NextRequest) {
    if (!isDbConfigured()) return NextResponse.json({ error: 'The job board is not open yet. Check back soon.' }, { status: 503 });
    const ip = getClientIp(req);
    const limit = rateLimit(`collab:${ip}`, 5, 60 * 60_000);
    if (!limit.ok) return NextResponse.json({ error: 'Too many requests from this connection. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    if (typeof body.company === 'string' && body.company.trim()) return NextResponse.json({ ok: true }); // honeypot
    const parsed = parseRequest(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    try {
        const result = await createRequest(parsed.value, hashIp(ip));
        if (result === 'not_found') return NextResponse.json({ error: 'That musician is not on the board any more.' }, { status: 404 });
        if (result === 'too_many') return NextResponse.json({ error: 'This musician has a lot of requests today. Try again tomorrow.' }, { status: 429 });
        return NextResponse.json({ ok: true }, { status: 201 });
    } catch (err) {
        console.error('[api/jobs/request] create failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not send that. Please try again.' }, { status: 500 });
    }
}
