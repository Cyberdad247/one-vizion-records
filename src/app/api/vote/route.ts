import { NextRequest, NextResponse } from 'next/server';
import { castVote, getVoteCounts, isNotebookConfigured } from '@/lib/notebook';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { isUuid, readJson } from '@/lib/validation';

// 30 vote writes per IP per minute.
const VOTE_LIMIT = 30;
const VOTE_WINDOW_MS = 60_000;

export async function POST(req: NextRequest) {
    if (!isNotebookConfigured()) {
        return NextResponse.json({ error: 'Voting is not available right now' }, { status: 503 });
    }

    const limit = rateLimit(`vote:${getClientIp(req)}`, VOTE_LIMIT, VOTE_WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Too many votes. Try again soon.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const { track_id, user_id, vote } = body;
    if (!isUuid(track_id) || !isUuid(user_id) || (vote !== 'up' && vote !== 'down')) {
        return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    try {
        const result = await castVote(track_id, user_id, vote);
        if (result === 'not_found') {
            return NextResponse.json({ error: 'Track not found' }, { status: 404 });
        }
    } catch (err) {
        console.error('[api/vote] vote save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save vote' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const track_id = searchParams.get('track_id');

    if (!isUuid(track_id)) {
        return NextResponse.json({ error: 'Valid track_id required' }, { status: 400 });
    }

    if (!isNotebookConfigured()) return NextResponse.json({ upvotes: 0, downvotes: 0, ratio: 0 });

    try {
        const counts = await getVoteCounts(track_id);
        return NextResponse.json(counts);
    } catch (err) {
        console.error('[api/vote] vote read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load votes' }, { status: 500 });
    }
}
