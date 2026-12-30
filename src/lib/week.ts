// Leaderboard weeks. A week starts Monday at 12 AM New York time and is named by that Monday's date (2026-12-28).

export const WEEK_TZ = 'America/New_York';
export const WEEK_KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: WEEK_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short',
});
const WEEKDAY: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function parts(d: Date): Record<string, string> {
    const out: Record<string, string> = {};
    for (const p of fmt.formatToParts(d)) out[p.type] = p.value;
    return out;
}

/** The week a moment falls in. */
export function weekKey(d: Date = new Date()): string {
    const p = parts(d);
    const monday = Date.UTC(+p.year, +p.month - 1, +p.day) - (WEEKDAY[p.weekday] ?? 0) * DAY;
    return new Date(monday).toISOString().slice(0, 10);
}

/** The week n weeks before (negative) or after (positive) the given one. */
export function shiftWeek(key: string, n: number): string {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d) + n * 7 * DAY).toISOString().slice(0, 10);
}

/** The moment a week starts: its Monday at 12 AM New York time. */
export function weekStart(key: string): Date {
    const [y, m, d] = key.split('-').map(Number);
    for (const offset of [5, 4]) {
        const t = new Date(Date.UTC(y, m - 1, d, offset));
        const p = parts(t);
        if (p.hour === '00' && +p.day === d) return t;
    }
    return new Date(Date.UTC(y, m - 1, d, 5));
}

/** The week a stored score belongs to; older scores have no week and use their date. */
export function scoreWeek(s: { week?: string | null; created_at: string }): string {
    if (typeof s.week === 'string' && WEEK_KEY.test(s.week)) return s.week;
    const t = new Date(s.created_at);
    return Number.isNaN(t.getTime()) ? '' : weekKey(t);
}
