'use client';

import { useEffect, useRef } from 'react';
import VizionEmblem from './VizionEmblem';

// Page header as a 2D → 3D parallax stage: deco rays (far), gold dust and an arch (middle),
// the emblem (near) and the title (nearest). Pointer movement tilts the layers in 3D and
// scrolling moves them at different speeds. Reduced motion keeps it flat (see globals.css).
export default function ParallaxHero({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
    const ref = useRef<HTMLElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let frame = 0;
        const set = (px: number, py: number) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                el.style.setProperty('--px', px.toFixed(3));
                el.style.setProperty('--py', py.toFixed(3));
                el.style.setProperty('--sy', String(Math.min(600, Math.max(0, window.scrollY))));
            });
        };
        let px = 0, py = 0;
        const onMove = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            px = ((e.clientX - r.left) / r.width) * 2 - 1;
            py = ((e.clientY - r.top) / r.height) * 2 - 1;
            set(px, py);
        };
        const onLeave = () => { px = 0; py = 0; set(0, 0); };
        const onScroll = () => set(px, py);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    return (
        <header ref={ref} className="vz-stage" style={{ padding: '4.5rem 1.5rem 3.5rem' }}>
            <div className="vz-layer vz-rays" style={{ ['--d' as string]: 0.4 }} aria-hidden="true" />
            <div className="vz-layer vz-dust" style={{ ['--d' as string]: 0.8 }} aria-hidden="true" />
            <div className="vz-layer vz-arch" style={{ ['--d' as string]: 1.1 }} aria-hidden="true" />
            <div className="relative max-w-5xl mx-auto text-center" style={{ transformStyle: 'preserve-3d' }}>
                <div className="vz-layer" style={{ position: 'relative', inset: 'auto', ['--d' as string]: 1.6 }}>
                    <VizionEmblem className="vz-emblem-glow mx-auto w-40 md:w-52 h-auto" />
                </div>
                <div className="vz-layer" style={{ position: 'relative', inset: 'auto', pointerEvents: 'auto', ['--d' as string]: 2.2 }}>
                    {eyebrow && (
                        <p className="font-mono text-[0.55rem] tracking-[0.6em] uppercase mt-6 mb-3" style={{ color: '#B89A5A' }}>{eyebrow}</p>
                    )}
                    <h1 className="text-5xl md:text-7xl uppercase tracking-[0.18em] text-gold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600, lineHeight: 1.05 }}>
                        {title}
                    </h1>
                    {children}
                </div>
            </div>
        </header>
    );
}
