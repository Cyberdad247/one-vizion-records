// Which YouTube video holds each part of the concert. An ID pinned in public/concert/videos.json wins;
// otherwise the newest upload on the label's channel titled "Christmas 26 ... Part N" is used.
import { PINNED_PARTS, isVideoId } from '@/data/concert-videos';
import { getLatestVideos } from '@/lib/youtube';

export async function getConcertParts(): Promise<string[]> {
    const parts = [...PINNED_PARTS];
    if (parts.every(isVideoId)) return parts;
    try {
        for (const v of await getLatestVideos(15, 300)) {
            const n = Number(/christmas\s*26\b.*?\bpart\s*([1-6])\b/i.exec(v.title)?.[1]);
            if (n && !isVideoId(parts[n - 1])) parts[n - 1] = v.id;
        }
    } catch (err) {
        console.error('[concert] channel feed read failed:', err instanceof Error ? err.message : err);
    }
    return parts;
}
