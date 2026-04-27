import Link from 'next/link';

const DISCOGRAPHY = [
    { title: 'Phoenix Rising', year: '2024', genre: 'Luxury Trap' },
    { title: 'Frequencies of Abundance', year: '2024', genre: 'Ambient R&B' },
    { title: 'Gold Standard', year: '2023', genre: 'Cinematic Hip-Hop' },
    { title: 'The Vault Sessions', year: '2023', genre: 'Soul Fusion' },
];

export default function VizionWealth() {
    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">

            {/* Parallax Gold Header */}
            <div
                className="relative h-[60vh] flex items-end overflow-hidden"
                style={{ background: 'linear-gradient(160deg, #0A0A0F 0%, #1A1208 40%, #0D0810 100%)' }}
            >
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: 'radial-gradient(ellipse 60% 80% at 60% 0%, rgba(201,168,76,0.12) 0%, transparent 60%)',
                        animation: 'spotlight-sweep 12s ease-in-out infinite',
                    }}
                />

                {[15, 85].map(pos => (
                    <div
                        key={pos}
                        className="absolute top-0 bottom-0 w-px opacity-20"
                        style={{
                            left: `${pos}%`,
                            background: 'linear-gradient(180deg, transparent 0%, #C9A84C 30%, #C9A84C 70%, transparent 100%)',
                        }}
                    />
                ))}

                <Link
                    href="/"
                    className="absolute top-8 left-8 font-mono text-[0.6rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]"
                    style={{ color: '#7A6230' }}
                >
                    ← Exit to Lobby
                </Link>

                <div className="relative px-8 lg:px-16 pb-12 w-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-px w-12" style={{ background: '#C9A84C' }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            Artist Suite · Vol. I
                        </span>
                    </div>

                    <h1
                        className="text-6xl md:text-8xl lg:text-9xl uppercase tracking-wider text-gold mb-4"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        Vizion<br />Wealth
                    </h1>

                    <p
                        className="max-w-lg text-lg md:text-xl italic leading-relaxed"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 300, opacity: 0.7 }}
                    >
                        &ldquo;Luxury is not a destination — it is a frequency.&rdquo;
                    </p>
                </div>

                <div className="absolute bottom-0 inset-x-0 h-px" style={{ background: 'linear-gradient(90deg, transparent 0%, #C9A84C 30%, #C9A84C 70%, transparent 100%)' }} />
            </div>

            {/* Discography */}
            <div className="px-8 lg:px-16 py-16">
                <div className="flex items-center gap-4 mb-10">
                    <div className="h-px flex-1 max-w-16" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
                    <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>Discography</span>
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {DISCOGRAPHY.map((album, i) => (
                        <div
                            key={i}
                            className="gold-shimmer-border group cursor-pointer transition-all duration-300 hover:scale-[1.02]"
                            style={{ background: 'linear-gradient(135deg, #0A0A0F 0%, #0D0810 100%)' }}
                        >
                            <div
                                className="aspect-square flex items-center justify-center relative overflow-hidden"
                                style={{ background: 'linear-gradient(135deg, #1A1208 0%, #0A0806 100%)' }}
                            >
                                <div
                                    className="w-20 h-20 rounded-full border-4 flex items-center justify-center group-hover:rotate-[360deg] transition-transform duration-[2s] ease-linear"
                                    style={{ borderColor: '#3D2F10', background: '#060504' }}
                                >
                                    <div className="w-4 h-4 rounded-full" style={{ background: '#C9A84C', opacity: 0.5 }} />
                                </div>
                            </div>
                            <div className="p-4">
                                <h3
                                    className="text-base tracking-wide mb-1"
                                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                >
                                    {album.title}
                                </h3>
                                <p className="font-mono text-[0.5rem] tracking-widest" style={{ color: '#7A6230' }}>
                                    {album.genre} · {album.year}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
