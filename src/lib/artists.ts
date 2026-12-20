export interface LegacyRelease {
    title: string;
    year: string;
    genre: string;
}

export interface ArtistProfile {
    slug: string;
    name: string;
    tagline: string;
    genre: string;
    bio: string;
    accent: string;
    quote?: string;
    archive: LegacyRelease[];
    /** Artist-specific channels. Pages fall back to the label's links. */
    links?: { suno?: string; youtube?: string; spotify?: string; instagram?: string; website?: string };
    /** Small line above the name on the artist page. */
    badge?: string;
}

export const ARTISTS: ArtistProfile[] = [
    {
        slug: 'vizion-wealth',
        name: 'Vizion Wealth',
        tagline: 'Luxury rap meets digital sovereignty',
        genre: 'Hip-Hop · Trap · Avant-Garde',
        bio: 'Vizion Wealth commands the intersection of high fashion and underground frequency. On Christmas 26, the flagship act closes the record with "best for him", "best 4 him prt.2 (Remix)" and "please get here".',
        accent: '#C9A84C',
        quote: 'Luxury is not a destination — it is a frequency.',
        archive: [
            { title: 'Phoenix Rising', year: '2024', genre: 'Luxury Trap' },
            { title: 'Frequencies of Abundance', year: '2024', genre: 'Ambient R&B' },
            { title: 'Gold Standard', year: '2023', genre: 'Cinematic Hip-Hop' },
            { title: 'The Vault Sessions', year: '2023', genre: 'Soul Fusion' },
        ],
    },
    {
        slug: 'breakout-boyz',
        name: 'Breakout Boyz',
        tagline: 'Raw energy. Unfiltered voltage.',
        genre: 'Rap · Electronic · Fusion',
        bio: 'Formed in the underground circuits, Breakout Boyz fuse rap aggression with electronic precision. On Christmas 26 they back "jingle bell rock", "jingle bells", "Last December" and "North Pole Bounce (Remix)".',
        accent: '#d946ef',
        quote: 'Raw Energy. Disruption. The New Wave.',
        archive: [
            { title: 'Static Shock', year: '2024', genre: 'Hyperpop Trap' },
            { title: 'The Breakout Tape', year: '2024', genre: 'Raw Drill' },
            { title: 'Neon Riot', year: '2023', genre: 'Electro Punk' },
            { title: 'Raw Current', year: '2023', genre: 'Kinetic R&B' },
        ],
    },
    {
        slug: 'resonance',
        name: 'Resonance',
        tagline: 'Melodic rap with a winter glow',
        genre: 'Hip-Hop · Melodic · Holiday',
        bio: 'Resonance carries the most credits on Christmas 26, from the opening "jingle bell rock" to the closing "please get here". The voice of the season, on eight tracks.',
        accent: '#06b6d4',
        archive: [],
    },
    {
        slug: 'tri',
        name: 'TRI',
        tagline: 'Clean bars. Midnight atmosphere.',
        genre: 'Hip-Hop · Rap · Holiday',
        bio: 'TRI trades verses with Resonance, Mr. G and Sir Julián Sol across the Christmas 26 sessions, including "Only You Under My Tree" and "Joy to the World".',
        accent: '#a78bfa',
        archive: [],
    },
    {
        slug: 'mr-g',
        name: 'Mr. G',
        tagline: 'The mischievous voice of the record',
        genre: 'Rap · Bounce · Holiday',
        bio: 'Mr. G opens with "mr.grinch" and turns up the bounce on "North Pole Bounce (Remix)" and "Gettin\' Nuttin\' For Christmas (Remix)".',
        accent: '#22c55e',
        archive: [],
    },
    {
        slug: 'sir-julian-sol',
        name: 'Sir Julián Sol',
        tagline: 'Crooner of the gilded winter',
        genre: 'R&B · Crooner · Holiday',
        bio: 'Sir Julián Sol leads the gilded side of the record with "silver", "gilded winter", "alone December" and "what\'s this".',
        accent: '#f59e0b',
        archive: [],
    },
];

export function findArtist(slug: string): ArtistProfile | undefined {
    return ARTISTS.find(artist => artist.slug === slug);
}

/** Split a track credit string ("A & B", "A, B & C") into artist names. */
export function artistCredits(artistField: string): string[] {
    return artistField
        .split(/[,&]/)
        .map(part => part.trim())
        .filter(Boolean);
}

export function isArtistCredit(artistField: string, name: string): boolean {
    return artistCredits(artistField).includes(name);
}
