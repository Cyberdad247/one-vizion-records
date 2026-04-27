"use client";
import { useEffect, useState } from 'react';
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

export default function ChandelierField() {
    const { bpm } = useEngine();
    const [motes, setMotes] = useState<Mote[]>([]);

    useEffect(() => {
        const generated: Mote[] = Array.from({ length: 50 }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            size: 2 + Math.random() * 3,
            delay: Math.random() * 5,
            duration: BASE_DURATION + Math.random() * 3,
            opacity: 0.3 + Math.random() * 0.5,
        }));
        setMotes(generated);
    }, []);

    const speedMultiplier = Math.max(0.4, 120 / Math.max(bpm, 60));

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {motes.map(m => (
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
