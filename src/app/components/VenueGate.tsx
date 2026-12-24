"use client";
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { getAdminToken, setAdminToken } from '@/lib/admin-client';

export default function VenueGate() {
    const [visible, setVisible] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Silently auto-dismiss if an admin session already exists
    useEffect(() => {
        let current = true;
        queueMicrotask(() => {
            if (!current) return;
            if (getAdminToken()) setVisible(false);
        });
        return () => { current = false; };
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json().catch(() => ({})) as { token?: string; error?: string };
            if (!res.ok || !data.token) throw new Error(data.error || 'Authentication failed.');
            setAdminToken(data.token);
            setVisible(false);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Authentication failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    className="fixed inset-0 z-[200] flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.96)', backdropFilter: 'blur(20px)' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.6 } }}
                >
                    {/* Ambient glow */}
                    <div className="absolute pointer-events-none" style={{ top: '15%', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '300px', background: 'radial-gradient(ellipse, rgba(201,168,76,0.06) 0%, transparent 70%)', filter: 'blur(40px)' }} />

                    <motion.div
                        className="w-full max-w-sm relative max-h-[92dvh] overflow-y-auto"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Gold border frame */}
                        <div className="gold-shimmer-border" style={{ padding: '1px' }}>
                            <div className="relative p-8 lg:p-10" style={{ background: 'linear-gradient(160deg, #080810 0%, #0a060c 100%)' }}>

                                {/* Header */}
                                <div className="text-center mb-8">
                                    <div className="flex items-center gap-3 justify-center mb-5">
                                        <div className="h-px w-10" style={{ background: 'linear-gradient(to right, transparent, #C9A84C)' }} />
                                        <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                                        <div className="h-px w-10" style={{ background: 'linear-gradient(to left, transparent, #C9A84C)' }} />
                                    </div>
                                    <h1
                                        className="text-4xl tracking-[0.2em] uppercase mb-1 text-gold"
                                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                                    >
                                        One Vizion Records
                                    </h1>
                                    <p className="font-mono text-[0.5rem] tracking-[0.5em] uppercase" style={{ color: '#7A6230' }}>
                                        Music · Artists · Live
                                    </p>
                                </div>

                                <nav className="grid gap-3 text-center" aria-label="Enter One Vizion">
                                    <Link className="rounded-full bg-[#edcf85] py-3 font-semibold text-black" href="/listen">▶ Listen now</Link>
                                    <a href="/booth/index.html?city=1" className="rounded-full border border-[#edcf85] text-[#edcf85] py-3">Vizionville · Radio &amp; parties</a>
                                    <Link className="text-[#edcf85] py-2" href="/inside">Explore the label</Link>
                                    <Link className="text-white py-2" href="/members">Members entrance</Link>
                                </nav>
                                <details className="mt-4"><summary className="cursor-pointer text-sm text-stone-400">Staff sign-in</summary>
                                <form onSubmit={handleLogin} className="space-y-5">
                                    <div className="space-y-1.5">
                                        <label className="font-mono text-[0.5rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#7A6230' }}>Identity</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#7A6230' }} />
                                            <input
                                                type="email" required value={email}
                                                onChange={e => setEmail(e.target.value)}
                                                className="w-full pl-10 pr-3 py-3 outline-none text-sm transition-all"
                                                style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                                placeholder="vizion@one-vizion.com"
                                                onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                                onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="font-mono text-[0.5rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#7A6230' }}>Cipher</label>
                                        <div className="relative">
                                            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#7A6230' }} />
                                            <input
                                                type="password" required value={password}
                                                onChange={e => setPassword(e.target.value)}
                                                className="w-full pl-10 pr-3 py-3 outline-none text-sm transition-all"
                                                style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                                placeholder="••••••••"
                                                onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                                onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                            />
                                        </div>
                                    </div>

                                    {error && (
                                        <div className="flex items-start gap-2 p-3" style={{ background: 'rgba(139,0,48,0.1)', border: '1px solid rgba(139,0,48,0.3)', color: '#ff6b6b' }}>
                                            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                            <p className="text-xs font-mono">{error}</p>
                                        </div>
                                    )}

                                    <button
                                        type="submit" disabled={loading}
                                        className="w-full py-3.5 font-mono text-[0.6rem] tracking-[0.5em] uppercase transition-all duration-300 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                                        style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                                    >
                                        {loading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying</> : 'Open the Doors'}
                                    </button>
                                </form></details>

                                {/* Divider */}
                                <div className="my-5 flex items-center gap-3">
                                    <div className="flex-1 h-px" style={{ background: '#1A1208' }} />
                                    <span className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>or</span>
                                    <div className="flex-1 h-px" style={{ background: '#1A1208' }} />
                                </div>

                                {/* Guest entry */}
                                <button
                                    onClick={() => setVisible(false)}
                                    className="w-full py-3 font-mono text-[0.55rem] tracking-[0.4em] uppercase transition-all duration-300 hover:scale-[1.01]"
                                    style={{ background: 'transparent', border: '1px solid #3D2F10', color: '#edcf85' }}
                                >
                                    Play the rhythm game
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
