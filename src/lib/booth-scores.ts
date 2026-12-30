// Server-only: Holiday Booth leaderboard in Supabase (table public.booth_scores).
// The site never touches the table. It calls two database functions through Supabase's REST API
// with the project's publishable key; the functions check every value (supabase/migrations/202612300001_booth_scores.sql).
// Preview deployments read and write their own scores, separate from the live site.

export interface BoothScoreRow {
    place: number;
    player_tag: string;
    display_name: string;
    score: number;
    accuracy: number | null;
    max_combo: number;
    perfect: number;
    grade: string | null;
    song: string;
    song_title: string | null;
    created_at: string;
}

export interface BoothScoreInput {
    song: string;
    song_title: string | null;
    player_id: string;
    display_name: string;
    score: number;
    accuracy: number | null;
    max_combo: number;
    perfect: number;
    level: number | null;
    grade: string | null;
}

export interface BoothScoreSaved { best: number; place: number; new_best: boolean }

export class BoothScoreError extends Error {
    constructor(public kind: 'rate_limited' | 'invalid' | 'failed', message: string) {
        super(message);
    }
}

/** Song keys: yt-3 (YouTube song 3), set-2 (members set list), a catalog track id, or "mixed". */
export const SONG_KEY = /^[a-z0-9-]{1,40}$/;

function config(): { url: string; key: string } | null {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const key = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
    if (!/^https:\/\//.test(url) || !key) return null;
    return { url, key };
}

export function isBoothScoresConfigured(): boolean {
    return config() !== null;
}

const scoreEnv = () => (process.env.VERCEL_ENV === 'production' ? 'production' : 'preview');

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const cfg = config();
    if (!cfg) throw new BoothScoreError('failed', 'Leaderboard is not configured');
    const headers: Record<string, string> = { apikey: cfg.key, 'Content-Type': 'application/json' };
    // Legacy anon keys are JWTs and also go in Authorization; new sb_publishable_ keys only go in apikey.
    if (cfg.key.startsWith('eyJ')) headers.Authorization = `Bearer ${cfg.key}`;
    const res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    if (!res.ok) {
        let code = '';
        let message = text.slice(0, 200);
        try {
            const j = JSON.parse(text) as { code?: string; message?: string };
            code = j.code ?? '';
            message = j.message ?? message;
        } catch { /* not JSON */ }
        if (message.includes('rate_limited')) throw new BoothScoreError('rate_limited', 'Too many scores');
        if (code === '23514' || code === '22023' || code === '22P02') throw new BoothScoreError('invalid', message);
        throw new BoothScoreError('failed', `${fn} HTTP ${res.status}: ${message}`);
    }
    return JSON.parse(text) as T;
}

export async function topBoothScores(song: string | null, limit: number): Promise<BoothScoreRow[]> {
    const rows = await rpc<BoothScoreRow[]>('booth_top_scores', { p_env: scoreEnv(), p_song: song, p_limit: limit });
    return Array.isArray(rows) ? rows : [];
}

export async function submitBoothScore(input: BoothScoreInput): Promise<BoothScoreSaved> {
    const out = await rpc<{ best: number; place: number; new_best: boolean }>('booth_submit_score', {
        p_env: scoreEnv(),
        p_song: input.song,
        p_song_title: input.song_title,
        p_player: input.player_id,
        p_name: input.display_name,
        p_score: input.score,
        p_accuracy: input.accuracy,
        p_max_combo: input.max_combo,
        p_perfect: input.perfect,
        p_level: input.level,
        p_grade: input.grade,
    });
    return { best: out.best, place: out.place, new_best: !!out.new_best };
}
