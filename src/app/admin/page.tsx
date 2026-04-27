"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Music, Image as ImageIcon, CheckCircle, AlertCircle, LogOut, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Session } from '@supabase/supabase-js';

export default function AdminUpload() {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(false);
    const [authChecking, setAuthChecking] = useState(true);
    const [complete, setComplete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const [formData, setFormData] = useState({
        title: '',
        artist: 'Vizion Wealth',
        bpm: 120,
    });

    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) {
                router.push('/admin/login');
            } else {
                setSession(session);
                setAuthChecking(false);
            }
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session) {
                router.push('/admin/login');
            } else {
                setSession(session);
            }
        });

        return () => subscription.unsubscribe();
    }, [router]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/admin/login');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (!audioFile || !coverFile) {
                throw new Error("Both audio and cover files are required.");
            }

            const audioExt = audioFile.name.split('.').pop();
            const audioPath = `audio/${Date.now()}.${audioExt}`;
            const { error: audioError } = await supabase.storage
                .from('one-vizion-assets')
                .upload(audioPath, audioFile);
            if (audioError) throw audioError;

            const coverExt = coverFile.name.split('.').pop();
            const coverPath = `covers/${Date.now()}.${coverExt}`;
            const { error: coverError } = await supabase.storage
                .from('one-vizion-assets')
                .upload(coverPath, coverFile);
            if (coverError) throw coverError;

            const { data: audioUrlData } = supabase.storage
                .from('one-vizion-assets')
                .getPublicUrl(audioPath);

            const { data: coverUrlData } = supabase.storage
                .from('one-vizion-assets')
                .getPublicUrl(coverPath);

            const { error: dbError } = await supabase
                .from('tracks')
                .insert({
                    title: formData.title,
                    artist: formData.artist,
                    bpm: formData.bpm,
                    audio_url: audioUrlData.publicUrl,
                    cover_url: coverUrlData.publicUrl,
                });

            if (dbError) throw dbError;

            setComplete(true);
        } catch (err: unknown) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    if (authChecking) {
        return (
            <div className="min-h-screen bg-black text-white flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (complete) {
        return (
            <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8">
                <div className="bg-zinc-900 border border-cyan-500/50 rounded-3xl p-12 text-center shadow-[0_0_50px_rgba(6,182,212,0.1)]">
                    <CheckCircle className="w-20 h-20 text-cyan-400 mx-auto mb-6" />
                    <h1 className="text-3xl font-bold mb-4">TRACK TRANSMITTED</h1>
                    <p className="text-zinc-400 mb-8">&quot;{formData.title}&quot; is now embedded in the Jukebox matrix.</p>
                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={() => {
                                setComplete(false);
                                setFormData({ title: '', artist: 'Vizion Wealth', bpm: 120 });
                                setAudioFile(null);
                                setCoverFile(null);
                            }}
                            className="px-6 py-2 rounded-full border border-zinc-700 hover:bg-zinc-800 transition-colors"
                        >
                            Upload Another
                        </button>
                        <Link
                            href="/"
                            className="px-6 py-2 rounded-full bg-cyan-500 text-black font-bold hover:scale-105 transition-transform"
                        >
                            Go to Jukebox
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <div className="flex justify-between items-start mb-12">
                <Link href="/" className="text-zinc-500 hover:text-white transition-colors">← Back to Dashboard</Link>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-zinc-900 border border-zinc-800 rounded-full">
                        <ShieldCheck size={14} className="text-cyan-400" />
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">{session?.user?.email}</span>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="p-2 hover:bg-red-500/10 hover:text-red-400 rounded-full transition-colors"
                        title="Secure Logout"
                    >
                        <LogOut size={20} />
                    </button>
                </div>
            </div>

            <div className="max-w-2xl mx-auto">
                <h1 className="text-4xl font-bold tracking-tighter mb-2">FORGE THE VAULT</h1>
                <p className="text-zinc-400 mb-12">Register new frequencies for One Vizion Records.</p>

                {error && (
                    <div className="mb-8 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-400">
                        <AlertCircle size={20} />
                        <p className="text-sm">{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">
                    {/* Metadata Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Track Title</label>
                            <input
                                required
                                type="text"
                                placeholder="Phoenix Rising"
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 focus:border-cyan-500 outline-none transition-colors"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Artist Authority</label>
                            <select
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 focus:border-cyan-500 outline-none transition-colors appearance-none"
                                value={formData.artist}
                                onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                            >
                                <option value="Vizion Wealth">Vizion Wealth</option>
                                <option value="Breakout Boyz">Breakout Boyz</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Beats Per Minute (BPM)</label>
                            <input
                                required
                                type="number"
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 focus:border-cyan-500 outline-none transition-colors"
                                value={formData.bpm}
                                onChange={(e) => setFormData({ ...formData, bpm: parseInt(e.target.value) || 120 })}
                            />
                        </div>
                    </div>

                    {/* File Uploads */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Audio Frequency (.mp3)</label>
                            <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-zinc-800 rounded-2xl cursor-pointer hover:border-cyan-500 transition-colors group">
                                <Music className="w-8 h-8 text-zinc-600 group-hover:text-cyan-400 mb-2" />
                                <span className="text-xs text-zinc-500 group-hover:text-cyan-200 text-center px-4">
                                    {audioFile ? audioFile.name : "Select Track"}
                                </span>
                                <input
                                    type="file"
                                    accept="audio/mpeg"
                                    className="hidden"
                                    onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                                />
                            </label>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Visual Anchor (.jpg/png)</label>
                            <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-zinc-800 rounded-2xl cursor-pointer hover:border-fuchsia-500 transition-colors group">
                                <ImageIcon className="w-8 h-8 text-zinc-600 group-hover:text-fuchsia-400 mb-2" />
                                <span className="text-xs text-zinc-500 group-hover:text-fuchsia-200 text-center px-4">
                                    {coverFile ? coverFile.name : "Select Cover Art"}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                                />
                            </label>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-14 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-2xl text-black font-black text-lg tracking-tighter hover:scale-[1.02] transition-transform flex items-center justify-center disabled:opacity-50 disabled:grayscale"
                    >
                        {loading ? (
                            <span className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        ) : (
                            "COMMIT TO THE VAULT"
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
