// Suno helpers for importing songs into the catalog.
// Suno has no public API, so the importer reads the public song and playlist pages
// (Open Graph tags and song links) and falls back to Suno's CDN file naming when a tag is missing.
// Server use only for the fetch* functions; the pure helpers are safe anywhere.

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SONG_PATH = new RegExp(`^/(song|embed|playlist)/(${UUID})`, 'i');
const CDN_AUDIO = new RegExp(`^https://cdn\\d?\\.suno\\.ai/(${UUID})\\.mp3(?:\\?.*)?$`, 'i');
const SUNO_HOST = /(^|\.)suno\.(com|ai)$/i;
// Only real files on Suno's CDN are accepted from page metadata (some pages advertise a placeholder audio URL).
const CDN_FILE_AUDIO = /^https:\/\/cdn\d?\.suno\.ai\/[\w.-]+\.(mp3|m4a|wav)(\?.*)?$/i;
const CDN_FILE_IMAGE = /^https:\/\/cdn\d?\.suno\.ai\/[\w.-]+\.(jpe?g|png|webp)(\?.*)?$/i;

export type SunoRef =
    | { kind: 'song' | 'playlist'; id: string }
    | { kind: 'short'; url: string };

export interface SunoSong {
    id: string;
    title: string;
    audio_url: string;
    cover_url: string | null;
}

export const sunoAudioUrl = (id: string) => `https://cdn1.suno.ai/${id}.mp3`;
export const sunoCoverUrl = (id: string) => `https://cdn2.suno.ai/image_${id}.jpeg`;
export const sunoEmbedUrl = (id: string) => `https://suno.com/embed/${id}`;
export const sunoSongUrl = (id: string) => `https://suno.com/song/${id}`;

/** Suno song id behind a catalog audio URL, or null when the track is not a Suno file. */
export function sunoIdFromAudioUrl(url: string | null | undefined): string | null {
    const m = typeof url === 'string' ? url.match(CDN_AUDIO) : null;
    return m ? m[1].toLowerCase() : null;
}

/** Accepts suno.com/song/…, /embed/…, /playlist/… and short /s/… links. */
export function parseSunoUrl(input: string): SunoRef | null {
    let u: URL;
    try { u = new URL(input.trim()); } catch { return null; }
    if (u.protocol !== 'https:' || !SUNO_HOST.test(u.hostname)) return null;
    const m = u.pathname.match(SONG_PATH);
    if (m) return { kind: m[1].toLowerCase() === 'playlist' ? 'playlist' : 'song', id: m[2].toLowerCase() };
    if (/^\/s\/[A-Za-z0-9_-]{4,40}\/?$/.test(u.pathname)) return { kind: 'short', url: u.toString() };
    return null;
}

function decode(s: string): string {
    return s
        .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&').trim();
}

function metaTag(html: string, prop: string): string | null {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html);
    const b = a ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i').exec(html);
    return b ? decode(b[1]) : null;
}

async function fetchPage(url: string): Promise<{ html: string; finalUrl: string }> {
    const res = await fetch(url, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OneVizionRecords/1.0)', Accept: 'text/html' },
        signal: AbortSignal.timeout(15_000),
        cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Suno returned ${res.status}`);
    const html = (await res.text()).slice(0, 3_000_000);
    return { html, finalUrl: res.url || url };
}

/** Resolve a short suno.com/s/… link to the song or playlist it points to. */
export async function resolveShortLink(url: string): Promise<SunoRef | null> {
    const { finalUrl, html } = await fetchPage(url);
    const direct = parseSunoUrl(finalUrl);
    if (direct && direct.kind !== 'short') return direct;
    const og = metaTag(html, 'og:url');
    const fromOg = og ? parseSunoUrl(og) : null;
    return fromOg && fromOg.kind !== 'short' ? fromOg : null;
}

function cleanTitle(raw: string | null): string | null {
    if (!raw) return null;
    const t = raw.replace(/\s*[|·-]\s*Suno\s*$/i, '').replace(/\s+by\s+@?[\w.-]+\s*$/i, '').trim();
    return t ? t.slice(0, 120) : null;
}

/** Title, audio and cover for one song. Missing page data falls back to Suno's CDN file names. */
export async function fetchSunoSong(id: string): Promise<SunoSong> {
    let title: string | null = null;
    let audio: string | null = null;
    let cover: string | null = null;
    try {
        const { html } = await fetchPage(sunoSongUrl(id));
        title = cleanTitle(metaTag(html, 'og:title'));
        const ogAudio = metaTag(html, 'og:audio') ?? metaTag(html, 'og:audio:url');
        if (ogAudio && CDN_FILE_AUDIO.test(ogAudio)) audio = ogAudio;
        const ogImage = metaTag(html, 'og:image');
        if (ogImage && CDN_FILE_IMAGE.test(ogImage)) cover = ogImage;
    } catch {
        // Page unavailable: keep the CDN fallbacks below.
    }
    return {
        id,
        title: title ?? 'Untitled Suno song',
        audio_url: audio ?? sunoAudioUrl(id),
        cover_url: cover ?? sunoCoverUrl(id),
    };
}

/** Song ids listed on a public playlist page, in page order (at most `max`). */
export async function fetchSunoPlaylist(id: string, max = 30): Promise<{ title: string | null; songIds: string[] }> {
    const { html } = await fetchPage(`https://suno.com/playlist/${id}`);
    const ids: string[] = [];
    for (const m of html.matchAll(new RegExp(`/song/(${UUID})`, 'gi'))) {
        const sid = m[1].toLowerCase();
        if (sid !== id && !ids.includes(sid)) ids.push(sid);
        if (ids.length >= max) break;
    }
    return { title: cleanTitle(metaTag(html, 'og:title')), songIds: ids };
}
