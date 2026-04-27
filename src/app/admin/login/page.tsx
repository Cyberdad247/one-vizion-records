"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Lock, LogIn, AlertCircle } from 'lucide-react';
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

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            setError(error.message);
            setLoading(false);
        } else {
            router.push('/admin');
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-8">
            <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl">
                <div className="flex flex-col items-center mb-10">
                    <div className="w-16 h-16 bg-cyan-500/10 rounded-2xl flex items-center justify-center mb-4">
                        <Lock className="text-cyan-400" size={32} />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tighter">VAULT ACCESS</h1>
                    <p className="text-zinc-500 text-sm mt-2">Enter credentials to unlock the DJ Booth.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-400 text-sm">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest ml-1">ADMIN_EMAIL</label>
                        <input
                            required
                            type="email"
                            className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 focus:border-cyan-500 outline-none transition-colors"
                            placeholder="vizion@records.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest ml-1">SECURE_KEY</label>
                        <input
                            required
                            type="password"
                            className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 focus:border-cyan-500 outline-none transition-colors"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-14 bg-cyan-500 text-black font-black rounded-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2 group"
                    >
                        {loading ? (
                            <span className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <LogIn size={20} />
                                AUTHORIZE ACCESS
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <Link href="/" className="text-zinc-600 hover:text-white transition-colors text-xs font-mono uppercase tracking-widest">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
