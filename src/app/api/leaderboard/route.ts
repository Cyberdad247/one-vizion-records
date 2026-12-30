import { NextRequest, NextResponse } from 'next/server';
import { getScores, isNotebookConfigured, scoreSong, submitScore, TrackNotFoundError } from '@/lib/notebook';
import { placeOf, songBoard, type Period } from '@/lib/boards';
import { scoreWeek, shiftWeek, weekKey, weekStart } from '@/lib/week';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { intInRange, isUuid, numberInRange, readJson } from '@/lib/validation';
import {
    BoothScoreError, isBoothScoresConfigured, SONG_KEY, submitBoothScore, topBoothScores,
} from '@/lib/booth-scores';

// weighted_score = score + (combo * 0.1) + (perfect * 0.5) + upvote_ratio
function computeWeightedScore(row: { score: number; combo: number; perfect: number; upvote_ratio: number }) {
    return row.score + (row.combo * 0.1) + (row.perfect * 0.5) + row.upvote_ratio;
}

const MAX_SCORE = 10_000_000;

// 20 score writes per IP per minute.
const SCORE_LIMIT = 20;
const SCORE_WINDOW_MS = 60_000;

const NO_STORE = { 'Cache-Control': 'no-store' };

// Scores are stored in Supabase when SUPABASE_URL and SUPABASE_ANON_KEY are set, otherwise in Open Notebook.
// ?song=yt-3 reads one song's board (best run per player); without it, the overall board.
// ?period=week reads this week's board (it resets Monday 12 AM New York time); without it, all time.
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const requested = Number(searchParams.get('limit') ?? 50);
    const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 100) : 50;
    const song = searchParams.get('song');
    if (song !== null && !SONG_KEY.test(song)) {
        return NextResponse.json({ error: 'Invalid song' }, { status: 400 });
    }
    const periodParam = searchParams.get('period');
    if (periodParam !== null && periodParam !== 'week' && periodParam !== 'all') {
        return NextResponse.json({ error: 'Invalid period' }, { status: 400 });
    }
    const period: Period = periodParam === 'week' ? 'week' : 'all';
    const week = weekKey();
    const meta = { song, period, week, resets_at: weekStart(shiftWeek(week, 1)).toISOString() };

    if (isBoothScoresConfigured()) {
        try {
            const rows = await topBoothScores(song, limit, period === 'week' ? weekStart(week) : null);
            const leaderboard = rows.map(row => ({
                rank: row.place,
                user_id: row.player_tag,
                display_name: row.display_name,
                score: row.score,
                accuracy: row.accuracy === null ? null : Number(row.accuracy),
                combo: row.max_combo,
                perfect: row.perfect,
                grade: row.grade,
                upvote_ratio: 0,
                weighted_score: computeWeightedScore({ score: row.score, combo: row.max_combo, perfect: row.perfect, upvote_ratio: 0 }),
                song: row.song,
                song_title: row.song_title,
                track_id: isUuid(row.song) ? row.song : null,
                created_at: row.created_at,
            }));
            return NextResponse.json({ leaderboard, total: leaderboard.length, ...meta }, { headers: NO_STORE });
        } catch (err) {
            console.error('[api/leaderboard] booth read failed:', err instanceof Error ? err.message : err);
            return NextResponse.json({ error: 'Could not load leaderboard' }, { status: 500 });
        }
    }

    if (!isNotebookConfigured()) return NextResponse.json({ leaderboard: [], total: 0, ...meta });

    try {
        const scores = await getScores();
        const picked = song === null
            ? scores.filter(row => period === 'all' || scoreWeek(row) === week)
            : songBoard(scores, song, period, week);
        const rows = picked
            .map(row => ({
                rank: 0,
                user_id: row.user_id,
                display_name: row.display_name,
                score: row.score,
                accuracy: row.accuracy ?? null,
                combo: row.combo,
                perfect: row.perfect,
                grade: row.grade ?? null,
                upvote_ratio: row.upvote_ratio,
                weighted_score: computeWeightedScore(row),
                song: scoreSong(row),
                song_title: row.song_title ?? null,
                track_id: row.track_id,
                created_at: row.created_at,
            }));
        // A song's board is already ranked by score; the overall board keeps the weighted order.
        if (song === null) rows.sort((a, b) => b.weighted_score - a.weighted_score);
        const leaderboard = rows.slice(0, limit).map((row, idx) => ({ ...row, rank: idx + 1 }));

        return NextResponse.json({ leaderboard, total: leaderboard.length, ...meta }, { headers: NO_STORE });
    } catch (err) {
        console.error('[api/leaderboard] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load leaderboard' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const booth = isBoothScoresConfigured();
    if (!booth && !isNotebookConfigured()) {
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

    // Booth details. Older callers send only a catalog track id.
    const song = body.song === undefined || body.song === null ? null : (typeof body.song === 'string' && SONG_KEY.test(body.song) ? body.song : 'invalid');
    const songTitle = typeof body.song_title === 'string' ? body.song_title.trim().slice(0, 80) || null : null;
    const accuracy = body.accuracy === undefined || body.accuracy === null ? null : numberInRange(body.accuracy, 0, 100);
    const level = body.level === undefined || body.level === null ? null : intInRange(body.level, 0, 3);
    const grade = typeof body.grade === 'string' && /^[SABC]$/.test(body.grade) ? body.grade : null;

    if (!cleanUserId || cleanScore === null || cleanCombo === null || cleanPerfect === null
        || cleanRatio === null || cleanTrackId === 'invalid' || song === 'invalid'
        || (body.accuracy !== undefined && body.accuracy !== null && accuracy === null)
        || (body.level !== undefined && body.level !== null && level === null)) {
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

    const roundedAccuracy = accuracy === null ? null : Math.round(accuracy * 100) / 100;

    if (booth) {
        try {
            const saved = await submitBoothScore({
                song: song ?? cleanTrackId ?? 'mixed',
                song_title: songTitle,
                player_id: cleanUserId,
                display_name: name,
                score: cleanScore,
                accuracy: roundedAccuracy,
                max_combo: cleanCombo,
                perfect: cleanPerfect,
                level,
                grade,
            }, weekStart(weekKey()));
            return NextResponse.json({
                ok: true,
                place: saved.place,
                all_time_place: saved.all_time_place,
                week: weekKey(),
                best: saved.best,
                new_best: saved.new_best,
                weighted_score: computeWeightedScore({
                    score: cleanScore, combo: cleanCombo, perfect: cleanPerfect, upvote_ratio: 0,
                }),
            });
        } catch (err) {
            if (err instanceof BoothScoreError && err.kind === 'rate_limited') {
                return NextResponse.json({ error: 'Too many score submissions. Try again soon.' }, { status: 429, headers: { 'Retry-After': '60' } });
            }
            if (err instanceof BoothScoreError && err.kind === 'invalid') {
                return NextResponse.json({ error: 'Invalid score payload' }, { status: 400 });
            }
            console.error('[api/leaderboard] booth save failed:', err instanceof Error ? err.message : err);
            return NextResponse.json({ error: 'Could not save score' }, { status: 500 });
        }
    }

    try {
        const stored = await submitScore({
            user_id: cleanUserId,
            display_name: name,
            score: cleanScore,
            combo: cleanCombo,
            perfect: cleanPerfect,
            upvote_ratio: cleanRatio,
            track_id: cleanTrackId,
            song,
            song_title: songTitle,
            accuracy: roundedAccuracy,
            grade,
        });
        // place is this week's place on the song's board; all_time_place counts every week.
        const board = scoreSong(stored);
        const week = stored.week ?? weekKey();
        const all = await getScores();
        const place = board ? placeOf(all, board, stored.user_id, 'week', week) : null;
        const allTimePlace = board ? placeOf(all, board, stored.user_id, 'all', week) : null;
        return NextResponse.json({
            ok: true,
            place,
            all_time_place: allTimePlace,
            week,
            best: stored.score,
            new_best: stored.score === cleanScore,
            weighted_score: computeWeightedScore({
                score: cleanScore, combo: cleanCombo, perfect: cleanPerfect, upvote_ratio: cleanRatio,
            }),
        });
    } catch (err) {
        if (err instanceof TrackNotFoundError) {
            return NextResponse.json({ error: 'Track not found' }, { status: 404 });
        }
        console.error('[api/leaderboard] score save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save score' }, { status: 500 });
    }
}
