"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        const { data: { session }, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !session) {
            setError(error?.message ?? 'Sign in failed.');
            setLoading(false);
            return;
        }
        try {
            const res = await fetch('/api/admin/me', {
                headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (!res.ok) {
                await supabase.auth.signOut();
                setError(res.status === 403
                    ? 'This account does not have admin access.'
                    : 'Could not verify admin access. Try again.');
                setLoading(false);
                return;
            }
            router.replace('/admin');
        } catch {
            await supabase.auth.signOut();
            setError('Could not verify admin access. Try again.');
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center p-4"
            style={{ background: 'var(--void)' }}
        >
            {/* Ambient glow */}
            <div
                className="absolute pointer-events-none"
                style={{ top: '15%', left: '50%', transform: 'translateX(-50%)', width: '500px', height: '250px', background: 'radial-gradient(ellipse, rgba(201,168,76,0.05) 0%, transparent 70%)', filter: 'blur(40px)' }}
            />

            <div className="w-full max-w-sm relative">
                <div className="gold-shimmer-border" style={{ padding: '1px' }}>
                    <div className="relative p-8" style={{ background: 'linear-gradient(160deg, #080810 0%, #0a060c 100%)' }}>

                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="flex items-center gap-3 justify-center mb-5">
                                <div className="h-px w-8" style={{ background: 'linear-gradient(to right, transparent, #C9A84C)' }} />
                                <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                                <div className="h-px w-8" style={{ background: 'linear-gradient(to left, transparent, #C9A84C)' }} />
                            </div>
                            <h1
                                className="text-3xl tracking-[0.2em] uppercase mb-1 text-gold"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                            >
                                Vault Access
                            </h1>
                            <p className="font-mono text-[0.45rem] tracking-[0.5em] uppercase" style={{ color: '#7A6230' }}>
                                Admin · One Vizion Records
                            </p>
                        </div>

                        {error && (
                            <div className="flex items-start gap-2 p-3 mb-5" style={{ background: 'rgba(139,0,48,0.1)', border: '1px solid rgba(139,0,48,0.3)', color: '#ff6b6b' }}>
                                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <p className="text-xs font-mono">{error}</p>
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="font-mono text-[0.45rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#7A6230' }}>Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#7A6230' }} />
                                    <input
                                        type="email" required value={email} onChange={e => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-3 py-3 outline-none text-sm"
                                        style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                        placeholder="vizion@one-vizion.com"
                                        onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                        onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="font-mono text-[0.45rem] tracking-[0.4em] uppercase ml-1" style={{ color: '#7A6230' }}>Password</label>
                                <div className="relative">
                                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: '#7A6230' }} />
                                    <input
                                        type="password" required value={password} onChange={e => setPassword(e.target.value)}
                                        className="w-full pl-10 pr-3 py-3 outline-none text-sm"
                                        style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid #3D2F10', color: '#F5F0E8', fontFamily: 'var(--font-geist-mono, monospace)' }}
                                        placeholder="••••••••"
                                        onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                        onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit" disabled={loading}
                                className="w-full py-3.5 font-mono text-[0.55rem] tracking-[0.5em] uppercase transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
                                style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                            >
                                {loading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying</> : 'Authorize Access'}
                            </button>
                        </form>

                        <div className="mt-6 text-center">
                            <Link
                                href="/"
                                className="font-mono text-[0.4rem] tracking-[0.4em] uppercase transition-colors"
                                style={{ color: '#3D2F10' }}
                                onMouseOver={e => ((e.currentTarget as HTMLElement).style.color = '#7A6230')}
                                onMouseOut={e => ((e.currentTarget as HTMLElement).style.color = '#3D2F10')}
                            >
                                ← Return to Venue
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
