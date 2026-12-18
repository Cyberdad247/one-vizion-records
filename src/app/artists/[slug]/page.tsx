import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { findArtist, isArtistCredit } from '@/lib/artists';
import { getTracks, type Track } from '@/lib/notebook';

export const dynamic = 'force-dynamic';

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const artist = findArtist(slug);
    if (!artist) notFound();

    let tracks: Track[] = [];
    try {
        tracks = await getTracks();
    } catch {
        tracks = [];
    }
    const credits = tracks.filter(track => isArtistCredit(track.artist, artist.name));

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">

            {/* Artist hero */}
            <div
                className="relative h-[60vh] min-h-[420px] flex items-end overflow-hidden"
                style={{ background: 'linear-gradient(160deg, #0A0A0F 0%, #1A1208 40%, #0D0810 100%)' }}
            >
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: `radial-gradient(ellipse 65% 75% at 55% 0%, ${artist.accent}1f 0%, transparent 60%)`,
                        animation: 'spotlight-sweep 12s ease-in-out infinite',
                    }}
                />

                {[15, 85].map(pos => (
                    <div
                        key={pos}
                        className="absolute top-0 bottom-0 w-px opacity-20"
                        style={{
                            left: `${pos}%`,
                            background: `linear-gradient(180deg, transparent 0%, ${artist.accent} 30%, ${artist.accent} 70%, transparent 100%)`,
                        }}
                    />
                ))}

                <Link
                    href="/artists"
                    className="absolute top-8 left-8 font-mono text-[0.6rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]"
                    style={{ color: '#7A6230' }}
                >
                    ← All Artists
                </Link>

                <div className="relative px-8 lg:px-16 pb-12 w-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-px w-12" style={{ background: artist.accent }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            Artist Suite · Christmas 26
                        </span>
                    </div>

                    <h1
                        className="text-6xl md:text-8xl lg:text-9xl uppercase tracking-wider text-gold mb-4"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        {artist.name}
                    </h1>

                    <p
                        className="max-w-lg text-lg md:text-xl italic leading-relaxed"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 300, opacity: 0.7 }}
                    >
                        &ldquo;{artist.quote ?? artist.tagline}&rdquo;
                    </p>
                </div>

                <div className="absolute bottom-0 inset-x-0 h-px" style={{ background: `linear-gradient(90deg, transparent 0%, ${artist.accent} 30%, ${artist.accent} 70%, transparent 100%)` }} />
            </div>

            {/* Live Christmas 26 tracks */}
            <div className="px-8 lg:px-16 py-16">
                <div className="flex items-center gap-4 mb-10">
                    <div className="h-px flex-1 max-w-16" style={{ background: `linear-gradient(to right, transparent, ${artist.accent}55)` }} />
                    <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                        On Christmas 26
                    </span>
                    <div className="h-px flex-1" style={{ background: `linear-gradient(to left, transparent, ${artist.accent}55)` }} />
                </div>

                {credits.length === 0 ? (
                    <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                        Live catalog offline
                    </p>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {credits.map(track => (
                            <div
                                key={track.id}
                                className="group transition-all duration-300 hover:scale-[1.02]"
                                style={{
                                    background: 'linear-gradient(135deg, #0A0A0F 0%, #0D0810 100%)',
                                    border: `1px solid ${artist.accent}22`,
                                }}
                            >
                                <div className="aspect-square relative overflow-hidden" style={{ background: '#0D0D12' }}>
                                    {track.cover_url ? (
                                        <Image
                                            src={track.cover_url}
                                            alt={track.title}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <div
                                                className="w-16 h-16 rounded-full border-4 flex items-center justify-center group-hover:rotate-[360deg] transition-transform duration-[2s] ease-linear"
                                                style={{ borderColor: `${artist.accent}33`, background: '#060504' }}
                                            >
                                                <div className="w-3 h-3 rounded-full" style={{ background: artist.accent, opacity: 0.5 }} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="p-4">
                                    <h3
                                        className="text-base tracking-wide mb-1"
                                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                    >
                                        {track.title}
                                    </h3>
                                    <p className="font-mono text-[0.5rem] tracking-widest mb-1 uppercase" style={{ color: '#7A6230' }}>
                                        {track.artist}
                                    </p>
                                    <p className="font-mono text-[0.45rem] tracking-widest" style={{ color: '#3D2F10' }}>
                                        {track.bpm} BPM
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Archive */}
            {artist.archive.length > 0 && (
                <div className="px-8 lg:px-16 pb-20">
                    <div className="flex items-center gap-4 mb-10">
                        <div className="h-px flex-1 max-w-16" style={{ background: `linear-gradient(to right, transparent, ${artist.accent}55)` }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            Archive
                        </span>
                        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, transparent, ${artist.accent}55)` }} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {artist.archive.map(release => (
                            <div
                                key={release.title}
                                className="p-5"
                                style={{
                                    background: 'linear-gradient(135deg, #0A0A0F 0%, #0D0810 100%)',
                                    border: `1px solid ${artist.accent}22`,
                                }}
                            >
                                <h3
                                    className="text-base tracking-wide mb-1"
                                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                >
                                    {release.title}
                                </h3>
                                <p className="font-mono text-[0.5rem] tracking-widest" style={{ color: '#7A6230' }}>
                                    {release.genre} · {release.year}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Back to venue */}
            <div className="text-center pb-20">
                <Link
                    href="/"
                    className="inline-block font-mono text-[0.5rem] tracking-[0.5em] uppercase px-8 py-3 transition-all duration-300 hover:scale-[1.02]"
                    style={{ border: '1px solid #3D2F10', color: '#7A6230', background: 'transparent' }}
                >
                    Hear it in the Venue
                </Link>
            </div>
        </div>
    );
}
