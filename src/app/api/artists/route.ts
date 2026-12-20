import { NextResponse } from 'next/server';
import { getRoster } from '@/lib/roster';

// Public: artist names and slugs, including artists created from Suno playlists.
export async function GET() {
    const { artists } = await getRoster();
    return NextResponse.json({ artists: artists.map(a => ({ name: a.name, slug: a.slug })) });
}
