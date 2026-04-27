import Link from 'next/link';

const ARTISTS = [
    {
        slug: 'vizion-wealth',
        name: 'Vizion Wealth',
        tagline: 'Luxury rap meets digital sovereignty',
        genre: 'Hip-Hop · Trap · Avant-Garde',
        bio: 'Vizion Wealth commands the intersection of high fashion and underground frequency. Four critically acclaimed projects, each a meditation on power, legacy, and the sound of tomorrow.',
        accentColor: '#C9A84C',
        albums: ['Sovereign Frequency', 'Obsidian Throne', 'The Gold Standard', 'Apex Protocol'],
        status: 'Signed · Active',
    },
    {
        slug: 'breakout-boyz',
        name: 'Breakout Boyz',
        tagline: 'Raw energy. Unfiltered voltage.',
        genre: 'Rap · Electronic · Fusion',
        bio: 'Formed in the underground circuits, Breakout Boyz fuse rap aggression with electronic precision. Their live performances are legendary — a high-voltage collision of fuchsia and crimson.',
        accentColor: '#d946ef',
        albums: ['Static Shock', 'The Breakout Tape', 'Neon Riot', 'Raw Current'],
        status: 'Signed · Active',
    },
];

export default function ArtistsPage() {
    return (
        <div className="min-h-screen" style={{ background: 'var(--void)' }}>

            {/* Page header */}
            <div className="relative overflow-hidden" style={{ padding: '5rem 2rem 3rem', borderBottom: '1px solid #1a0f00' }}>
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 60% 80% at 50% 0%, rgba(201,168,76,0.07) 0%, transparent 70%)' }}
                />
                <div className="relative max-w-6xl mx-auto">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
                        <span className="font-mono text-[0.5rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            One Vizion Records
                        </span>
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
                    </div>
                    <h1
                        className="text-5xl md:text-7xl uppercase tracking-[0.2em] text-gold text-center"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        Featured Artists
                    </h1>
                    <p className="text-center font-mono text-[0.5rem] tracking-[0.5em] uppercase mt-3" style={{ color: '#7A6230' }}>
                        The Roster · Season I
                    </p>
                </div>
            </div>

            {/* Artist cards */}
            <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {ARTISTS.map((artist) => (
                    <Link key={artist.slug} href={`/artists/${artist.slug}`} className="block group">
                        <div
                            className="relative overflow-hidden transition-transform duration-500 group-hover:scale-[1.01]"
                            style={{ border: `1px solid ${artist.accentColor}22`, background: 'linear-gradient(160deg, #080810 0%, #06040a 100%)' }}
                        >
                            {/* Ambient glow */}
                            <div
                                className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                                style={{ background: `radial-gradient(ellipse at 50% 0%, ${artist.accentColor}10 0%, transparent 60%)` }}
                            />

                            {/* Accent bar */}
                            <div className="h-[2px] w-full" style={{ background: `linear-gradient(90deg, transparent, ${artist.accentColor}, transparent)` }} />

                            <div className="p-8">
                                {/* Status */}
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: artist.accentColor, boxShadow: `0 0 6px ${artist.accentColor}` }} />
                                    <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase" style={{ color: artist.accentColor + '99' }}>
                                        {artist.status}
                                    </span>
                                </div>

                                {/* Name */}
                                <h2
                                    className="text-4xl md:text-5xl uppercase tracking-[0.15em] mb-2 transition-colors duration-300"
                                    style={{
                                        fontFamily: 'var(--font-cormorant, Georgia, serif)',
                                        fontWeight: 600,
                                        color: '#F5F0E8',
                                    }}
                                >
                                    {artist.name}
                                </h2>

                                {/* Tagline */}
                                <p className="font-mono text-[0.5rem] tracking-[0.4em] uppercase mb-1" style={{ color: artist.accentColor + 'aa' }}>
                                    {artist.tagline}
                                </p>
                                <p className="font-mono text-[0.45rem] tracking-widest uppercase mb-6" style={{ color: '#3D2F10' }}>
                                    {artist.genre}
                                </p>

                                {/* Bio */}
                                <p className="text-sm leading-relaxed mb-8" style={{ color: '#8A8070', fontFamily: 'var(--font-geist-sans)' }}>
                                    {artist.bio}
                                </p>

                                {/* Album list */}
                                <div>
                                    <p className="font-mono text-[0.4rem] tracking-[0.5em] uppercase mb-3" style={{ color: '#3D2F10' }}>
                                        Discography
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {artist.albums.map(album => (
                                            <span
                                                key={album}
                                                className="font-mono text-[0.45rem] tracking-widest uppercase px-2.5 py-1"
                                                style={{ border: `1px solid ${artist.accentColor}22`, color: '#7A6230' }}
                                            >
                                                {album}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* CTA */}
                                <div className="mt-8 flex items-center gap-3">
                                    <span className="font-mono text-[0.45rem] tracking-[0.5em] uppercase transition-colors duration-300" style={{ color: artist.accentColor }}>
                                        View Artist
                                    </span>
                                    <div className="flex-1 h-px" style={{ background: `linear-gradient(to right, ${artist.accentColor}44, transparent)` }} />
                                    <span style={{ color: artist.accentColor }}>→</span>
                                </div>
                            </div>

                            {/* Bottom accent */}
                            <div className="h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${artist.accentColor}22, transparent)` }} />
                        </div>
                    </Link>
                ))}
            </div>

            {/* Catalog link */}
            <div className="text-center pb-20">
                <div className="inline-block">
                    <div className="h-px w-24 mx-auto mb-8" style={{ background: 'linear-gradient(90deg, transparent, #3D2F10, transparent)' }} />
                    <p className="font-mono text-[0.45rem] tracking-[0.5em] uppercase mb-4" style={{ color: '#3D2F10' }}>
                        Explore the music
                    </p>
                    <Link
                        href="/catalog"
                        className="inline-block font-mono text-[0.5rem] tracking-[0.5em] uppercase px-8 py-3 transition-all duration-300 hover:scale-[1.02]"
                        style={{ border: '1px solid #3D2F10', color: '#7A6230', background: 'transparent' }}
                    >
                        Browse Catalog
                    </Link>
                </div>
            </div>
        </div>
    );
}
