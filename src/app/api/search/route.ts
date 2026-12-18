import { NextRequest, NextResponse } from 'next/server';
import { ARTISTS } from '@/lib/artists';
import { getTracks, isNotebookConfigured } from '@/lib/notebook';
import { getReleases } from '@/lib/releases';

export const dynamic = 'force-dynamic';

const MAX_PER_GROUP = 6;

function matches(q: string, ...fields: Array<string | null | undefined>): boolean {
    return fields.some(field => typeof field === 'string' && field.toLowerCase().includes(q));
}

export async function GET(req: NextRequest) {
    const q = (req.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase().slice(0, 80);
    if (!q) {
        return NextResponse.json({ query: '', tracks: [], artists: [], albums: [], total: 0, tracksOffline: false });
    }

    let tracks: Awaited<ReturnType<typeof getTracks>> = [];
    let tracksOffline = false;
    if (isNotebookConfigured()) {
        try {
            tracks = await getTracks();
        } catch (err) {
            tracksOffline = true;
            console.error('[api/search] track read failed:', err instanceof Error ? err.message : err);
        }
    } else {
        tracksOffline = true;
    }

    const trackHits = tracks
        .filter(track => matches(q, track.title, track.artist))
        .slice(0, MAX_PER_GROUP)
        .map(track => ({
            id: track.id,
            title: track.title,
            artist: track.artist,
            bpm: track.bpm,
            cover_url: track.cover_url,
        }));

    const artistHits = ARTISTS
        .filter(artist => matches(q, artist.name, artist.tagline, artist.genre, artist.bio))
        .slice(0, MAX_PER_GROUP)
        .map(artist => ({
            slug: artist.slug,
            name: artist.name,
            tagline: artist.tagline,
            genre: artist.genre,
            accent: artist.accent,
        }));

    const albumHits = getReleases()
        .filter(release => matches(q, release.album, release.artist, release.genre, release.subgenre))
        .slice(0, MAX_PER_GROUP);

    return NextResponse.json({
        query: q,
        tracks: trackHits,
        artists: artistHits,
        albums: albumHits,
        total: trackHits.length + artistHits.length + albumHits.length,
        tracksOffline,
    });
}
