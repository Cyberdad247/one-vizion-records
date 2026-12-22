// Full artist roster: the fixed artists in artists.ts plus artists created from Suno playlists.
// Server only (reads storage).
import { ARTISTS, type ArtistProfile } from '@/lib/artists';
import { getCollections, type Collection } from '@/lib/notebook';
import { getLabelArtists } from '@/lib/label-artists';

const ACCENTS = ['#38bdf8', '#f472b6', '#facc15', '#34d399', '#fb923c', '#c084fc'];

export function slugify(name: string): string {
    return name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'artist';
}

function fromCollection(c: Collection, index: number, taken: Set<string>): ArtistProfile {
    let slug = slugify(c.name);
    if (taken.has(slug)) slug = `${slug}-${c.id.slice(0, 6)}`;
    taken.add(slug);
    return {
        slug,
        name: c.name,
        tagline: 'From the One Vizion Records Suno catalog',
        genre: 'Suno',
        bio: `${c.name} joined One Vizion Records from a Suno playlist.`,
        accent: ACCENTS[index % ACCENTS.length],
        archive: [],
    };
}

export interface Roster {
    artists: ArtistProfile[];
    albums: Collection[];
}

/** Fixed artists first, then artists signed through an application, then playlist artists in the order they were imported. */
export async function getRoster(): Promise<Roster> {
    let collections: Collection[] = [];
    try { collections = await getCollections(); } catch { collections = []; }
    const signed = (await getLabelArtists().catch(()=>[])).filter(a => !ARTISTS.some(f => f.slug === a.slug));
    const fixed = [...ARTISTS, ...signed];
    const taken = new Set(fixed.map(a => a.slug));
    const names = new Set(fixed.map(a => a.name.toLowerCase()));
    const extra = collections
        .filter(c => c.kind === 'artist' && !names.has(c.name.toLowerCase()))
        .map((c, i) => fromCollection(c, i, taken));
    return { artists: [...fixed, ...extra], albums: collections.filter(c => c.kind === 'album') };
}

export async function findRosterArtist(slug: string): Promise<{ artist: ArtistProfile; albums: Collection[] } | null> {
    const { artists, albums } = await getRoster();
    const artist = artists.find(a => a.slug === slug);
    return artist ? { artist, albums: albums.filter(a => a.artist === artist.name) } : null;
}
