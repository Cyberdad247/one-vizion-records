// Each song's video is a slice of one of the six YouTube parts, so no video file lives in this repository.
// The IDs are pasted into public/concert/videos.json, which the rhythm booth reads too.
import videos from '../../public/concert/videos.json';

/** Privacy-friendly embed that plays just this song, or null until its part has a video ID. */
export function songVideo(n: number): string | null {
    const song = videos.songs.find(s => s.n === n);
    const id = song ? videos.parts[song.part - 1] : '';
    if (!song || !/^[\w-]{11}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}?start=${song.start}&end=${song.end}&autoplay=1&rel=0`;
}
