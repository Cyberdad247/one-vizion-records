import { NextResponse } from 'next/server';
import { getReleases } from '@/lib/releases';

export async function GET() {
    const albums = getReleases();
    return NextResponse.json({ albums, total: albums.length });
}
