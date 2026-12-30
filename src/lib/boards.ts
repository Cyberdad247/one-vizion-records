// Leaderboard ranking over stored score records (the Open Notebook store).
import { scoreSong, type ScoreRecord } from '@/lib/notebook';
import { scoreWeek } from '@/lib/week';

export type Period = 'week' | 'all';

/** One song's board: each player's best run, highest first (ties go to the earlier run). */
export function songBoard(scores: ScoreRecord[], song: string, period: Period, week: string): ScoreRecord[] {
    const best = new Map<string, ScoreRecord>();
    for (const s of scores) {
        if (scoreSong(s) !== song) continue;
        if (period === 'week' && scoreWeek(s) !== week) continue;
        const prev = best.get(s.user_id);
        if (!prev || s.score > prev.score || (s.score === prev.score && s.created_at < prev.created_at)) best.set(s.user_id, s);
    }
    return [...best.values()].sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at));
}

/** The place a player holds on one song's board, or null when they are not on it. */
export function placeOf(scores: ScoreRecord[], song: string, userId: string, period: Period, week: string): number | null {
    const i = songBoard(scores, song, period, week).findIndex(s => s.user_id === userId);
    return i >= 0 ? i + 1 : null;
}

/** Songs that have at least one score in a week. */
export function songsInWeek(scores: ScoreRecord[], week: string): string[] {
    const out = new Set<string>();
    for (const s of scores) {
        const key = scoreSong(s);
        if (key && scoreWeek(s) === week) out.add(key);
    }
    return [...out];
}
