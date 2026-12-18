const PILLARS = [
    {
        icon: '◆',
        title: 'Luxury',
        subtitle: 'Obsidian & Gold',
        body: 'Every release is a premium artifact. We believe in restraint, precision, and the kind of beauty that demands attention before it demands anything else.',
        color: '#C9A84C',
    },
    {
        icon: '⚡',
        title: 'Raw Energy',
        subtitle: 'Unfiltered Frequency',
        body: 'Beneath the gold lies voltage. Our artists channel chaos into structure — the tension between polish and aggression is where the real music lives.',
        color: '#d946ef',
    },
    {
        icon: '⬡',
        title: 'Digital Innovation',
        subtitle: 'AI × Human Expression',
        body: 'We are not afraid of the machine. Our studio integrates AI-powered composition, real-time audio analysis, and generative visual systems alongside human artistry.',
        color: '#06b6d4',
    },
];

const TECH_STACK = [
    { label: 'Audio Engine', value: 'Web Audio API · Real-time DSP' },
    { label: 'Rhythm Arena', value: '5-Lane WebGL · 60fps' },
    { label: 'Titantron', value: 'Live video + cover art sync' },
    { label: 'Stage System', value: 'React Three Fiber · 3D venue' },
    { label: 'Music Library', value: 'Open Notebook · VPS Hub' },
    { label: 'Auth', value: 'Signed admin sessions · VIP gating' },
];

