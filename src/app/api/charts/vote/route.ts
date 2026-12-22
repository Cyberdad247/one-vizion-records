import { NextRequest, NextResponse } from 'next/server';
import { castChartVote, isSongId, MAX_VOTES_PER_WEEK, voterHash } from '@/lib/charts';
import { isDbConfigured } from '@/lib/db';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';

// 30 vote clicks per IP per 10 minutes.
export async function POST(req: NextRequest) {
    if (!isDbConfigured()) return NextResponse.json({ error: 'Voting opens soon.' }, { status: 503 });
    const ip = getClientIp(req);
    const limit = rateLimit(`chartvote:${ip}`, 30, 10 * 60_000);
    if (!limit.ok) return NextResponse.json({ error: 'Slow down a little. Try again in a minute.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
    const body = await readJson(req);
    if (!body || !isSongId(body.songId)) return NextResponse.json({ error: 'That song is not on the chart.' }, { status: 400 });
    try {
        const result = await castChartVote(body.songId, voterHash(ip));
        if (result === 'limit') return NextResponse.json({ error: `You used all ${MAX_VOTES_PER_WEEK} votes this week. Come back Monday!` }, { status: 409 });
        return NextResponse.json({ ok: true, already: result === 'already' });
    } catch (err) {
        console.error('[api/charts/vote] failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save your vote. Try again.' }, { status: 500 });
    }
}
