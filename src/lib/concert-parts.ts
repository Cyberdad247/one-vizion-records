// Which YouTube video holds each part of the concert. An ID pinned in public/concert/videos.json wins;
// otherwise the newest upload on the label's channel titled "Christmas 26 ... Part N" is used.
import { DRIVE_PARTS, PINNED_PARTS, drivePreviewUrl, isVideoId } from '@/data/concert-videos';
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

/** Drive copies anyone can watch. A private file answers 401, so it is left out until it is shared. */
export async function getSharedDriveParts(youtube: string[]): Promise<string[]> {
    return Promise.all(DRIVE_PARTS.map(async (id, i) => {
        if (!id || isVideoId(youtube[i] ?? '')) return '';
        try {
            const res = await fetch(drivePreviewUrl(id), { redirect: 'manual', next: { revalidate: 300 } });
            return res.status === 200 ? id : '';
        } catch {
            return '';
        }
    }));
}
