import Link from 'next/link';

const RELEASES = [
    { title: 'Static Shock', year: '2024', genre: 'Hyperpop Trap', feat: 'VOLT_01' },
    { title: 'The Breakout Tape', year: '2024', genre: 'Raw Drill', feat: null },
    { title: 'Neon Riot', year: '2023', genre: 'Electro Punk', feat: 'DJ SURGE' },
    { title: 'Raw Current', year: '2023', genre: 'Kinetic R&B', feat: null },
];

export default function BreakoutBoyz() {
    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">

            {/* Kinetic Header */}
            <div
                className="relative h-[60vh] flex items-end overflow-hidden"
                style={{ background: 'linear-gradient(160deg, #0A0008 0%, #1A0012 40%, #0A0010 100%)' }}
            >
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: 'radial-gradient(ellipse 70% 60% at 40% 10%, rgba(217,70,239,0.18) 0%, transparent 55%), radial-gradient(ellipse 40% 40% at 80% 80%, rgba(220,38,38,0.12) 0%, transparent 60%)',
                        animation: 'spotlight-sweep 8s ease-in-out infinite',
                    }}
                />

                {/* Kinetic grid lines */}
                {[10, 30, 70, 90].map(pos => (
                    <div
                        key={pos}
                        className="absolute top-0 bottom-0 w-px"
                        style={{
                            left: `${pos}%`,
                            background: 'linear-gradient(180deg, transparent 0%, rgba(217,70,239,0.25) 30%, rgba(217,70,239,0.25) 70%, transparent 100%)',
                            opacity: 0.4,
                        }}
                    />
                ))}

                <Link
                    href="/"
                    className="absolute top-8 left-8 font-mono text-[0.6rem] tracking-[0.5em] uppercase transition-colors"
                    style={{ color: '#7B1F9E' }}
                >
                    <span className="hover:text-fuchsia-400 transition-colors">← Exit to Lobby</span>
                </Link>

                <div className="relative px-8 lg:px-16 pb-12 w-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-px w-12" style={{ background: 'linear-gradient(to right, #D946EF, #DC2626)' }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7B1F9E' }}>
                            Artist Suite · Vol. II
                        </span>
                    </div>

                    <h1
                        className="text-6xl md:text-8xl lg:text-9xl uppercase tracking-tight mb-4"
                        style={{
                            fontFamily: 'var(--font-cormorant, Georgia, serif)',
                            fontWeight: 800,
                            fontStyle: 'italic',
                            background: 'linear-gradient(135deg, #D946EF 0%, #DC2626 50%, #D946EF 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            filter: 'drop-shadow(0 0 20px rgba(217,70,239,0.4))',
                        }}
                    >
                        The<br />Breakout<br />Boyz
                    </h1>

                    <p
                        className="max-w-lg text-lg md:text-xl font-mono uppercase tracking-widest"
                        style={{ color: '#A855A0', opacity: 0.8 }}
                    >
                        Raw Energy. Disruption. The New Wave.
                    </p>
                </div>

                <div className="absolute bottom-0 inset-x-0 h-px" style={{ background: 'linear-gradient(90deg, transparent 0%, #D946EF 30%, #DC2626 70%, transparent 100%)' }} />
            </div>

            {/* Releases */}
            <div className="px-8 lg:px-16 py-16">
                <div className="flex items-center gap-4 mb-10">
                    <div className="h-px flex-1 max-w-16" style={{ background: 'linear-gradient(to right, transparent, rgba(217,70,239,0.3))' }} />
                    <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7B1F9E' }}>Releases</span>
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, rgba(217,70,239,0.3))' }} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {RELEASES.map((release, i) => (
                        <div
                            key={i}
                            className="group cursor-pointer transition-all duration-300 hover:scale-[1.02]"
                            style={{
                                background: 'linear-gradient(135deg, #0D0010 0%, #0A0008 100%)',
                                border: '1px solid rgba(217,70,239,0.2)',
                                borderRadius: '2px',
                            }}
                        >
                            {/* Vinyl placeholder */}
                            <div
                                className="aspect-square flex items-center justify-center relative overflow-hidden"
                                style={{ background: 'linear-gradient(135deg, #1A0015 0%, #0A0008 100%)' }}
                            >
                                <div
                                    className="w-20 h-20 rounded-full border-4 flex items-center justify-center group-hover:rotate-[360deg] transition-transform duration-[2s] ease-linear"
                                    style={{ borderColor: 'rgba(217,70,239,0.3)', background: '#060008' }}
                                >
                                    <div className="w-4 h-4 rounded-full" style={{ background: '#D946EF', opacity: 0.5 }} />
                                </div>
                                {/* Static discharge effect */}
                                <div
                                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                                    style={{ background: 'radial-gradient(ellipse at center, rgba(217,70,239,0.08) 0%, transparent 70%)' }}
                                />
                            </div>
                            <div className="p-4">
                                <h3
                                    className="text-base tracking-wide mb-1"
                                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 700, fontStyle: 'italic' }}
                                >
                                    {release.title}
                                </h3>
                                <p className="font-mono text-[0.5rem] tracking-widest mb-1" style={{ color: '#7B1F9E' }}>
                                    {release.genre} · {release.year}
                                </p>
                                {release.feat && (
                                    <p className="font-mono text-[0.45rem] tracking-widest" style={{ color: 'rgba(217,70,239,0.5)' }}>
                                        ft. {release.feat}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
