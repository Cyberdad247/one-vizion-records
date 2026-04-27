"use client";
import { useEngine } from '@/app/context/EngineContext';

interface Props { children: React.ReactNode; }

export default function StageFrame({ children }: Props) {
    const { isPlaying } = useEngine();

    return (
        <div className={`proscenium relative ${isPlaying ? 'playing' : ''}`}>
            <CornerOrnament position="top-left" />
            <CornerOrnament position="top-right" />
            <CornerOrnament position="bottom-left" />
            <CornerOrnament position="bottom-right" />

            <div
                className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10
                            px-4 py-1 font-mono text-[0.5rem] tracking-[0.5em] uppercase"
                style={{ background: '#000', color: '#C9A84C', border: '1px solid #3D2F10' }}
            >
                Main Stage
            </div>

            {children}

            {isPlaying && (
                <div
                    className="absolute inset-0 pointer-events-none z-10"
                    style={{
                        background: 'radial-gradient(ellipse 50% 30% at 50% 0%, rgba(201,168,76,0.07) 0%, transparent 70%)',
                        animation: 'spotlight-sweep 8s ease-in-out infinite',
                    }}
                />
            )}
        </div>
    );
}

type Position = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

function CornerOrnament({ position }: { position: Position }) {
    const isTop = position.startsWith('top');
    const isLeft = position.endsWith('left');

    return (
        <svg
            width="24" height="24" viewBox="0 0 24 24" className="absolute z-10"
            style={{
                top: isTop ? -1 : undefined,
                bottom: !isTop ? -1 : undefined,
                left: isLeft ? -1 : undefined,
                right: !isLeft ? -1 : undefined,
                transform: `rotate(${isTop && isLeft ? 0 : isTop && !isLeft ? 90 : !isTop && isLeft ? 270 : 180}deg)`,
            }}
            fill="none"
        >
            <path d="M0 0 L24 0 L24 4 L4 4 L4 24 L0 24 Z" fill="#C9A84C" />
            <path d="M8 0 L8 8 L0 8" stroke="#7A6230" strokeWidth="0.5" fill="none" />
        </svg>
    );
}
