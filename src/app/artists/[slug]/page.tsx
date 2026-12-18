import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findArtist, isArtistCredit } from '@/lib/artists';
import { getTracks, type Track } from '@/lib/notebook';
import ArtistTabs from '@/app/components/ArtistTabs';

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

            {/* Tracks · Archive · About */}
            <ArtistTabs artist={artist} tracks={credits} />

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
