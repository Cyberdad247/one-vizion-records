// Each song's video is a slice of one of the six YouTube parts, so no video file lives in this repository.
// Timings and any pinned video IDs are in public/concert/videos.json.
import videos from '../../public/concert/videos.json';

export interface Chapter { kind: string; label: string; artist: string; start: number; end: number; n?: number }
export interface Section { n: number; title: string; seconds: number; chapters: Chapter[] }

export const SECTIONS: Section[] = videos.sections;
/** `id` is the song's own upload, `shelf` names the release it leads, `lead` is the seconds before the song starts in that upload. */
export interface Song { n: number; title: string; artist: string; part: number; start: number; end: number; id?: string; secs?: number; shelf?: string; lead?: number }
export const SONG_SLICES: Song[] = videos.songs;
export const PINNED_PARTS: string[] = videos.parts;
/** Google Drive copies of the parts, used until a part is on YouTube. */
export const DRIVE_PARTS: string[] = videos.drive;

export const isVideoId = (id: string) => /^[\w-]{11}$/.test(id);

/** Privacy-friendly embed, optionally limited to one slice of the video. */
export const drivePreviewUrl = (id: string) => `https://drive.google.com/file/d/${id}/preview`;

export function embedUrl(id: string, start = 0, end?: number, autoplay = true): string {
    const q = new URLSearchParams({ rel: '0', playsinline: '1' });
    if (start) q.set('start', String(start));
    if (end) q.set('end', String(end));
    if (autoplay) q.set('autoplay', '1');
    return `https://www.youtube-nocookie.com/embed/${id}?${q}`;
}

/** Embed that plays just one song, or null until its part is online. */
export function songVideo(n: number, parts: string[]): string | null {
    const song = SONG_SLICES.find(s => s.n === n);
    if (song?.id && isVideoId(song.id)) return embedUrl(song.id);
    const id = song ? parts[song.part - 1] ?? '' : '';
    return song && isVideoId(id) ? embedUrl(id, song.start, song.end) : null;
}

/** Same rule as slugOf() in public/booth/index.html, so ?song= links match. */
export const songSlug = (title: string) => title.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

/** A released song with its own upload, by slug. */
export function featuredSong(slug: string): (Song & { id: string }) | undefined {
    return SONG_SLICES.find((s): s is Song & { id: string } => songSlug(s.title) === slug && !!s.id && isVideoId(s.id));
}
