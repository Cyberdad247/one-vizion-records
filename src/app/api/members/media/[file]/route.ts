import { NextRequest, NextResponse } from 'next/server';
import { getMember, membersMedia } from '@/lib/members';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { SETLIST_FILES } from '@/data/setlist';

// Streams a set list file from private storage to a signed-in member.
// Only file names in the set list pass, the storage token never leaves the server,
// and Range requests are forwarded so phones can seek and start playing quickly.

const LIMIT = 600; // range requests per IP per minute; video seeking makes many small ones
const WINDOW_MS = 60_000;
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', mp4: 'video/mp4' };

export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
    if (!(await getMember(req))) return NextResponse.json({ error: 'Members only' }, { status: 401 });

    const { file } = await params;
    if (!SETLIST_FILES.has(file)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const media = membersMedia();
    if (!media) return NextResponse.json({ error: 'Media storage is not set up yet' }, { status: 503 });

    const limit = rateLimit(`member-media:${getClientIp(req)}`, LIMIT, WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
    }

    const headers: Record<string, string> = { Authorization: `Bearer ${media.token}` };
    const range = req.headers.get('range');
    if (range && /^bytes=\d*-\d*$/.test(range)) headers.Range = range;

    let upstream: Response;
    try {
        upstream = await fetch(`${media.base}/${encodeURIComponent(file)}`, { headers, redirect: 'error', signal: AbortSignal.timeout(20_000) });
    } catch {
        return NextResponse.json({ error: 'Media storage did not respond' }, { status: 502 });
    }
    if (upstream.status === 416) {
        return new Response(null, { status: 416, headers: { 'Content-Range': upstream.headers.get('content-range') ?? '' } });
    }
    if (!(upstream.status === 200 || upstream.status === 206) || !upstream.body) {
        console.error('[api/members/media] storage returned', upstream.status, 'for', file);
        return NextResponse.json({ error: 'File is not available' }, { status: 502 });
    }

    const out: Record<string, string> = {
        'Content-Type': TYPES[file.split('.').pop() ?? ''] ?? 'application/octet-stream',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
    };
    for (const h of ['content-length', 'content-range', 'etag', 'last-modified']) {
        const v = upstream.headers.get(h);
        if (v) out[h] = v;
    }
    return new Response(upstream.body, { status: upstream.status, headers: out });
}
