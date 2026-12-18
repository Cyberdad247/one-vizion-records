import { NextResponse } from 'next/server';
import { getTracks, isNotebookConfigured } from '@/lib/notebook';

export async function GET() {
    if (!isNotebookConfigured()) return NextResponse.json({ tracks: [], total: 0 });

    try {
        const tracks = await getTracks();
        return NextResponse.json({ tracks, total: tracks.length });
    } catch (err) {
        console.error('[api/tracks] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load tracks' }, { status: 500 });
    }
}
