"use client";
import Image from 'next/image';
import { useEngine } from '../../context/EngineContext';

export default function Titantron() {
    const { currentTrack, isPlaying } = useEngine();

    return (
        <div className="w-full h-full relative overflow-hidden" style={{ background: '#020208' }}>
            {/* Gold frame border */}
            <div className="absolute inset-0 pointer-events-none" style={{ border: '1px solid rgba(201,168,76,0.25)', zIndex: 10 }} />
            <div className="absolute inset-[3px] pointer-events-none" style={{ border: '1px solid rgba(201,168,76,0.08)', zIndex: 10 }} />

            {/* Label */}
            <div className="absolute top-3 left-4 z-20 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: isPlaying ? '#C9A84C' : '#3D2F10', boxShadow: isPlaying ? '0 0 6px #C9A84C' : 'none' }} />
                <span className="font-mono text-[0.45rem] tracking-[0.5em] uppercase" style={{ color: '#7A6230' }}>TITANTRON</span>
            </div>

            {/* LIVE badge */}
            {isPlaying && (
                <div className="absolute top-3 right-4 z-20 px-2 py-0.5 flex items-center gap-1.5" style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)' }}>
                    <div className="w-1 h-1 rounded-full bg-[#C9A84C] animate-pulse" />
                    <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase" style={{ color: '#C9A84C' }}>LIVE</span>
                </div>
            )}

            {/* Video or cover art or branding */}
            {currentTrack?.video_url ? (
                <video
                    src={currentTrack.video_url}
                    autoPlay muted loop playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ opacity: 0.8 }}
                />
            ) : currentTrack?.cover_url ? (
                <Image
                    src={currentTrack.cover_url}
                    alt={currentTrack.title}
                    fill
                    className="object-cover"
                    style={{ opacity: 0.75 }}
                    sizes="(max-width: 1024px) 100vw, 60vw"
                />
            ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center select-none">
                        <p
                            className="text-5xl lg:text-6xl uppercase tracking-[0.3em] text-gold"
                            style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600, opacity: 0.15 }}
                        >
                            One Vizion
                        </p>
                        <p className="font-mono text-[0.5rem] tracking-[0.7em] uppercase mt-2" style={{ color: '#3D2F10' }}>
                            Records
                        </p>
                    </div>
                </div>
            )}

            {/* Scanline overlay */}
            <div
                className="absolute inset-0 pointer-events-none z-10"
                style={{
                    backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.12) 2px, rgba(0,0,0,0.12) 4px)',
                }}
            />

            {/* Bottom gradient + track info */}
            <div className="absolute bottom-0 inset-x-0 z-20 px-4 py-3" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)' }}>
                {currentTrack && currentTrack.id !== 'loading' ? (
                    <div>
                        <p
                            className="text-lg truncate"
                            style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500, lineHeight: 1.2 }}
                        >
                            {currentTrack.title}
                        </p>
                        <p className="font-mono text-[0.5rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                            {currentTrack.artist}
                            {currentTrack.bpm ? ` · ${currentTrack.bpm} BPM` : ''}
                        </p>
                    </div>
                ) : (
                    <p className="font-mono text-[0.45rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                        Awaiting signal...
                    </p>
                )}
            </div>

            {/* Corner ornaments */}
            {['top-2 left-2', 'top-2 right-2', 'bottom-2 left-2', 'bottom-2 right-2'].map((pos) => (
                <div key={pos} className={`absolute ${pos} w-3 h-3 z-20 pointer-events-none`} style={{ border: '1px solid rgba(201,168,76,0.4)', borderRadius: '1px' }} />
            ))}
        </div>
    );
}
