import { NextRequest, NextResponse } from 'next/server';
import { getScores, isNotebookConfigured, submitScore, TrackNotFoundError } from '@/lib/notebook';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { intInRange, isUuid, numberInRange, readJson } from '@/lib/validation';

// weighted_score = score + (combo * 0.1) + (perfect * 0.5) + upvote_ratio
function computeWeightedScore(row: { score: number; combo: number; perfect: number; upvote_ratio: number }) {
    return row.score + (row.combo * 0.1) + (row.perfect * 0.5) + row.upvote_ratio;
}

const MAX_SCORE = 10_000_000;

// 20 score writes per IP per minute.
const SCORE_LIMIT = 20;
const SCORE_WINDOW_MS = 60_000;

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const requested = Number(searchParams.get('limit') ?? 50);
    const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 100) : 50;

    if (!isNotebookConfigured()) return NextResponse.json({ leaderboard: [], total: 0 });

    try {
        const scores = await getScores();
        const leaderboard = scores
            .map(row => ({
                rank: 0,
                user_id: row.user_id,
                display_name: row.display_name,
                score: row.score,
                combo: row.combo,
                perfect: row.perfect,
                upvote_ratio: row.upvote_ratio,
                weighted_score: computeWeightedScore(row),
                track_id: row.track_id,
                created_at: row.created_at,
            }))
            .sort((a, b) => b.weighted_score - a.weighted_score)
            .slice(0, limit)
            .map((row, idx) => ({ ...row, rank: idx + 1 }));

        return NextResponse.json({ leaderboard, total: leaderboard.length });
    } catch (err) {
        console.error('[api/leaderboard] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load leaderboard' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    if (!isNotebookConfigured()) {
        return NextResponse.json({ error: 'Score submission is not available right now' }, { status: 503 });
    }

    const limit = rateLimit(`score:${getClientIp(req)}`, SCORE_LIMIT, SCORE_WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Too many score submissions. Try again soon.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const { user_id, display_name, score, combo, perfect, upvote_ratio, track_id } = body;

    const cleanUserId = isUuid(user_id) ? user_id : null;
    const cleanScore = intInRange(score, 0, MAX_SCORE);
    const cleanCombo = combo === undefined ? 0 : intInRange(combo, 0, MAX_SCORE);
    const cleanPerfect = perfect === undefined ? 0 : intInRange(perfect, 0, MAX_SCORE);
    const cleanRatio = upvote_ratio === undefined ? 0 : numberInRange(upvote_ratio, 0, 1);
    const cleanTrackId = track_id === undefined || track_id === null ? null : (isUuid(track_id) ? track_id : 'invalid');

    if (!cleanUserId || cleanScore === null || cleanCombo === null || cleanPerfect === null
        || cleanRatio === null || cleanTrackId === 'invalid') {
        return NextResponse.json({ error: 'Invalid score payload' }, { status: 400 });
    }

    let name = 'Guest';
    if (display_name !== undefined && display_name !== null) {
        if (typeof display_name !== 'string') {
            return NextResponse.json({ error: 'Invalid display name' }, { status: 400 });
        }
        const trimmed = display_name.trim().slice(0, 24);
        if (trimmed) name = trimmed;
    }

    try {
        await submitScore({
            user_id: cleanUserId,
            display_name: name,
            score: cleanScore,
            combo: cleanCombo,
            perfect: cleanPerfect,
            upvote_ratio: cleanRatio,
            track_id: cleanTrackId,
        });
    } catch (err) {
        if (err instanceof TrackNotFoundError) {
            return NextResponse.json({ error: 'Track not found' }, { status: 404 });
        }
        console.error('[api/leaderboard] score save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save score' }, { status: 500 });
    }

    return NextResponse.json({
        ok: true,
        weighted_score: computeWeightedScore({
            score: cleanScore, combo: cleanCombo, perfect: cleanPerfect, upvote_ratio: cleanRatio,
        }),
    });
}
