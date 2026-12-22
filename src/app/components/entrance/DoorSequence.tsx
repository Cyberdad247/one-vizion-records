"use client";
import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

const noopSubscribe = () => () => {};

export default function DoorSequence() {
    // false on the server and during hydration, true on the client after mount.
    const path=usePathname();
    const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
    const [phase, setPhase] = useState<'closed' | 'opening' | 'done'>(() => {
        if (typeof window !== 'undefined' && sessionStorage.getItem('ovr_entered')) return 'done';
        return 'closed';
    });

    const skip = useCallback(() => {
        setPhase('done');
        sessionStorage.setItem('ovr_entered', 'true');
    }, []);

    useEffect(() => {
        if (!mounted || sessionStorage.getItem('ovr_entered')) return;
        const t1 = setTimeout(() => setPhase('opening'), 800);
        const t2 = setTimeout(() => {
            setPhase('done');
            sessionStorage.setItem('ovr_entered', 'true');
        }, 2400);
        return () => { clearTimeout(t1); clearTimeout(t2); };
    }, [mounted]);

    if (path!=="/" || !mounted || phase === 'done') return null;

    return (
        <AnimatePresence>
            {(phase === 'closed' || phase === 'opening') && (
                <motion.div
                    className="fixed inset-0 z-[9999] flex"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: 'easeInOut' }}
                    style={{ perspective: '1200px', cursor: 'pointer' }}
                    onClick={skip}
                >
                    <motion.div
                        className="relative w-1/2 h-full overflow-hidden"
                        style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
                        animate={phase === 'opening' ? { rotateY: -110 } : { rotateY: 0 }}
                        transition={{ duration: 1.6, ease: [0.76, 0, 0.24, 1], delay: 0.05 }}
                    >
                        <DoorPanel side="left" />
                    </motion.div>
                    <motion.div
                        className="relative w-1/2 h-full overflow-hidden"
                        style={{ transformOrigin: 'right center', transformStyle: 'preserve-3d' }}
                        animate={phase === 'opening' ? { rotateY: 110 } : { rotateY: 0 }}
                        transition={{ duration: 1.6, ease: [0.76, 0, 0.24, 1], delay: 0.05 }}
                    >
                        <DoorPanel side="right" />
                    </motion.div>

                    {/* Center logo */}
                    <motion.div
                        className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
                        animate={phase === 'opening' ? { opacity: 0, scale: 1.06 } : { opacity: 1, scale: 1 }}
                        transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
                    >
                        <div className="text-center select-none">
                            <div className="flex items-center gap-4 mb-4 justify-center">
                                <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#C9A84C]" />
                                <span className="text-[#C9A84C] text-xs font-mono tracking-[0.5em]">⬡</span>
                                <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#C9A84C]" />
                            </div>
                            <h1
                                className="text-5xl md:text-7xl tracking-[0.25em] uppercase"
                                style={{
                                    fontFamily: 'var(--font-cormorant, Georgia, serif)',
                                    color: '#C9A84C',
                                    fontWeight: 600,
                                    textShadow: '0 0 60px rgba(201,168,76,0.4)',
                                }}
                            >
                                OVR
                            </h1>
                            <p className="text-[#7A6230] font-mono text-[0.6rem] tracking-[0.5em] mt-3 uppercase">
                                One Vizion Records
                            </p>
                            {/* Click hint */}
                            <p className="text-[#3D2F10] font-mono text-[0.45rem] tracking-[0.4em] mt-8 uppercase animate-pulse">
                                Click to enter
                            </p>
                        </div>
                    </motion.div>

                    <motion.div
                        className="absolute inset-0 pointer-events-none z-0"
                        animate={phase === 'opening' ? { opacity: 0.15 } : { opacity: 0 }}
                        transition={{ duration: 1.2, ease: 'easeOut', delay: 0.6 }}
                        style={{ background: 'radial-gradient(ellipse 60% 60% at 50% 50%, #C9A84C 0%, transparent 70%)' }}
                    />
                </motion.div>
            )}
        </AnimatePresence>
    );
}

function DoorPanel({ side }: { side: 'left' | 'right' }) {
    return (
        <div
            className="w-full h-full"
            style={{
                background: 'linear-gradient(180deg, #0A0A0F 0%, #0D0810 40%, #080508 100%)',
                borderRight: side === 'left' ? '1px solid #3D2F10' : undefined,
                borderLeft: side === 'right' ? '1px solid #3D2F10' : undefined,
            }}
        >
            <div
                className="absolute top-0 bottom-0"
                style={{
                    width: '2px',
                    background: 'linear-gradient(180deg, transparent 0%, #C9A84C 20%, #C9A84C 80%, transparent 100%)',
                    [side === 'left' ? 'right' : 'left']: '10%',
                    opacity: 0.5,
                }}
            />
            {[0.2, 0.5, 0.8].map(pos => (
                <div
                    key={pos}
                    className="absolute left-0 right-0 h-px"
                    style={{
                        top: `${pos * 100}%`,
                        background: 'linear-gradient(90deg, transparent 0%, #3D2F10 30%, #C9A84C 50%, #3D2F10 70%, transparent 100%)',
                        opacity: 0.4,
                    }}
                />
            ))}
            <div className="absolute inset-4 border opacity-10" style={{ borderColor: '#C9A84C' }} />
        </div>
    );
}
