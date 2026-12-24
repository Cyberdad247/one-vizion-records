// The concert's song timings with the video ID of each part that is online. Read by the rhythm booth.
import { NextResponse } from 'next/server';
import { SONG_SLICES } from '@/data/concert-videos';
import { getConcertParts } from '@/lib/concert-parts';

export const revalidate = 300;

export async function GET() {
    return NextResponse.json({ parts: await getConcertParts(), songs: SONG_SLICES });
}
