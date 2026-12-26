import { NextRequest, NextResponse } from 'next/server';
import { getTracks, isNotebookConfigured, publicTracks } from '@/lib/notebook';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { isHttpsUrl, isUuid } from '@/lib/validation';

// Same-origin copy of a catalog track's audio for the rhythm booth.
// The booth needs the raw bytes for beat analysis, and some audio hosts send no CORS headers.
// Only tracks already in the catalog can be fetched, so this is not an open proxy.

const MAX_BYTES = 150 * 1024 * 1024;
const LIMIT = 30;
const WINDOW_MS = 60_000;

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!isUuid(id)) return NextResponse.json({ error: 'Invalid track id' }, { status: 400 });
    if (!isNotebookConfigured()) return NextResponse.json({ error: 'Not available' }, { status: 503 });

    const limit = rateLimit(`media:${getClientIp(req)}`, LIMIT, WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
    }

    let audioUrl: string | null = null;
    try {
        const track = publicTracks(await getTracks()).find(t => t.id === id);
        audioUrl = track && isHttpsUrl(track.audio_url) ? track.audio_url : null;
    } catch (err) {
        console.error('[api/booth/media] track lookup failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load track' }, { status: 500 });
    }
    if (!audioUrl) return NextResponse.json({ error: 'Track not found' }, { status: 404 });

    let upstream: Response;
    try {
        upstream = await fetch(audioUrl, { redirect: 'follow', signal: AbortSignal.timeout(20_000) });
    } catch {
        return NextResponse.json({ error: 'Audio host did not respond' }, { status: 502 });
    }
    if (!upstream.ok || !upstream.body) {
        return NextResponse.json({ error: 'Audio host returned an error' }, { status: 502 });
    }

    const type = upstream.headers.get('content-type') ?? 'application/octet-stream';
    if (!/^(audio|video)\/|^application\/octet-stream/i.test(type)) {
        return NextResponse.json({ error: 'Not an audio file' }, { status: 415 });
    }
    const size = Number(upstream.headers.get('content-length') ?? 0);
    if (size > MAX_BYTES) return NextResponse.json({ error: 'File too large' }, { status: 413 });

    const headers: Record<string, string> = { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' };
    if (size) headers['Content-Length'] = String(size);
    return new Response(upstream.body, { headers });
}
