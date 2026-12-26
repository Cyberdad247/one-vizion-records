import { NextRequest, NextResponse } from 'next/server';
import { getTracks, isNotebookConfigured, publicTracks } from '@/lib/notebook';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
    if (!isNotebookConfigured()) return NextResponse.json({ tracks: [], total: 0 });

    try {
        const all = await getTracks();
        const tracks = (await requireAdmin(req)).ok ? all : publicTracks(all);
        return NextResponse.json({ tracks, total: tracks.length }, { headers: { 'Cache-Control': 'private, no-store' } });
    } catch (err) {
        console.error('[api/tracks] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load tracks' }, { status: 500 });
    }
}
