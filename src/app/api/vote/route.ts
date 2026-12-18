import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin, getSupabaseRead } from '@/lib/supabase-admin';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { isUuid, readJson } from '@/lib/validation';

// 30 vote writes per IP per minute.
const VOTE_LIMIT = 30;
const VOTE_WINDOW_MS = 60_000;

export async function POST(req: NextRequest) {
    const admin = getSupabaseAdmin();
    if (!admin) {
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

    const { error: voteError } = await admin
        .from('track_votes')
        .upsert({ track_id, user_id, vote }, { onConflict: 'track_id,user_id' });

    if (voteError) {
        // 23503 = foreign key violation (unknown track)
        if (voteError.code === '23503') {
            return NextResponse.json({ error: 'Track not found' }, { status: 404 });
        }
        console.error('[api/vote] vote upsert failed:', voteError.message);
        return NextResponse.json({ error: 'Could not save vote' }, { status: 500 });
    }

    // Grant a token for an upvote
    if (vote === 'up') {
        const { error: tokenError } = await admin
            .from('user_tokens')
            .upsert({ user_id, tokens: 1 }, { onConflict: 'user_id' });
        if (tokenError) console.error('[api/vote] token upsert failed:', tokenError.message);
    }

    return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const track_id = searchParams.get('track_id');

    if (!isUuid(track_id)) {
        return NextResponse.json({ error: 'Valid track_id required' }, { status: 400 });
    }

    const read = getSupabaseRead();
    if (!read) return NextResponse.json({ upvotes: 0, downvotes: 0, ratio: 0 });

    const { data, error } = await read
        .from('track_votes')
        .select('vote')
        .eq('track_id', track_id);

    if (error) {
        console.error('[api/vote] vote read failed:', error.message);
        return NextResponse.json({ error: 'Could not load votes' }, { status: 500 });
    }

    const upvotes = data?.filter(v => v.vote === 'up').length ?? 0;
    const downvotes = data?.filter(v => v.vote === 'down').length ?? 0;
    const total = upvotes + downvotes;
    const ratio = total > 0 ? upvotes / total : 0;

    return NextResponse.json({ upvotes, downvotes, ratio });
}
