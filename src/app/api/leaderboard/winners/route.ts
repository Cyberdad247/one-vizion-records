import { NextRequest, NextResponse } from 'next/server';
import { songBoard, songsInWeek } from '@/lib/boards';
import { getScores, isNotebookConfigured } from '@/lib/notebook';
import { isBoothScoresConfigured, SONG_KEY, topBoothScores } from '@/lib/booth-scores';
import { shiftWeek, weekKey, weekStart } from '@/lib/week';

// Past weekly winners, for shout-outs. Only finished weeks (boards reset Monday 12 AM New York time).
// ?song=yt-3 gives that song's top 3 for each week; without it, the #1 on every song played that week.
// ?weeks=4 says how many finished weeks to go back (1 to 12).

interface Winner {
    rank: number;
    display_name: string;
    score: number;
    grade: string | null;
    song: string | null;
    song_title: string | null;
}

const CACHE = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' };

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const song = searchParams.get('song');
    if (song !== null && !SONG_KEY.test(song)) return NextResponse.json({ error: 'Invalid song' }, { status: 400 });
    const asked = Number(searchParams.get('weeks') ?? 4);
    const count = Number.isFinite(asked) ? Math.min(Math.max(Math.trunc(asked), 1), 12) : 4;

    const current = weekKey();
    const weeks = Array.from({ length: count }, (_, i) => shiftWeek(current, -(i + 1)));
    const shape = (week: string, winners: Winner[]) => ({
        week,
        starts_at: weekStart(week).toISOString(),
        ends_at: weekStart(shiftWeek(week, 1)).toISOString(),
        winners,
    });

    try {
        if (isBoothScoresConfigured()) {
            const out = [];
            for (const week of weeks) {
                const rows = await topBoothScores(song, 3, weekStart(week), weekStart(shiftWeek(week, 1)));
                out.push(shape(week, rows.map(r => ({
                    rank: r.place, display_name: r.display_name, score: r.score, grade: r.grade,
                    song: r.song, song_title: r.song_title,
                }))));
            }
            return NextResponse.json({ song, current_week: current, weeks: out }, { headers: CACHE });
        }

        if (!isNotebookConfigured()) return NextResponse.json({ song, current_week: current, weeks: weeks.map(w => shape(w, [])) });

        const scores = await getScores();
        const out = weeks.map(week => {
            if (song !== null) {
                return shape(week, songBoard(scores, song, 'week', week).slice(0, 3).map((s, i) => ({
                    rank: i + 1, display_name: s.display_name, score: s.score, grade: s.grade ?? null,
                    song, song_title: s.song_title ?? null,
                })));
            }
            const champs = songsInWeek(scores, week)
                .map(key => songBoard(scores, key, 'week', week)[0])
                .filter(Boolean)
                .sort((a, b) => b.score - a.score)
                .map(s => ({
                    rank: 1, display_name: s.display_name, score: s.score, grade: s.grade ?? null,
                    song: s.song ?? s.track_id, song_title: s.song_title ?? null,
                }));
            return shape(week, champs);
        });
        return NextResponse.json({ song, current_week: current, weeks: out }, { headers: CACHE });
    } catch (err) {
        console.error('[api/leaderboard/winners] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load past winners' }, { status: 500 });
    }
}
