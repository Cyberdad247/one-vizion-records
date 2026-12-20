import { NextRequest, NextResponse } from 'next/server';
import { getChart, MAX_VOTES_PER_WEEK, voterHash, votedSongs } from '@/lib/charts';
import { isDbConfigured } from '@/lib/db';
import { getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const chart = await getChart();
    let mine: string[] = [];
    if (isDbConfigured()) {
        try { mine = await votedSongs(voterHash(getClientIp(req))); } catch { mine = []; }
    }
    return NextResponse.json({ ...chart, mine, maxVotes: MAX_VOTES_PER_WEEK });
}
