"use client";

const SUBTITLE_ITEMS = [
    'NOW LIVE',
    'VIZION WEALTH',
    'BREAKOUT BOYZ',
    'LUXURY SOUNDSCAPES',
    'DIGITAL FREQUENCY',
    'EST. MMXXIV',
];

export default function VenueMarquee() {
    const repeated = [...SUBTITLE_ITEMS, ...SUBTITLE_ITEMS];

    return (
        <div className="w-full text-center py-10 px-4 relative overflow-hidden select-none">
            <ArtDecoRule />
            <h1
                className="text-4xl md:text-6xl lg:text-7xl tracking-[0.3em] uppercase mb-2 text-gold"
                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
            >
                One Vizion Records
            </h1>
            <p className="text-[#B89A5A] font-mono text-[0.6rem] tracking-[0.6em] uppercase mb-6">
                The Grand Experience
            </p>
            <div className="relative overflow-hidden w-full">
                <div className="flex gap-12 w-max" style={{ animation: 'marquee-scroll 20s linear infinite' }}>
                    {repeated.map((item, i) => (
                        <span
                            key={i}
                            className="font-mono text-[0.55rem] tracking-[0.5em] uppercase whitespace-nowrap"
                            style={{ color: i % 2 === 0 ? '#C9A84C' : '#B89A5A' }}
                        >
                            {item}
                            <span className="mx-6 text-[#3D2F10]">◆</span>
                        </span>
                    ))}
                </div>
            </div>
            <ArtDecoRule className="mt-6" />
        </div>
    );
}

function ArtDecoRule({ className = '' }: { className?: string }) {
    return (
        <div className={`flex items-center gap-3 justify-center ${className}`}>
            <div className="h-px flex-1 max-w-32" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
            <span className="text-[#C9A84C] text-xs">◆</span>
            <div className="h-px w-4" style={{ background: '#C9A84C' }} />
            <span className="text-[#C9A84C] text-base">⬡</span>
            <div className="h-px w-4" style={{ background: '#C9A84C' }} />
            <span className="text-[#C9A84C] text-xs">◆</span>
            <div className="h-px flex-1 max-w-32" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
        </div>
    );
}
