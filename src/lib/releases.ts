export interface Release {
    slug: string;
    album: string;
    artist: string;
    year: string;
    genre: string;
    subgenre?: string;
    coverUrl: string | null;
    autogenTheme?: string;
    live?: boolean;
}

const OVR_ASSETS = 'https://162.35.107.134.sslip.io/ovr-assets';

export const ARCHIVE_RELEASES: Release[] = [
    {
        slug: 'phoenix-rising',
        album: 'Phoenix Rising',
        artist: 'Vizion Wealth',
        year: '2024',
        genre: 'Luxury Trap',
        coverUrl: `${OVR_ASSETS}/covers/phoenix-rising.jpg`,
    },
    {
        slug: 'frequencies-of-abundance',
        album: 'Frequencies of Abundance',
        artist: 'Vizion Wealth',
        year: '2024',
        genre: 'Ambient R&B',
        coverUrl: `${OVR_ASSETS}/covers/frequencies-of-abundance.jpg`,
    },
    {
        slug: 'gold-standard',
        album: 'Gold Standard',
        artist: 'Vizion Wealth',
        year: '2023',
        genre: 'Cinematic Hip-Hop',
        coverUrl: `${OVR_ASSETS}/covers/gold-standard.jpg`,
    },
    {
        slug: 'the-vault-sessions',
        album: 'The Vault Sessions',
        artist: 'Vizion Wealth',
        year: '2023',
        genre: 'Soul Fusion',
        coverUrl: `${OVR_ASSETS}/covers/the-vault-sessions.jpg`,
    },
    {
        slug: 'static-shock',
        album: 'Static Shock',
        artist: 'Breakout Boyz',
        year: '2024',
        genre: 'Hyperpop Trap',
        coverUrl: `${OVR_ASSETS}/covers/static-shock.jpg`,
    },
    {
        slug: 'the-breakout-tape',
        album: 'The Breakout Tape',
        artist: 'Breakout Boyz',
        year: '2024',
        genre: 'Raw Drill',
        coverUrl: `${OVR_ASSETS}/covers/the-breakout-tape.jpg`,
    },
    {
        slug: 'neon-riot',
        album: 'Neon Riot',
        artist: 'Breakout Boyz',
        year: '2023',
        genre: 'Electro Punk',
        coverUrl: `${OVR_ASSETS}/covers/neon-riot.jpg`,
    },
    {
        slug: 'raw-current',
        album: 'Raw Current',
        artist: 'Breakout Boyz',
        year: '2023',
        genre: 'Kinetic R&B',
        coverUrl: `${OVR_ASSETS}/covers/raw-current.jpg`,
    },
];

export const CHRISTMAS_26_RELEASE: Release = {
    slug: 'christmas-26',
    album: 'Christmas 26',
    artist: 'One Vizion Records',
    year: '2026',
    genre: 'Holiday',
    subgenre: 'Hip-Hop · R&B',
    coverUrl: `${OVR_ASSETS}/covers/christmas26/01.jpg`,
    autogenTheme: 'Live',
    live: true,
};

export function getReleases(): Release[] {
    return [CHRISTMAS_26_RELEASE, ...ARCHIVE_RELEASES].sort(
        (a, b) => b.year.localeCompare(a.year) || a.artist.localeCompare(b.artist) || a.album.localeCompare(b.album),
    );
}
