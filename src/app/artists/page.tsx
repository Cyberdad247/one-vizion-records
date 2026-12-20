import Link from 'next/link';
import { isArtistCredit } from '@/lib/artists';
import { getRoster } from '@/lib/roster';
import { getTracks, type Track } from '@/lib/notebook';

export const dynamic = 'force-dynamic';

async function loadTracks(): Promise<Track[]> {
    try {
        return await getTracks();
    } catch {
        return [];
    }
}

export default async function ArtistsPage() {
    const tracks = await loadTracks();
    const { artists } = await getRoster();
    const roster = artists.map(artist => ({
        ...artist,
        tracks: tracks.filter(track => isArtistCredit(track.artist, artist.name)),
    }));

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
                        The Roster · Christmas 26
                    </p>
                </div>
            </div>

            {/* Artist cards */}
            <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {roster.map((artist) => (
                    <Link key={artist.slug} href={`/artists/${artist.slug}`} className="block group">
                        <div
                            className="relative overflow-hidden transition-transform duration-500 group-hover:scale-[1.01]"
                            style={{ border: `1px solid ${artist.accent}22`, background: 'linear-gradient(160deg, #080810 0%, #06040a 100%)' }}
                        >
                            {/* Ambient glow */}
                            <div
                                className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                                style={{ background: `radial-gradient(ellipse at 50% 0%, ${artist.accent}10 0%, transparent 60%)` }}
                            />

                            {/* Accent bar */}
                            <div className="h-[2px] w-full" style={{ background: `linear-gradient(90deg, transparent, ${artist.accent}, transparent)` }} />

                            <div className="p-8">
                                {/* Status */}
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: artist.accent, boxShadow: `0 0 6px ${artist.accent}` }} />
                                    <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase" style={{ color: artist.accent + '99' }}>
                                        Signed · Active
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
                                <p className="font-mono text-[0.5rem] tracking-[0.4em] uppercase mb-1" style={{ color: artist.accent + 'aa' }}>
                                    {artist.tagline}
                                </p>
                                <p className="font-mono text-[0.45rem] tracking-widest uppercase mb-6" style={{ color: '#3D2F10' }}>
                                    {artist.genre}
                                </p>

                                {/* Bio */}
                                <p className="text-sm leading-relaxed mb-8" style={{ color: '#8A8070', fontFamily: 'var(--font-geist-sans)' }}>
                                    {artist.bio}
                                </p>

                                {/* Live Christmas 26 credits */}
                                <div>
                                    <p className="font-mono text-[0.4rem] tracking-[0.5em] uppercase mb-3" style={{ color: '#3D2F10' }}>
                                        Christmas 26 · {artist.tracks.length} {artist.tracks.length === 1 ? 'track' : 'tracks'}
                                    </p>
                                    {artist.tracks.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {artist.tracks.map(track => (
                                                <span
                                                    key={track.id}
                                                    className="font-mono text-[0.45rem] tracking-widest uppercase px-2.5 py-1"
                                                    style={{ border: `1px solid ${artist.accent}22`, color: '#7A6230' }}
                                                >
                                                    {track.title}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>
                                            Live catalog offline
                                        </p>
                                    )}
                                </div>

                                {/* CTA */}
                                <div className="mt-8 flex items-center gap-3">
                                    <span className="font-mono text-[0.45rem] tracking-[0.5em] uppercase transition-colors duration-300" style={{ color: artist.accent }}>
                                        View Artist
                                    </span>
                                    <div className="flex-1 h-px" style={{ background: `linear-gradient(to right, ${artist.accent}44, transparent)` }} />
                                    <span style={{ color: artist.accent }}>→</span>
                                </div>
                            </div>

                            {/* Bottom accent */}
                            <div className="h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${artist.accent}22, transparent)` }} />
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
