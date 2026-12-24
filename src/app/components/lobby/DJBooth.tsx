"use client";
import { usePathname } from 'next/navigation';
import Jukebox from '@/app/components/Jukebox';
import { useEngine } from '@/app/context/EngineContext';

const HIDDEN_ROUTES = ['/', '/login', '/admin'];

export default function DJBooth() {
    const pathname = usePathname();
    const { bpm, isPlaying } = useEngine();

    if (HIDDEN_ROUTES.some(r => pathname.startsWith(r))) return null;

    return (
        <div
            className="dj-booth-rail fixed bottom-0 left-0 right-0 z-50 px-6 py-3"
            style={{ minHeight: '96px' }}
        >
            {/* BPM floor glow */}
            {isPlaying && (
                <div
                    className="absolute inset-x-0 top-0 h-px pointer-events-none"
                    style={{
                        background: 'linear-gradient(90deg, transparent 0%, #C9A84C 30%, #FFD275 50%, #C9A84C 70%, transparent 100%)',
                        opacity: 0.6,
                        animation: `gold-pulse ${(60 / Math.max(bpm, 1)).toFixed(2)}s ease-in-out infinite`,
                    }}
                />
            )}

            {/* EQ bar labels */}
            <div className="absolute top-2 left-6 flex items-center gap-4 pointer-events-none select-none">
                {['LO', 'MID', 'HI'].map(label => (
                    <div key={label} className="flex flex-col items-center gap-0.5">
                        <div className="flex gap-0.5 items-end h-3">
                            {[...Array(4)].map((_, i) => (
                                <div
                                    key={i}
                                    className="w-px rounded-full"
                                    style={{
                                        height: `${(i + 1) * 3}px`,
                                        background: isPlaying ? '#C9A84C' : '#3D2F10',
                                        opacity: isPlaying ? 0.6 + i * 0.1 : 0.3,
                                        transition: 'background 0.3s, opacity 0.3s',
                                    }}
                                />
                            ))}
                        </div>
                        <span className="font-mono text-[0.45rem] tracking-widest" style={{ color: '#B89A5A' }}>
                            {label}
                        </span>
                    </div>
                ))}
            </div>

            {/* Fader rail */}
            <div
                className="absolute left-24 right-24 top-2 h-px pointer-events-none"
                style={{ background: 'linear-gradient(90deg, transparent 0%, #3D2F10 20%, #C9A84C 50%, #3D2F10 80%, transparent 100%)', opacity: 0.3 }}
            />

            {/* Console label */}
            <div className="absolute top-2 right-6 pointer-events-none select-none">
                <span className="font-mono text-[0.45rem] tracking-[0.4em] uppercase" style={{ color: '#3D2F10' }}>
                    OVR · DJ Booth
                </span>
            </div>

            <div className="relative h-full">
                <Jukebox />
            </div>
        </div>
    );
}
