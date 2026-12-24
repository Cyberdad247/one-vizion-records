"use client";
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Headphones, Mic2, ChevronDown } from 'lucide-react';
import { useMode } from '../../context/ModeContext';

export default function ModeWidget() {
    const { mode, setMode } = useMode();
    const [open, setOpen] = useState(false);

    return (
        <div className="fixed top-4 left-4 z-50">
            <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-2 px-3 py-2 transition-all duration-200 hover:scale-[1.02]"
                style={{
                    background: 'rgba(0,0,0,0.85)',
                    border: mode === 'artist' ? '1px solid rgba(217,70,239,0.4)' : '1px solid rgba(201,168,76,0.3)',
                    backdropFilter: 'blur(12px)',
                }}
            >
                {mode === 'player'
                    ? <Headphones size={12} style={{ color: '#C9A84C' }} />
                    : <Mic2 size={12} style={{ color: '#D946EF' }} />
                }
                <span className="font-mono text-[0.5rem] tracking-[0.4em] uppercase" style={{ color: mode === 'player' ? '#C9A84C' : '#D946EF' }}>
                    {mode === 'player' ? 'Player' : 'Artist'}
                </span>
                <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown size={10} style={{ color: mode === 'player' ? '#B89A5A' : '#7B1F9E' }} />
                </motion.div>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -6, scaleY: 0.9 }}
                        animate={{ opacity: 1, y: 0, scaleY: 1 }}
                        exit={{ opacity: 0, y: -6, scaleY: 0.9 }}
                        transition={{ duration: 0.18 }}
                        className="mt-1 overflow-hidden"
                        style={{
                            background: 'rgba(0,0,0,0.92)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            backdropFilter: 'blur(16px)',
                            transformOrigin: 'top',
                        }}
                    >
                        {(['player', 'artist'] as const).map(m => (
                            <button
                                key={m}
                                onClick={() => { setMode(m); setOpen(false); }}
                                className="w-full flex items-center gap-3 px-4 py-3 transition-all hover:bg-white/5"
                                style={{ borderBottom: m === 'player' ? '1px solid rgba(255,255,255,0.05)' : 'none' }}
                            >
                                {m === 'player'
                                    ? <Headphones size={12} style={{ color: mode === 'player' ? '#C9A84C' : '#3D2F10' }} />
                                    : <Mic2 size={12} style={{ color: mode === 'artist' ? '#D946EF' : '#3D2F10' }} />
                                }
                                <div className="text-left">
                                    <p className="font-mono text-[0.5rem] tracking-[0.4em] uppercase" style={{ color: mode === m ? (m === 'player' ? '#C9A84C' : '#D946EF') : '#B89A5A' }}>
                                        {m === 'player' ? 'Player Mode' : 'Artist Mode'}
                                    </p>
                                    <p className="font-mono text-[0.4rem] tracking-wider" style={{ color: '#3D2F10' }}>
                                        {m === 'player' ? 'Rhythm · Stage · Jukebox' : 'Upload · Catalog · Studio'}
                                    </p>
                                </div>
                                {mode === m && (
                                    <div className="ml-auto w-1 h-1 rounded-full" style={{ background: m === 'player' ? '#C9A84C' : '#D946EF' }} />
                                )}
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
