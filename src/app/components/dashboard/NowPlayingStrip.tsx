"use client";
import Image from 'next/image';
import { useEngine } from '../../context/EngineContext';

function EQBars({ isPlaying }: { isPlaying: boolean }) {
    const bars = [0.4, 0.8, 0.5, 1.0, 0.6, 0.9, 0.3, 0.7, 0.5, 0.85];
    return (
        <div className="flex items-end gap-[2px] h-5">
            {bars.map((h, i) => (
                <div
                    key={i}
                    className="w-[3px] rounded-full"
                    style={{
                        height: isPlaying ? `${h * 100}%` : '20%',
                        background: 'linear-gradient(to top, #C9A84C, #d946ef)',
                        opacity: isPlaying ? 0.9 : 0.2,
                        animation: isPlaying ? `bounce ${0.4 + i * 0.07}s ease-in-out infinite alternate` : 'none',
                    }}
                />
            ))}
        </div>
    );
}

export default function NowPlayingStrip() {
    const { currentTrack, isPlaying, bpm } = useEngine();

    return (
        <div
            className="w-full h-full flex items-center gap-4 px-4 overflow-hidden"
            style={{ background: 'linear-gradient(90deg, #040408 0%, #080812 100%)' }}
        >
            {/* Cover thumbnail */}
            <div className="shrink-0 w-10 h-10 relative overflow-hidden" style={{ border: '1px solid rgba(201,168,76,0.2)' }}>
                {currentTrack?.cover_url ? (
                    <Image src={currentTrack.cover_url} alt="" fill className="object-cover" sizes="40px" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ background: '#0a0a14' }}>
                        <div className="w-3 h-3 rounded-full" style={{ border: '1px solid #3D2F10' }} />
                    </div>
                )}
            </div>

            {/* Track info */}
            <div className="flex-1 min-w-0">
                <p
                    className="text-sm truncate leading-tight"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                >
                    {currentTrack && currentTrack.id !== 'loading' ? currentTrack.title : 'Awaiting signal...'}
                </p>
                <p className="font-mono text-[0.45rem] tracking-widest uppercase truncate" style={{ color: '#7A6230' }}>
                    {currentTrack && currentTrack.id !== 'loading' ? currentTrack.artist : '···'}
                </p>
            </div>

            {/* EQ visualizer */}
            <div className="shrink-0">
                <EQBars isPlaying={isPlaying} />
            </div>

            {/* BPM pill */}
            <div className="shrink-0 px-2.5 py-1" style={{ border: '1px solid rgba(201,168,76,0.15)', background: 'rgba(201,168,76,0.05)' }}>
                <span className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                    {bpm} BPM
                </span>
            </div>

            {/* Status dot */}
            <div
                className="shrink-0 w-2 h-2 rounded-full transition-all duration-500"
                style={{
                    background: isPlaying ? '#C9A84C' : '#3D2F10',
                    boxShadow: isPlaying ? '0 0 8px #C9A84C' : 'none',
                }}
            />
        </div>
    );
}
