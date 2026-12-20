import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { bifrost, isBifrostConfigured } from '@/lib/bifrost';
import { addTrack, isNotebookConfigured } from '@/lib/notebook';
import { cleanString, intInRange, isHttpsUrl, readJson } from '@/lib/validation';

// Admin only: publish a finished Studio song through Bifrost and add it to the catalog.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const { id } = await params;
    if (!/^[0-9a-f]{32}$/.test(id)) return NextResponse.json({ error: 'Invalid song id' }, { status: 400 });
    if (!isBifrostConfigured()) return NextResponse.json({ error: 'The Studio is not connected yet' }, { status: 503 });
    if (!isNotebookConfigured()) return NextResponse.json({ error: 'Storage is not configured' }, { status: 503 });

    const body = await readJson(req);
    const title = cleanString(body?.title, 120);
    const artist = cleanString(body?.artist, 80);
    const bpm = intInRange(body?.bpm ?? 120, 40, 240);
    if (!title || !artist || bpm === null) return NextResponse.json({ error: 'Title, artist and a BPM between 40 and 240 are required' }, { status: 400 });

    let published: { audio_url?: unknown; cover_url?: unknown } | null = null;
    try {
        const res = await bifrost('POST', `/v1/songs/${id}/publish`, { actor: { id: check.session.email } });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) return NextResponse.json({ error: json.error ?? `Bifrost answered ${res.status}` }, { status: res.status });
        published = json.published ?? null;
    } catch {
        return NextResponse.json({ error: 'The Studio gateway did not respond' }, { status: 502 });
    }
    if (!published || !isHttpsUrl(published.audio_url)) {
        return NextResponse.json({ error: 'Bifrost did not return an https audio address. Check BIFROST_PUBLIC_BASE_URL.' }, { status: 502 });
    }

    try {
        const track = await addTrack({
            title, artist, bpm,
            audio_url: published.audio_url,
            cover_url: isHttpsUrl(published.cover_url) ? published.cover_url : null,
            video_url: null,
        });
        return NextResponse.json({ ok: true, track });
    } catch (err) {
        console.error('[api/admin/studio/publish] save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Published, but the catalog could not be updated' }, { status: 500 });
    }
}
