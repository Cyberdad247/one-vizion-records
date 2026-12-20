// Artists signed through an application. Server only. Never throws: the site keeps working when the database is down.
import type { ArtistProfile } from '@/lib/artists';
import { isDbConfigured, query } from '@/lib/db';

interface Row {
    slug: string; name: string; tagline: string; genre: string; bio: string; accent: string;
    links: Record<string, string>; wants_human_musician: boolean;
}

export async function getLabelArtists(): Promise<ArtistProfile[]> {
    if (!isDbConfigured()) return [];
    try {
        const rows = await query<Row>(
            `select slug, name, tagline, genre, bio, accent, links, wants_human_musician
               from label_artists where published order by joined_at asc`,
        );
        return rows.map(r => ({
            slug: r.slug,
            name: r.name,
            tagline: r.tagline || 'Signed to One Vizion Records',
            genre: r.genre,
            bio: r.bio,
            accent: r.accent,
            archive: [],
            links: r.links,
            badge: 'Artist Suite · Signed to One Vizion Records',
        }));
    } catch {
        return [];
    }
}
