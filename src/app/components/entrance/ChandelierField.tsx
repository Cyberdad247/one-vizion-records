"use client";
import { useEngine } from '@/app/context/EngineContext';

interface Mote {
    id: number;
    x: number;
    size: number;
    delay: number;
    duration: number;
    opacity: number;
}

const BASE_DURATION = 6;
const MOTE_COUNT = 50;

/** Deterministic 0..1 value so server and client render the same motes. */
function seeded(i: number, salt: number): number {
    const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
}

const MOTES: Mote[] = Array.from({ length: MOTE_COUNT }, (_, i) => ({
    id: i,
    x: seeded(i, 1) * 100,
    size: 2 + seeded(i, 2) * 3,
    delay: seeded(i, 3) * 5,
    duration: BASE_DURATION + seeded(i, 4) * 3,
    opacity: 0.3 + seeded(i, 5) * 0.5,
}));

export default function ChandelierField() {
    const { bpm } = useEngine();
    const speedMultiplier = Math.max(0.4, 120 / Math.max(bpm, 60));

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {MOTES.map(m => (
                <div
                    key={m.id}
                    className="absolute rounded-full"
                    style={{
                        left: `${m.x}%`,
                        top: 0,
                        width: m.size,
                        height: m.size,
                        opacity: m.opacity,
                        background: `radial-gradient(circle, #FFD275 0%, #C9A84C 60%, transparent 100%)`,
                        animation: `chandelier-fall ${m.duration * speedMultiplier}s ease-in ${m.delay * speedMultiplier}s infinite`,
                        willChange: 'transform, opacity',
                    }}
                />
            ))}
        </div>
    );
}
