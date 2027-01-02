import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { featuredSong, watchUrl } from '@/data/concert-videos';
import { LABEL_LINKS } from '@/lib/label-links';

const nicki = featuredSong('no-nicki');
const nickiVideo = nicki ? watchUrl(nicki.id) : LABEL_LINKS.youtube;

const SHORTLINKS: Record<string, string> = {
    'yt-sub': `${LABEL_LINKS.youtube}?sub_confirmation=1&utm_source=1vizionrcrds_pwa&utm_medium=cta&utm_campaign=channel_sub`,
    'yt-watch': `${LABEL_LINKS.youtube}/videos?utm_source=1vizionrcrds_pwa&utm_medium=watch_page&utm_campaign=channel_growth`,
    'yt-footer': `${LABEL_LINKS.youtube}?utm_source=1vizionrcrds_pwa&utm_medium=footer&utm_campaign=channel_growth`,
    'yt-shorts': `${LABEL_LINKS.youtube}/shorts?utm_source=1vizionrcrds_pwa&utm_medium=shorts_funnel&utm_campaign=channel_growth`,
    'yt-christmas26': `${LABEL_LINKS.youtube}/search?query=Christmas%2026&utm_source=1vizionrcrds_pwa&utm_medium=catalog&utm_campaign=christmas_26`,
    'yt-bloodline': `${LABEL_LINKS.youtube}/search?query=BLOODLINE&utm_source=1vizionrcrds_pwa&utm_medium=catalog&utm_campaign=bloodline`,
    'no-nicki': '/no-nicki?utm_source=youtube&utm_medium=shorts&utm_campaign=no_nicki_jan1',
    'no-nicki-play': '/booth/index.html?song=no-nicki&utm_source=youtube&utm_medium=video&utm_campaign=no_nicki_jan1',
    'no-nicki-watch': nickiVideo,
    suno: `${LABEL_LINKS.suno}?utm_source=1vizionrcrds_pwa&utm_medium=footer&utm_campaign=audio_catalog`,
};

function extractReferrerHost(referer: string | null): string {
    if (!referer) return 'direct';
    try {
        return new URL(referer).hostname.slice(0, 120) || 'direct';
    } catch {
        return 'unknown';
    }
}

async function logClick(slug: string, referrerHost: string): Promise<void> {
    try {
        const logDir = path.join(process.cwd(), 'data');
        await mkdir(logDir, { recursive: true });
        const line = JSON.stringify({
            ts: new Date().toISOString(),
            slug,
            referrerHost,
        });
        await appendFile(path.join(logDir, 'click_attribution.jsonl'), `${line}\n`, 'utf8');
    } catch {
        // Fail open: read-only serverless filesystems must never block redirects.
    }
}

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ slug: string }> },
) {
    const { slug } = await context.params;
    const normalized = slug.trim().toLowerCase();
    const target = SHORTLINKS[normalized];

    if (!target) {
        return NextResponse.json({ error: 'SHORTLINK_NOT_FOUND' }, { status: 404 });
    }

    const referrerHost = extractReferrerHost(req.headers.get('referer'));
    await logClick(normalized, referrerHost);

    return NextResponse.redirect(new URL(target, req.url), {
        status: 302,
        headers: { 'Cache-Control': 'no-store' },
    });
}
