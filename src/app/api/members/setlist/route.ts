import { NextRequest, NextResponse } from 'next/server';
import { getMember, membersMedia } from '@/lib/members';
import { SETLIST, SETLIST_NAME } from '@/data/setlist';

// The phone app's set list. Members only; media URLs point at the gated media route.
export async function GET(req: NextRequest) {
    const noStore = { 'Cache-Control': 'private, no-store' };
    if (!(await getMember(req))) {
        return NextResponse.json({ error: 'Members only', signIn: '/members?next=/app' }, { status: 401, headers: noStore });
    }
    const ready = membersMedia() !== null;
    return NextResponse.json(
        {
            name: SETLIST_NAME,
            ready,
            tracks: ready
                ? SETLIST.map(s => ({
                    title: s.title,
                    artist: s.artist,
                    concert: s.concert,
                    audio: `/api/members/media/${s.slug}.mp3`,
                    video: `/api/members/media/${s.slug}.mp4`,
                    beats: `/api/members/beats/${s.slug}`,
                }))
                : [],
        },
        { headers: noStore },
    );
}
