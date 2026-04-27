"use client";
import { useEffect, useRef } from 'react';

// SIR_CONSTANTINE — useGovernor: runtime quality assertions (dev only)
export function useGovernor(label: string) {
    const frameRef = useRef<number>(0);
    const lastTimeRef = useRef<number>(0);
    const lowFpsCount = useRef(0);

    useEffect(() => {
        if (process.env.NODE_ENV !== 'development') return;
        let running = true;

        const checkFrame = (now: number) => {
            if (!running) return;
            const delta = now - lastTimeRef.current;
            lastTimeRef.current = now;
            if (delta > 0 && lastTimeRef.current > 0) {
                const fps = 1000 / delta;
                if (fps < 30) {
                    lowFpsCount.current++;
                    if (lowFpsCount.current > 10) {
                        console.warn(`[SIR_CONSTANTINE] ⚠ ${label}: FPS below 30 (${fps.toFixed(0)}fps) — check render cost`);
                        lowFpsCount.current = 0;
                    }
                } else {
                    lowFpsCount.current = 0;
                }
            }
            frameRef.current = requestAnimationFrame(checkFrame);
        };

        frameRef.current = requestAnimationFrame(checkFrame);
        return () => {
            running = false;
            cancelAnimationFrame(frameRef.current);
        };
    }, [label]);
}

export function assertAudioContext(ctx: AudioContext | null, label: string) {
    if (process.env.NODE_ENV !== 'development') return;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
        console.warn(`[SIR_CONSTANTINE] ⚠ ${label}: AudioContext still suspended after play — browser may have blocked it`);
    }
}
