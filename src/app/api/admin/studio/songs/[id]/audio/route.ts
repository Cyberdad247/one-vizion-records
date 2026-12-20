import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { bifrost, isBifrostConfigured } from '@/lib/bifrost';

// Admin only: stream a Studio song's MP3 for preview (streamed, so large files are fine on Vercel).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const { id } = await params;
    if (!/^[0-9a-f]{32}$/.test(id)) return NextResponse.json({ error: 'Invalid song id' }, { status: 400 });
    if (!isBifrostConfigured()) return NextResponse.json({ error: 'The Studio is not connected yet' }, { status: 503 });
    try {
        const res = await bifrost('GET', `/v1/songs/${id}/audio`);
        if (!res.ok || !res.body) {
            const json = await res.json().catch(() => ({}));
            return NextResponse.json({ error: json.error ?? 'No audio yet' }, { status: res.status });
        }
        return new Response(res.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
    } catch {
        return NextResponse.json({ error: 'The Studio gateway did not respond' }, { status: 502 });
    }
}
