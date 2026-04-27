import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// weighted_score = score + (combo * 0.1) + (perfect * 0.5) + upvote_ratio
function computeWeightedScore(row: { score: number; combo: number; perfect: number; upvote_ratio: number }) {
    return row.score + (row.combo * 0.1) + (row.perfect * 0.5) + row.upvote_ratio;
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit') ?? 50), 500);

    if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co') {
        return NextResponse.json({ leaderboard: [], total: 0 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
        .from('user_scores')
        .select('user_id, score, combo, perfect, upvote_ratio, track_id, created_at')
        .order('score', { ascending: false })
        .limit(limit);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const leaderboard = (data ?? []).map((row, idx) => ({
        rank: idx + 1,
        user_id: row.user_id,
        score: row.score,
        combo: row.combo,
        perfect: row.perfect,
        upvote_ratio: row.upvote_ratio,
        weighted_score: computeWeightedScore(row),
        track_id: row.track_id,
        created_at: row.created_at,
    })).sort((a, b) => b.weighted_score - a.weighted_score);

    return NextResponse.json({ leaderboard, total: leaderboard.length });
}

export async function POST(req: NextRequest) {
    if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co') {
        return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
    }

    const body = await req.json();
    const { user_id, display_name, score, combo, perfect, upvote_ratio = 0, track_id } = body;

    if (!user_id || score === undefined) {
        return NextResponse.json({ error: 'user_id and score required' }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
        .from('user_scores')
        .upsert({
            user_id,
            display_name: display_name ?? null,
            score,
            combo: combo ?? 0,
            perfect: perfect ?? 0,
            upvote_ratio: upvote_ratio ?? 0,
            track_id: track_id ?? null,
        }, { onConflict: 'user_id,track_id' });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, weighted_score: computeWeightedScore({ score, combo, perfect, upvote_ratio }) });
}
