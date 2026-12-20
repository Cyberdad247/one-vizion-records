// The weekly fan chart. Server only. Songs come from the Christmas 26 concert; fans vote once per song per week.
import { createHash } from 'node:crypto';
import { CONCERT_TRACKS } from '@/data/concert';
import { isDbConfigured, query } from '@/lib/db';

export const MAX_VOTES_PER_WEEK = 10;

export interface ChartEntry {
    songId: string;
    n: number;
    title: string;
    cast: string[];
    votes: number;
    rank: number;
    /** Places gained (+) or lost (-) since last week. null means no earlier chart to compare with. */
    move: number | null;
    cover: string;
}

export interface Chart {
    week: string;
    weekLabel: string;
    open: boolean;
    entries: ChartEntry[];
}

/** ISO week like 2026-W52. The chart starts fresh every Monday (UTC). */
export function weekKey(d = new Date()): string {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
    const week = Math.ceil(((t.getTime() - yearStart) / 86_400_000 + 1) / 7);
    return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function previousWeekKey(d = new Date()): string {
    return weekKey(new Date(d.getTime() - 7 * 86_400_000));
}

export function songIdFor(n: number): string {
    return `c26-${String(n).padStart(2, '0')}`;
}

export function isSongId(id: unknown): id is string {
    return typeof id === 'string' && CONCERT_TRACKS.some(t => songIdFor(t.n) === id);
}

export function voterHash(ip: string): string {
    return createHash('sha256').update(`${process.env.ADMIN_SESSION_SECRET ?? ''}|chart|${ip}`).digest('hex').slice(0, 32);
}

async function counts(week: string): Promise<Map<string, number>> {
    const rows = await query<{ song_id: string; c: string }>(
        'select song_id, count(*)::text as c from chart_votes where week = $1::text group by song_id', [week],
    );
    return new Map(rows.map(r => [r.song_id, Number(r.c)]));
}

/** Rank by votes, then by concert order so ties and an empty chart are stable. */
function rankAll(votes: Map<string, number>) {
    return CONCERT_TRACKS
        .map(t => ({ t, id: songIdFor(t.n), v: votes.get(songIdFor(t.n)) ?? 0 }))
        .sort((a, b) => b.v - a.v || a.t.n - b.t.n);
}

export async function getChart(now = new Date()): Promise<Chart> {
    const week = weekKey(now);
    const open = isDbConfigured();
    let thisWeek = new Map<string, number>();
    let lastWeek: Map<string, number> | null = null;
    if (open) {
        try {
            thisWeek = await counts(week);
            const prev = await counts(previousWeekKey(now));
            lastWeek = prev.size ? prev : null;
        } catch {
            // The chart still shows, without votes, if the database has a bad moment.
        }
    }
    const lastRank = new Map<string, number>();
    if (lastWeek) rankAll(lastWeek).forEach((r, i) => lastRank.set(r.id, i + 1));
    const entries = rankAll(thisWeek).map((r, i): ChartEntry => ({
        songId: r.id,
        n: r.t.n,
        title: r.t.title,
        cast: r.t.cast,
        votes: r.v,
        rank: i + 1,
        move: lastWeek ? (lastRank.get(r.id) ?? i + 1) - (i + 1) : null,
        cover: `/concert/art/${String(r.t.n).padStart(2, '0')}.jpg`,
    }));
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)));
    const weekLabel = `Week of ${monday.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`;
    return { week, weekLabel, open, entries };
}

export type VoteResult = 'ok' | 'already' | 'limit';

/** One vote per song per voter per week, and at most MAX_VOTES_PER_WEEK songs per voter. */
export async function castChartVote(songId: string, voter: string, now = new Date()): Promise<VoteResult> {
    const week = weekKey(now);
    const used = await query<{ c: string }>('select count(*)::text as c from chart_votes where voter = $1::text and week = $2::text', [voter, week]);
    const has = await query<{ x: number }>('select 1 as x from chart_votes where voter = $1::text and week = $2::text and song_id = $3::text', [voter, week, songId]);
    if (has.length) return 'already';
    if (Number(used[0]?.c ?? 0) >= MAX_VOTES_PER_WEEK) return 'limit';
    const ins = await query<{ song_id: string }>(
        'insert into chart_votes (song_id, voter, week) values ($1::text, $2::text, $3::text) on conflict do nothing returning song_id',
        [songId, voter, week],
    );
    return ins.length ? 'ok' : 'already';
}

/** Songs this voter has already voted for this week, so the page can show them ticked. */
export async function votedSongs(voter: string, now = new Date()): Promise<string[]> {
    const rows = await query<{ song_id: string }>('select song_id from chart_votes where voter = $1::text and week = $2::text', [voter, weekKey(now)]);
    return rows.map(r => r.song_id);
}
