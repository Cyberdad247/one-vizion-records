// Latest uploads from the label's YouTube channel, read from the public channel feed (no API key).
import { LABEL_LINKS } from '@/lib/label-links';

export interface YouTubeVideo {
    id: string;
    title: string;
    published: string;
    thumbnail: string;
}

const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${LABEL_LINKS.youtubeChannelId}`;

function decode(s: string): string {
    return s
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&').trim();
}

/** Parse the channel's Atom feed. Exported for tests. */
export function parseFeed(xml: string, limit = 12): YouTubeVideo[] {
    const out: YouTubeVideo[] = [];
    for (const entry of xml.split('<entry>').slice(1)) {
        const id = /<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(entry)?.[1];
        if (!id) continue;
        out.push({
            id,
            title: decode(/<title[^>]*>([\s\S]*?)<\/title>/.exec(entry)?.[1] ?? 'Untitled'),
            published: /<published>([^<]+)<\/published>/.exec(entry)?.[1] ?? '',
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        });
        if (out.length >= limit) break;
    }
    return out;
}

/** Newest videos, cached for 30 minutes unless told otherwise. Throws when the feed cannot be read. */
export async function getLatestVideos(limit = 12, revalidate = 1800): Promise<YouTubeVideo[]> {
    const res = await fetch(FEED, { next: { revalidate }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`YouTube feed returned ${res.status}`);
    return parseFeed(await res.text(), limit);
}
