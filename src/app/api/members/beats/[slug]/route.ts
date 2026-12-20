import { NextRequest, NextResponse } from 'next/server';
import { getMember } from '@/lib/members';
import { SETLIST } from '@/data/setlist';

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    if (!(await getMember(req))) return NextResponse.json({ error: 'Members only' }, { status: 401 });
    const { slug } = await params;
    const entry = SETLIST.find(s => s.slug === slug);
    if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(entry.beats, { headers: { 'Cache-Control': 'private, max-age=86400' } });
}