export default function AboutPage() {
    return (
        <div className="min-h-screen" style={{ background: 'var(--void)' }}>

            {/* Hero */}
            <div className="relative overflow-hidden" style={{ padding: '6rem 2rem 5rem', borderBottom: '1px solid #1a0f00' }}>
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(201,168,76,0.06) 0%, transparent 70%)' }}
                />

                {/* Chandelier decoration */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-24" style={{ background: 'linear-gradient(to bottom, #3D2F10, transparent)' }} />
                <div className="absolute top-24 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full" style={{ background: '#C9A84C', boxShadow: '0 0 20px rgba(201,168,76,0.6)', transform: 'translateX(-50%)' }} />

                <div className="relative max-w-4xl mx-auto text-center mt-8">
                    <p className="font-mono text-[0.5rem] tracking-[0.7em] uppercase mb-6" style={{ color: '#7A6230' }}>
                        One Vizion Records · Est. 2024
                    </p>
                    <h1
                        className="text-5xl md:text-8xl uppercase tracking-[0.2em] text-gold mb-6"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        About Us
                    </h1>
                    <p className="text-base md:text-lg leading-relaxed max-w-2xl mx-auto" style={{ color: '#8A8070', fontFamily: 'var(--font-geist-sans)' }}>
                        One Vizion Records is a digital-first record label built at the intersection of luxury aesthetics, raw musical energy, and emerging AI technology. We are not just a label — we are an experience.
                    </p>
                </div>
            </div>

            {/* Mission statement */}
            <div className="max-w-4xl mx-auto px-6 py-20">
                <div className="relative p-10" style={{ border: '1px solid #3D2F10', background: 'linear-gradient(160deg, #080810 0%, #06040a 100%)' }}>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4" style={{ background: 'var(--void)' }}>
                        <span className="text-[#C9A84C] font-mono text-xs tracking-[0.5em]">⬡</span>
                    </div>
                    <p
                        className="text-2xl md:text-3xl text-center leading-relaxed"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500, fontStyle: 'italic' }}
                    >
                        &ldquo;We believe the future of music is not one thing — it is a collision of everything. Precision and chaos. Gold and voltage. Human and machine.&rdquo;
                    </p>
                    <p className="text-center font-mono text-[0.45rem] tracking-[0.5em] uppercase mt-6" style={{ color: '#7A6230' }}>
                        — The OVR Manifesto
                    </p>
                </div>
            </div>

            {/* Three pillars */}
            <div className="max-w-6xl mx-auto px-6 pb-20">
                <div className="flex items-center gap-4 mb-12">
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
                    <p className="font-mono text-[0.5rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>Our Pillars</p>
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {PILLARS.map((pillar) => (
                        <div
                            key={pillar.title}
                            className="relative p-8 transition-transform duration-500 hover:scale-[1.02]"
                            style={{ border: `1px solid ${pillar.color}22`, background: 'linear-gradient(160deg, #080810 0%, #06040a 100%)' }}
                        >
                            <div className="h-px w-full mb-8" style={{ background: `linear-gradient(90deg, transparent, ${pillar.color}66, transparent)` }} />

                            <div className="text-3xl mb-4" style={{ color: pillar.color }}>{pillar.icon}</div>

                            <h3
                                className="text-3xl uppercase tracking-[0.2em] mb-1"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
                            >
                                {pillar.title}
                            </h3>
                            <p className="font-mono text-[0.45rem] tracking-[0.4em] uppercase mb-6" style={{ color: pillar.color + '88' }}>
                                {pillar.subtitle}
                            </p>
                            <p className="text-sm leading-relaxed" style={{ color: '#8A8070' }}>
                                {pillar.body}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* AI Technology section */}
            <div style={{ borderTop: '1px solid #1a0f00', borderBottom: '1px solid #1a0f00', background: 'linear-gradient(180deg, #040408 0%, #060612 100%)' }}>
                <div className="max-w-6xl mx-auto px-6 py-20">
                    <div className="flex items-center gap-4 mb-12">
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
                        <p className="font-mono text-[0.5rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>Platform Technology</p>
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        <div>
                            <h2
                                className="text-4xl uppercase tracking-[0.15em] mb-6"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
                            >
                                AI-Powered<br />
                                <span className="text-gold">Experience</span>
                            </h2>
                            <p className="text-sm leading-relaxed mb-6" style={{ color: '#8A8070' }}>
                                The OVR platform is built from the ground up for the digital era. Real-time audio analysis syncs visuals to the beat. A live 3D venue hosts virtual performances. The Rhythm Arena lets fans engage with the music directly.
                            </p>
                            <p className="text-sm leading-relaxed" style={{ color: '#8A8070' }}>
                                Our Camelot OS integration — an AI orchestration system — manages artist rosters, release pipelines, and distribution across all major platforms.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3">
                            {TECH_STACK.map(({ label, value }) => (
                                <div
                                    key={label}
                                    className="flex items-center justify-between p-4"
                                    style={{ border: '1px solid #1a0f00', background: 'rgba(0,0,0,0.4)' }}
                                >
                                    <span className="font-mono text-[0.45rem] tracking-[0.4em] uppercase" style={{ color: '#7A6230' }}>{label}</span>
                                    <span className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#C9A84C' }}>{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Contact / Connect */}
            <div className="max-w-4xl mx-auto px-6 py-20 text-center">
                <p className="font-mono text-[0.45rem] tracking-[0.6em] uppercase mb-6" style={{ color: '#3D2F10' }}>Connect</p>
                <h2
                    className="text-4xl uppercase tracking-[0.2em] mb-4 text-gold"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                >
                    Join the Roster
                </h2>
                <p className="text-sm leading-relaxed mb-10" style={{ color: '#8A8070', maxWidth: '480px', margin: '0 auto 2.5rem' }}>
                    Artists, producers, and collaborators — if your frequency aligns with our vision, we want to hear from you. Submissions open to all genres.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <a
                        href="mailto:vizion711@gmail.com"
                        className="inline-block font-mono text-[0.5rem] tracking-[0.5em] uppercase px-10 py-4 transition-all duration-300 hover:scale-[1.02]"
                        style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                    >
                        Artist Submissions
                    </a>
                    <a
                        href="mailto:vizion711@gmail.com"
                        className="inline-block font-mono text-[0.5rem] tracking-[0.5em] uppercase px-10 py-4 transition-all duration-300 hover:scale-[1.02]"
                        style={{ background: 'transparent', color: '#7A6230', border: '1px solid #3D2F10' }}
                    >
                        Business Inquiries
                    </a>
                </div>

                <div className="mt-16 flex items-center gap-4">
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, #1a0f00)' }} />
                    <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>One Vizion Records · All Rights Reserved · 2024</span>
                    <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #1a0f00)' }} />
                </div>
            </div>
        </div>
    );
}
