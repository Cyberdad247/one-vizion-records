"use client";
import { useState } from 'react';
import { setAdminToken } from '@/lib/admin-client';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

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
            router.push('/');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Authentication failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
            style={{ background: '#000' }}
        >
            <div className="fixed pointer-events-none" style={{ top: '20%', left: '-10%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(201,168,76,0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
            <div className="fixed pointer-events-none" style={{ bottom: '20%', right: '-10%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(201,168,76,0.05) 0%, transparent 70%)', filter: 'blur(40px)' }} />

            <motion.div
                className="w-full max-w-md relative"
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
                <div className="gold-shimmer-border" style={{ padding: '1px' }}>
                    <div className="relative p-8 lg:p-10" style={{ background: 'linear-gradient(160deg, #0A0A0F 0%, #0D0810 100%)' }}>
                        <div className="text-center mb-10">
                            <div className="flex items-center gap-3 justify-center mb-5">
                                <div className="h-px w-10" style={{ background: 'linear-gradient(to right, transparent, #C9A84C)' }} />
                                <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                                <div className="h-px w-10" style={{ background: 'linear-gradient(to left, transparent, #C9A84C)' }} />
                            </div>
                            <h1
                                className="text-4xl tracking-[0.2em] uppercase mb-2 text-gold"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                            >
                                The VIP Lounge
                            </h1>
                            <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#B89A5A' }}>
                                Authorized Access Only
                            </p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-6">
                            <div className="space-y-2">
                                <label className="font-mono text-[0.55rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#B89A5A' }}>Identity</label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#B89A5A' }} />
                                    <input
                                        required type="email" value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        className="w-full pl-12 pr-4 py-3.5 outline-none text-sm transition-all"
                                        style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                        placeholder="vizion@one-vizion.com"
                                        onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                        onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="font-mono text-[0.55rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#B89A5A' }}>Cipher</label>
                                <div className="relative group">
                                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#B89A5A' }} />
                                    <input
                                        required type="password" value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        className="w-full pl-12 pr-4 py-3.5 outline-none text-sm transition-all"
                                        style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                        placeholder="••••••••"
                                        onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                        onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                    />
                                </div>
                            </div>

                            {error && (
                                <div className="flex items-start gap-3 p-3" style={{ background: 'rgba(139,0,48,0.1)', border: '1px solid rgba(139,0,48,0.3)', color: '#ff6b6b' }}>
                                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                    <p className="text-xs font-mono">{error}</p>
                                </div>
                            )}

                            <button
                                type="submit" disabled={loading}
                                className="w-full py-4 font-mono text-[0.65rem] tracking-[0.5em] uppercase transition-all duration-300 flex items-center justify-center gap-2 mt-2 hover:scale-[1.01] active:scale-[0.99]"
                                style={{ background: loading ? '#3D2F10' : '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                            >
                                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying</> : 'Open the Doors'}
                            </button>
                        </form>

                        <div className="mt-10 pt-6 text-center" style={{ borderTop: '1px solid #1A1208' }}>
                            <Link href="/" className="font-mono text-[0.55rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]" style={{ color: '#3D2F10' }}>
                                ← Return to the Lobby
                            </Link>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
