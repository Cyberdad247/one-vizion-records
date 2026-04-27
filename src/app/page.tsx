import RhythmEngine from './components/RhythmEngine';
import VenueMarquee from './components/lobby/VenueMarquee';
import StageFrame from './components/lobby/StageFrame';
import ChandelierField from './components/entrance/ChandelierField';
import Link from 'next/link';

export default function Home() {
    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">

            {/* Venue Header with chandelier particle rain */}
            <div className="relative overflow-hidden">
                <ChandelierField />
                <VenueMarquee />
            </div>

            {/* Artist Navigation */}
            <nav className="flex justify-center gap-12 mb-8 px-4 flex-wrap">
                <Link
                    href="/artists/vizion-wealth"
                    className="font-mono text-[0.65rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]"
                    style={{ color: '#7A6230' }}
                >
                    Vizion Wealth
                </Link>
                <span style={{ color: '#3D2F10' }} className="font-mono text-xs">◆</span>
                <Link
                    href="/artists/breakout-boyz"
                    className="font-mono text-[0.65rem] tracking-[0.5em] uppercase transition-colors hover:text-[#d946ef]"
                    style={{ color: '#7A6230' }}
                >
                    Breakout Boyz
                </Link>
                <span style={{ color: '#3D2F10' }} className="font-mono text-xs">◆</span>
                <Link
                    href="/catalog"
                    className="font-mono text-[0.65rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]"
                    style={{ color: '#7A6230' }}
                >
                    The Vault
                </Link>
            </nav>

            {/* Main content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 lg:px-8">

                {/* LEFT: Stage Frame + Hero Video (60%) */}
                <div className="col-span-1 lg:col-span-7 flex flex-col gap-6">
                    <StageFrame>
                        <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
                            <video
                                autoPlay loop muted playsInline
                                className="absolute inset-0 w-full h-full object-cover opacity-70"
                                src="https://cdn.pixabay.com/video/2020/05/24/40134-424845524_large.mp4"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <div className="absolute bottom-6 left-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#C9A84C] animate-pulse" />
                                    <span className="text-[0.55rem] font-mono tracking-[0.5em] uppercase" style={{ color: '#C9A84C' }}>
                                        Live Transmission
                                    </span>
                                </div>
                                <h2
                                    className="text-3xl tracking-widest uppercase"
                                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                >
                                    The Main Stage
                                </h2>
                            </div>
                        </div>
                    </StageFrame>
                </div>

                {/* RIGHT: Dance Floor / Rhythm Engine (40%) */}
                <div className="col-span-1 lg:col-span-5 flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#7A6230' }}>
                            Dance Floor
                        </span>
                        <div className="h-px flex-1" style={{ background: 'linear-gradient(to left, transparent, #3D2F10)' }} />
                    </div>

                    <div
                        className="rounded-none relative overflow-hidden"
                        style={{
                            border: '1px solid #3D2F10',
                            background: 'linear-gradient(180deg, #0A0A0F 0%, #000000 100%)',
                            minHeight: '400px',
                        }}
                    >
                        <div
                            className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
                            style={{ background: 'radial-gradient(ellipse 80% 100% at 50% 100%, rgba(201,168,76,0.08) 0%, transparent 70%)' }}
                        />
                        <RhythmEngine />
                    </div>
                </div>
            </div>
        </div>
    );
}
