"use client";
import Link from 'next/link';
import { Upload, BookOpen } from 'lucide-react';
import { useMode } from '../../context/ModeContext';
import RhythmEngine from '../RhythmEngine';

function ArtistPanel() {
    return (
        <div
            className="h-full flex flex-col items-center justify-center gap-6 p-8"
            style={{ background: 'linear-gradient(180deg, #0a0010 0%, #000000 100%)' }}
        >
            <div className="text-center">
                <div className="flex items-center gap-3 justify-center mb-4">
                    <div className="h-px w-8" style={{ background: 'rgba(217,70,239,0.4)' }} />
                    <span className="font-mono text-[0.5rem] tracking-[0.5em] uppercase" style={{ color: '#7B1F9E' }}>Artist Studio</span>
                    <div className="h-px w-8" style={{ background: 'rgba(217,70,239,0.4)' }} />
                </div>
                <h2
                    className="text-4xl uppercase tracking-widest mb-2"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 700, fontStyle: 'italic', background: 'linear-gradient(135deg, #D946EF, #DC2626)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
                >
                    The Studio
                </h2>
                <p className="font-mono text-[0.48rem] tracking-widest uppercase mb-8" style={{ color: '#7B1F9E' }}>
                    Forge new frequencies
                </p>
            </div>

            <div className="flex flex-col gap-3 w-full max-w-xs">
                <Link
                    href="/admin"
                    className="w-full py-3.5 flex items-center justify-center gap-3 font-mono text-[0.6rem] tracking-[0.4em] uppercase transition-all hover:scale-[1.02] active:scale-[0.98]"
                    style={{ background: 'linear-gradient(135deg, #D946EF, #DC2626)', color: '#fff' }}
                >
                    <Upload size={12} />
                    Upload Track
                </Link>
                <Link
                    href="/catalog"
                    className="w-full py-3.5 flex items-center justify-center gap-3 font-mono text-[0.6rem] tracking-[0.4em] uppercase transition-all hover:scale-[1.02] active:scale-[0.98]"
                    style={{ background: 'transparent', color: '#D946EF', border: '1px solid rgba(217,70,239,0.3)' }}
                >
                    <BookOpen size={12} />
                    Browse Vault
                </Link>
            </div>

            {/* Decorative hex */}
            <div className="mt-4 opacity-10">
                <div className="w-16 h-16 rounded-full" style={{ border: '1px solid #D946EF', boxShadow: '0 0 20px rgba(217,70,239,0.3)' }} />
            </div>
        </div>
    );
}

export default function ModePanel() {
    const { mode } = useMode();

    if (mode === 'artist') {
        return (
            <div className="h-full overflow-auto" style={{ borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
                <ArtistPanel />
            </div>
        );
    }

    return (
        <div className="h-full relative overflow-hidden" style={{ borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
            <RhythmEngine />
        </div>
    );
}
