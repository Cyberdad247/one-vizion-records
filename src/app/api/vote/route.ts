import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function POST(req: NextRequest) {
    if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co') {
        return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
    }

    const { track_id, user_id, vote } = await req.json();

    if (!track_id || !user_id || !['up', 'down'].includes(vote)) {
        return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error: voteError } = await supabase
        .from('track_votes')
        .upsert({ track_id, user_id, vote }, { onConflict: 'track_id,user_id' });

    if (voteError) {
        return NextResponse.json({ error: voteError.message }, { status: 500 });
    }

    // Grant token for voting
    if (vote === 'up') {
        await supabase
            .from('user_tokens')
            .upsert({ user_id, tokens: 1 }, { onConflict: 'user_id' });
    }

    return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const track_id = searchParams.get('track_id');

    if (!track_id) {
        return NextResponse.json({ error: 'track_id required' }, { status: 400 });
    }

    if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co') {
        return NextResponse.json({ upvotes: 0, downvotes: 0, ratio: 0 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data } = await supabase
        .from('track_votes')
        .select('vote')
        .eq('track_id', track_id);

    const upvotes = data?.filter(v => v.vote === 'up').length ?? 0;
    const downvotes = data?.filter(v => v.vote === 'down').length ?? 0;
    const total = upvotes + downvotes;
    const ratio = total > 0 ? upvotes / total : 0;

    return NextResponse.json({ upvotes, downvotes, ratio });
}
