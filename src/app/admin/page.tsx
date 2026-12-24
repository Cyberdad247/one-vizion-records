"use client";
import { parseSunoUrl, sunoEmbedUrl } from '@/lib/suno';
import { LABEL_LINKS } from '@/lib/label-links';

import React, { useState, useEffect, useCallback } from 'react';
import { clearAdminToken, getAdminToken } from '@/lib/admin-client';
import {
    Music, CheckCircle, AlertCircle, LogOut,
    ShieldCheck, Trash2, RefreshCw, Upload, Library, Trophy, SlidersHorizontal, Wand2, UserPlus, Briefcase,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import BoothFrame from '../components/booth/BoothFrame';
import StudioTab from './StudioTab';
import ApplicationsTab from './ApplicationsTab';
import JobsTab from './JobsTab';
import { ARTISTS } from '@/lib/artists';

type Track = {
    id: string;
    title: string;
    artist: string;
    bpm: number;
    audio_url: string;
    cover_url?: string;
    video_url?: string;
    created_at: string;
};

type ScoreRow = {
    user_id: string;
    display_name?: string;
    score: number;
    combo: number;
    perfect: number;
    weighted_score: number;
    track_id?: string;
};

type Tab = 'upload' | 'library' | 'leaderboard' | 'booth' | 'studio' | 'applications' | 'jobs';

// ── Admin API helpers ───────────────────────────────────────────────────────
function getAccessToken(): string {
    const token = getAdminToken();
    if (!token) throw new Error('Session expired. Sign in again.');
    return token;
}

// ── Shared field ────────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="space-y-1.5">
            <label className="font-mono text-[0.45rem] tracking-[0.4em] uppercase block ml-0.5" style={{ color: '#7A6230' }}>
                {label}
            </label>
            {children}
        </div>
    );
}

const INPUT_STYLE: React.CSSProperties = {
    background: 'rgba(0,0,0,0.5)',
    border: '1px solid #3D2F10',
    color: '#F5F0E8',
    fontFamily: 'var(--font-geist-mono, monospace)',
    outline: 'none',
    width: '100%',
    padding: '10px 12px',
    fontSize: '0.75rem',
    transition: 'border-color 0.2s',
};

function GoldInput({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            {...props}
            style={INPUT_STYLE}
            onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
            onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
        />
    );
}

function GoldSelect({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select
            {...props}
            style={{ ...INPUT_STYLE, appearance: 'none' }}
            onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
            onBlur={e => (e.currentTarget.style.borderColor = '#3D2F10')}
        >
            {children}
        </select>
    );
}

// ── Suno import ───────────────────────────────────────────
// Paste a Suno song or playlist link; songs are added to the catalog for the chosen artist.
function SunoImport({ onSuccess }: { onSuccess: (title: string) => void }) {
    const [url, setUrl] = useState('');
    const [artist, setArtist] = useState(ARTISTS[0]?.name ?? '');
    const [bpm, setBpm] = useState(120);
    const [title, setTitle] = useState('');
    const [as, setAs] = useState<'songs' | 'artist' | 'album'>('songs');
    const [name, setName] = useState('');
    const [roster, setRoster] = useState<string[]>(ARTISTS.map(a => a.name));
    const [busy, setBusy] = useState(false);

    // Include artists created from earlier playlist imports.
    useEffect(() => {
        let alive = true;
        fetch('/api/artists', { cache: 'no-store' })
            .then(r => (r.ok ? r.json() : null))
            .then((d: { artists?: { name: string }[] } | null) => {
                if (alive && d?.artists?.length) setRoster(d.artists.map(a => a.name));
            })
            .catch(() => {});
        return () => { alive = false; };
    }, []);
    const preview=parseSunoUrl(url);
    const [choices,setChoices]=useState<string[]>([]);
    async function discover(){
        setBusy(true);setNote(null);
        try {
            const res=await fetch('/api/admin/suno/discover',{headers:{Authorization:'Bearer '+getAccessToken()}});
            if(!res.ok)throw Error();
            const data=await res.json();
            setChoices(data.links);
            if(!data.links.length)throw Error();
        }catch{setNote({ok:false,text:'No public links found. Copy a song or playlist link from Suno and paste it below.'})}
        finally{setBusy(false)}
    }
    const isPlaylist = /suno\.(com|ai)\/playlist\//i.test(url);
    const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

    const run = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setNote(null);
        try {
            const token = getAccessToken();
            const res = await fetch('/api/admin/suno/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ url, artist, bpm, title: title || undefined, as: isPlaylist ? as : 'songs', name: name || undefined }),
            });
            const data = await res.json().catch(() => ({})) as { error?: string; added?: { title: string }[]; skipped?: number; failed?: number; collection?: { kind: string; name: string } | null };
            if (!res.ok) throw new Error(data.error || 'Import failed.');
            const added = data.added ?? [];
            const parts = [`Added ${added.length} song${added.length === 1 ? '' : 's'}`];
            if (data.skipped) parts.push(`${data.skipped} already in the catalog`);
            if (data.failed) parts.push(`${data.failed} could not be saved`);
            if (data.collection) parts.unshift(`${data.collection.kind === 'album' ? 'Album' : 'Artist'} "${data.collection.name}" saved`);
            setNote({ ok: true, text: parts.join(' · ') + (added.length ? `: ${added.map(a => a.title).join(', ')}` : '') });
            if (added.length || data.collection) { setUrl(''); setTitle(''); setName(''); }
            if (added.length) onSuccess(added[0].title);
        } catch (err: unknown) {
            setNote({ ok: false, text: err instanceof Error ? err.message : 'Import failed.' });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={run} className="mb-12 p-5 space-y-4" style={{ border: '1px solid #3D2F10', background: 'rgba(201,168,76,0.03)' }}>
            <h3 className="text-xl uppercase tracking-[0.15em]" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#C9A84C', fontWeight: 600 }}>
                Import from Suno
            </h3>
            <p className="font-mono text-xs" style={{ color: '#7A6230' }}>
                Paste a public Suno song or playlist link (up to 30 songs per playlist). Each playlist can become a new artist or an album. Songs already in the catalog are skipped.
            </p>
            <div className="flex flex-wrap gap-4 text-sm text-[#edcf85]">
                <a href="https://suno.com/me" target="_blank" rel="noreferrer">My Suno ↗</a>
                <a href={LABEL_LINKS.suno} target="_blank" rel="noreferrer">Label profile ↗</a>
                <button type="button" disabled={busy} onClick={discover}>Find public releases</button>
            </div>
            {choices.length>0&&<select className="w-full bg-black text-white p-3" aria-label="Select a public Suno release" value={choices.includes(url)?url:''} onChange={e=>{setUrl(e.target.value);setTitle('')}}>
                <option value="">Choose a link to review</option>
                {choices.map(link=><option key={link} value={link}>{link.slice(17)}</option>)}
            </select>}
            <p className="text-sm text-stone-300">Review the artist and release before importing. Imported songs appear in the public listening room. Never paste account credentials.</p>
            {preview?.kind==='song'&&<iframe key={preview.id} title="Preview Suno song" src={sunoEmbedUrl(preview.id)} className="w-full h-60" allow="encrypted-media"/>}
            {preview?.kind==='playlist'&&<a className="text-gold underline" target="_blank" rel="noreferrer" href={'https://suno.com/playlist/'+preview.id}>Review playlist on Suno ↗</a>}
            <Field label="Suno link">
                <GoldInput required type="url" placeholder="https://suno.com/song/… or /playlist/…" value={url} onChange={e => setUrl(e.target.value)} />
            </Field>
            {isPlaylist && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="This playlist is">
                        <GoldSelect value={as} onChange={e => setAs(e.target.value as 'songs' | 'artist' | 'album')}>
                            <option value="artist">A new artist</option>
                            <option value="album">An album</option>
                            <option value="songs">Just songs</option>
                        </GoldSelect>
                    </Field>
                    {as !== 'songs' && (
                        <Field label={as === 'artist' ? 'Artist name' : 'Album title'}>
                            <GoldInput type="text" maxLength={60} placeholder="Use the playlist's name" value={name} onChange={e => setName(e.target.value)} />
                        </Field>
                    )}
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {!(isPlaylist && as === 'artist') && (
                    <Field label={isPlaylist && as === 'album' ? 'Album artist' : 'Artist'}>
                        <GoldSelect value={artist} onChange={e => setArtist(e.target.value)}>
                            {roster.map(n => <option key={n} value={n}>{n}</option>)}
                        </GoldSelect>
                    </Field>
                )}
                <Field label="BPM">
                    <GoldInput type="number" min={60} max={220} value={bpm} onChange={e => setBpm(parseInt(e.target.value) || 120)} />
                </Field>
                <Field label="Title (single song, optional)">
                    <GoldInput type="text" placeholder="Use Suno's title" value={title} onChange={e => setTitle(e.target.value)} />
                </Field>
            </div>
            {note && (
                <p className="font-mono text-xs" role="status" style={{ color: note.ok ? '#C9A84C' : '#ff6b6b' }}>{note.text}</p>
            )}
            <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 font-mono text-[0.55rem] tracking-[0.4em] uppercase disabled:opacity-40"
                style={{ background: '#C9A84C', color: '#000' }}
            >
                {busy ? 'Importing…' : 'Import'}
            </button>
        </form>
    );
}

// ── Upload Tab ──────────────────────────────────────────────────────────────
function UploadTab({ onSuccess }: { onSuccess: (title: string) => void }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState({
        title: '', artist: 'Vizion Wealth', bpm: 120,
        audio_url: '', cover_url: '', video_url: '',
    });

    const f = (k: string, v: string | number) => setForm(prev => ({ ...prev, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const token = getAccessToken();

            const res = await fetch('/api/admin/tracks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    title: form.title,
                    artist: form.artist,
                    bpm: form.bpm,
                    audio_url: form.audio_url,
                    cover_url: form.cover_url || null,
                    video_url: form.video_url || null,
                }),
            });
            const data = await res.json().catch(() => ({})) as { error?: string };
            if (!res.ok) throw new Error(data.error || 'Could not save track.');
            onSuccess(form.title);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Upload failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-10 px-6">
            <h2
                className="text-3xl uppercase tracking-[0.2em] mb-1"
                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
            >
                New Release
            </h2>
            <p className="font-mono text-[0.45rem] tracking-widest uppercase mb-8" style={{ color: '#7A6230' }}>
                Register a frequency into the vault
            </p>

            {error && (
                <div className="mb-6 flex items-start gap-2 p-4" style={{ background: 'rgba(139,0,48,0.1)', border: '1px solid rgba(139,0,48,0.3)', color: '#ff6b6b' }}>
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <p className="font-mono text-xs">{error}</p>
                </div>
            )}

            <SunoImport onSuccess={onSuccess} />

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Track Title">
                        <GoldInput required type="text" placeholder="Ransom Note" value={form.title} onChange={e => f('title', e.target.value)} />
                    </Field>
                    <Field label="Artist">
                        <GoldSelect value={form.artist} onChange={e => f('artist', e.target.value)}>
                            {ARTISTS.map(a => <option key={a.slug} value={a.name}>{a.name}</option>)}
                        </GoldSelect>
                    </Field>
                    <Field label="BPM">
                        <GoldInput required type="number" min={60} max={220} value={form.bpm}
                            onChange={e => f('bpm', parseInt(e.target.value) || 120)} />
                    </Field>
                </div>

                <div className="space-y-5">
                    <Field label="Audio URL (.mp3 / .wav)">
                        <GoldInput required type="url" placeholder="https://cdn.example.com/track.mp3" value={form.audio_url} onChange={e => f('audio_url', e.target.value)} />
                    </Field>
                    <Field label="Cover Art URL (optional)">
                        <GoldInput type="url" placeholder="https://cdn.example.com/cover.png" value={form.cover_url} onChange={e => f('cover_url', e.target.value)} />
                    </Field>
                    <Field label="Music Video URL (optional)">
                        <GoldInput type="url" placeholder="https://cdn.example.com/video.mp4" value={form.video_url} onChange={e => f('video_url', e.target.value)} />
                    </Field>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 font-mono text-[0.55rem] tracking-[0.5em] uppercase transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 flex items-center justify-center gap-2"
                    style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                >
                    {loading ? <><span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" /> Transmitting...</> : 'Commit to Vault'}
                </button>
            </form>
        </div>
    );
}

// ── Library Tab ─────────────────────────────────────────────────────────────
function LibraryTab() {
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchTracks = useCallback(async () => {
        try {
            const res = await fetch('/api/tracks');
            const data = await res.json().catch(() => ({})) as { tracks?: Track[]; error?: string };
            setTracks(data.tracks || []);
            if (!res.ok) setError(data.error || 'Could not load tracks.');
        } catch {
            setError('Could not load tracks.');
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        let active = true;
        queueMicrotask(() => { if (active) void fetchTracks(); });
        return () => { active = false; };
    }, [fetchTracks]);

    const deleteTrack = async (id: string) => {
        if (!confirm('Delete this track from the vault?')) return;
        setDeleting(id);
        setError(null);
        try {
            const token = getAccessToken();
            const res = await fetch(`/api/admin/tracks?id=${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({})) as { error?: string };
                throw new Error(data.error || 'Could not delete track.');
            }
            setTracks(prev => prev.filter(t => t.id !== id));
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Could not delete track.');
        } finally {
            setDeleting(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: '#3D2F10', borderTopColor: '#C9A84C' }} />
                    <span className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>Scanning vault...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="py-10 px-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2
                        className="text-3xl uppercase tracking-[0.2em] mb-1"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
                    >
                        Track Library
                    </h2>
                    <p className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                        {tracks.length} frequency{tracks.length !== 1 ? 's' : ''} in the vault
                    </p>
                </div>
                <button
                    onClick={() => { setLoading(true); void fetchTracks(); }}
                    className="flex items-center gap-2 px-4 py-2 font-mono text-[0.45rem] tracking-widest uppercase transition-colors"
                    style={{ border: '1px solid #3D2F10', color: '#7A6230' }}
                >
                    <RefreshCw size={10} /> Refresh
                </button>
            </div>

            {error && (
                <div className="mb-4 flex items-start gap-2 p-4" style={{ background: 'rgba(139,0,48,0.1)', border: '1px solid rgba(139,0,48,0.3)', color: '#ff6b6b' }}>
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <p className="font-mono text-xs">{error}</p>
                </div>
            )}

            {tracks.length === 0 ? (
                <div className="text-center py-16" style={{ border: '1px solid #1a0f00' }}>
                    <p className="font-mono text-[0.5rem] tracking-widest uppercase mb-2" style={{ color: '#3D2F10' }}>Vault empty</p>
                    <p className="font-mono text-[0.4rem]" style={{ color: '#1a0f00' }}>Upload your first track to begin</p>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {tracks.map(track => (
                        <div
                            key={track.id}
                            className="flex items-center gap-4 p-4 transition-all"
                            style={{ border: '1px solid #1a0f00', background: 'rgba(0,0,0,0.3)' }}
                        >
                            {/* Cover */}
                            <div className="w-12 h-12 shrink-0 relative overflow-hidden" style={{ border: '1px solid #3D2F10', background: '#0a0a10' }}>
                                {track.cover_url ? (
                                    <Image src={track.cover_url} alt="" fill className="object-cover" sizes="48px" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Music size={16} style={{ color: '#3D2F10' }} />
                                    </div>
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <p
                                    className="text-base truncate"
                                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                >
                                    {track.title}
                                </p>
                                <p className="font-mono text-[0.4rem] truncate" style={{ color: '#7A6230' }}>
                                    {track.artist} · {track.bpm} BPM
                                </p>
                            </div>

                            {/* Badges */}
                            <div className="flex items-center gap-2 shrink-0">
                                {track.video_url && (
                                    <span className="font-mono text-[0.35rem] tracking-widest uppercase px-2 py-0.5" style={{ border: '1px solid #1a0f00', color: '#3D2F10' }}>
                                        VIDEO
                                    </span>
                                )}
                                <span className="font-mono text-[0.35rem] tracking-widest uppercase px-2 py-0.5" style={{ border: '1px solid #1a0f00', color: '#3D2F10' }}>
                                    {new Date(track.created_at).toLocaleDateString()}
                                </span>
                            </div>

                            {/* Delete */}
                            <button
                                onClick={() => deleteTrack(track.id)}
                                disabled={deleting === track.id}
                                className="shrink-0 p-2 transition-colors disabled:opacity-30"
                                style={{ color: '#3D2F10' }}
                                onMouseOver={e => ((e.currentTarget as HTMLElement).style.color = '#ef4444')}
                                onMouseOut={e => ((e.currentTarget as HTMLElement).style.color = '#3D2F10')}
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Booth Tab ─────────────────────────────────────────────
// Developer segment: the live booth with its Developer panel open. Changes preview here;
// "Save to site" stores them through /api/admin/booth-config for every visitor.
function BoothTab() {
    return (
        <div>
            <p className="font-mono text-xs mb-3" style={{ color: '#7A6230' }}>
                Change settings in the Developer panel and play to preview them. Save to site publishes them to the home page booth.
            </p>
            <div style={{ height: '78vh', border: '1px solid #1a0f00' }}>
                <BoothFrame role="admin" title="Rhythm booth developer preview" />
            </div>
        </div>
    );
}

// ── Leaderboard Tab ─────────────────────────────────────────────────────────
function LeaderboardTab() {
    const [scores, setScores] = useState<ScoreRow[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchScores = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/leaderboard?limit=50');
            const data = await res.json();
            setScores(data.leaderboard || []);
        } catch { /* silent */ }
        setLoading(false);
    }, []);

    useEffect(() => {
        let cancelled = false;
        async function load() {
            try {
                const res = await fetch('/api/leaderboard?limit=50');
                const data = await res.json();
                if (!cancelled) setScores(data.leaderboard || []);
            } catch { /* silent */ }
            if (!cancelled) setLoading(false);
        }
        void load();
        return () => { cancelled = true; };
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: '#3D2F10', borderTopColor: '#C9A84C' }} />
            </div>
        );
    }

    return (
        <div className="py-10 px-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2
                        className="text-3xl uppercase tracking-[0.2em] mb-1"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
                    >
                        Billboard Top {scores.length}
                    </h2>
                    <p className="font-mono text-[0.45rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                        Weighted by score · combo · perfect · upvote ratio
                    </p>
                </div>
                <button onClick={fetchScores} className="flex items-center gap-2 px-4 py-2 font-mono text-[0.45rem] tracking-widest uppercase" style={{ border: '1px solid #3D2F10', color: '#7A6230' }}>
                    <RefreshCw size={10} /> Refresh
                </button>
            </div>

            {scores.length === 0 ? (
                <div className="text-center py-16" style={{ border: '1px solid #1a0f00' }}>
                    <p className="font-mono text-[0.5rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>No scores yet</p>
                </div>
            ) : (
                <div>
                    {/* Header */}
                    <div className="grid grid-cols-[2rem_1fr_6rem_5rem_5rem_6rem] gap-3 px-4 pb-3" style={{ borderBottom: '1px solid #1a0f00' }}>
                        {['#', 'Player', 'Score', 'Combo', 'Perfect', 'Weighted'].map(h => (
                            <span key={h} className="font-mono text-[0.4rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>{h}</span>
                        ))}
                    </div>
                    <div className="flex flex-col">
                        {scores.map((row, i) => (
                            <div
                                key={row.user_id + i}
                                className="grid grid-cols-[2rem_1fr_6rem_5rem_5rem_6rem] gap-3 px-4 py-3 transition-all"
                                style={{
                                    background: i < 3 ? 'rgba(201,168,76,0.03)' : 'transparent',
                                    borderBottom: '1px solid #0a0808',
                                }}
                            >
                                <span className="font-mono text-[0.5rem] font-bold" style={{ color: i < 3 ? '#C9A84C' : '#3D2F10' }}>
                                    {i + 1}
                                </span>
                                <span className="font-mono text-[0.5rem] truncate" style={{ color: '#F5F0E8' }}>
                                    {row.display_name || row.user_id.slice(0, 8) + '…'}
                                </span>
                                <span className="font-mono text-[0.5rem] tabular-nums" style={{ color: '#F5F0E8' }}>
                                    {row.score.toLocaleString()}
                                </span>
                                <span className="font-mono text-[0.5rem] tabular-nums" style={{ color: '#06b6d4' }}>
                                    {row.combo}×
                                </span>
                                <span className="font-mono text-[0.5rem] tabular-nums" style={{ color: '#d946ef' }}>
                                    {row.perfect}
                                </span>
                                <span className="font-mono text-[0.5rem] tabular-nums font-bold" style={{ color: '#C9A84C' }}>
                                    {row.weighted_score.toFixed(0)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Main Admin Page ─────────────────────────────────────────────────────────
export default function AdminPage() {
    const [email, setEmail] = useState<string | null>(null);
    const [authChecking, setAuthChecking] = useState(true);
    const [denied, setDenied] = useState(false);
    const [tab, setTab] = useState<Tab>('upload');
    const [successTitle, setSuccessTitle] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        let active = true;
        const token = getAdminToken();
        if (!token) {
            router.replace('/admin/login');
            return;
        }
        (async () => {
            try {
                const res = await fetch('/api/admin/me', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!active) return;
                if (res.ok) {
                    const data = await res.json().catch(() => ({})) as { email?: string };
                    setEmail(data.email ?? null);
                    setDenied(false);
                } else if (res.status === 401) {
                    clearAdminToken();
                    router.replace('/admin/login');
                    return;
                } else {
                    setDenied(true);
                }
            } catch {
                if (active) setDenied(true);
            } finally {
                if (active) setAuthChecking(false);
            }
        })();
        return () => { active = false; };
    }, [router]);

    const handleLogout = () => {
        clearAdminToken();
        router.replace('/admin/login');
    };

    if (authChecking) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--void)' }}>
                <div className="w-8 h-8 border-2 rounded-full animate-spin" style={{ borderColor: '#3D2F10', borderTopColor: '#C9A84C' }} />
            </div>
        );
    }

    if (denied) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--void)' }}>
                <div className="w-full max-w-sm text-center p-8" style={{ border: '1px solid #3D2F10', background: 'rgba(0,0,0,0.5)' }}>
                    <AlertCircle size={20} className="mx-auto mb-4" style={{ color: '#ef4444' }} />
                    <h1
                        className="text-2xl uppercase tracking-[0.2em] mb-2"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}
                    >
                        Access Denied
                    </h1>
                    <p className="font-mono text-[0.5rem] tracking-widest uppercase mb-6" style={{ color: '#7A6230' }}>
                        Admin session could not be verified
                    </p>
                    <button
                        onClick={handleLogout}
                        className="w-full py-3 font-mono text-[0.5rem] tracking-[0.5em] uppercase transition-all hover:scale-[1.01]"
                        style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                    >
                        Sign in again
                    </button>
                    <Link
                        href="/"
                        className="inline-block mt-5 font-mono text-[0.4rem] tracking-[0.4em] uppercase"
                        style={{ color: '#7A6230' }}
                    >
                        ← Return to Venue
                    </Link>
                </div>
            </div>
        );
    }

    type IconComponent = React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
    const TABS: { id: Tab; label: string; Icon: IconComponent }[] = [
        { id: 'upload', label: 'Upload', Icon: Upload as IconComponent },
        { id: 'library', label: 'Library', Icon: Library as IconComponent },
        { id: 'leaderboard', label: 'Billboard', Icon: Trophy as IconComponent },
        { id: 'applications', label: 'Applications', Icon: UserPlus as IconComponent },
        { id: 'jobs', label: 'Job board', Icon: Briefcase as IconComponent },
        { id: 'studio', label: 'Studio', Icon: Wand2 as IconComponent },
        { id: 'booth', label: 'Booth', Icon: SlidersHorizontal as IconComponent },
    ];

    return (
        <div className="min-h-screen" style={{ background: 'var(--void)' }}>

            {/* Top bar */}
            <div
                className="flex items-center justify-between px-6 py-4"
                style={{ borderBottom: '1px solid #1a0f00', background: 'rgba(4,4,8,0.98)' }}
            >
                <Link href="/" className="flex items-center gap-3">
                    <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                    <span
                        className="uppercase tracking-[0.25em] text-sm"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#C9A84C', fontWeight: 600 }}
                    >
                        OVR Admin
                    </span>
                </Link>

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 px-3 py-1.5" style={{ border: '1px solid #1a0f00', background: 'rgba(0,0,0,0.4)' }}>
                        <ShieldCheck size={11} style={{ color: '#C9A84C' }} />
                        <span className="font-mono text-[0.4rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                            {email}
                        </span>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.4rem] tracking-widest uppercase transition-colors"
                        style={{ border: '1px solid #1a0f00', color: '#7A6230' }}
                        onMouseOver={e => { (e.currentTarget as HTMLElement).style.borderColor = '#ef4444'; (e.currentTarget as HTMLElement).style.color = '#ef4444'; }}
                        onMouseOut={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1a0f00'; (e.currentTarget as HTMLElement).style.color = '#7A6230'; }}
                    >
                        <LogOut size={10} /> Logout
                    </button>
                </div>
            </div>

            {/* Tab nav */}
            <div className="flex px-6 pt-6 gap-0" style={{ borderBottom: '1px solid #1a0f00' }}>
                {TABS.map(({ id, label, Icon }) => (
                    <button
                        key={id}
                        onClick={() => { setTab(id); setSuccessTitle(null); }}
                        className="flex items-center gap-2 px-6 py-3 font-mono text-[0.45rem] tracking-[0.4em] uppercase transition-all"
                        style={{
                            borderBottom: tab === id ? '1px solid #C9A84C' : '1px solid transparent',
                            color: tab === id ? '#C9A84C' : '#7A6230',
                            background: tab === id ? 'rgba(201,168,76,0.04)' : 'transparent',
                            marginBottom: '-1px',
                        }}
                    >
                        <Icon size={11} />
                        {label}
                    </button>
                ))}
            </div>

            {/* Success banner */}
            {successTitle && (
                <div className="mx-6 mt-6 flex items-center gap-3 p-4" style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.2)' }}>
                    <CheckCircle size={16} style={{ color: '#C9A84C' }} />
                    <p className="font-mono text-[0.5rem] tracking-widest uppercase" style={{ color: '#C9A84C' }}>
                        &quot;{successTitle}&quot; committed to the vault
                    </p>
                    <button
                        onClick={() => { setSuccessTitle(null); setTab('library'); }}
                        className="ml-auto font-mono text-[0.4rem] tracking-widest uppercase transition-colors"
                        style={{ color: '#7A6230' }}
                    >
                        View Library →
                    </button>
                </div>
            )}

            {/* Tab content */}
            <div className="max-w-4xl mx-auto">
                {tab === 'upload' && <UploadTab onSuccess={(title) => { setSuccessTitle(title); }} />}
                {tab === 'library' && <LibraryTab />}
                {tab === 'leaderboard' && <LeaderboardTab />}
                {tab === 'booth' && <BoothTab />}
                {tab === 'applications' && <ApplicationsTab />}
                {tab === 'jobs' && <JobsTab />}
                {tab === 'studio' && <StudioTab />}
            </div>
        </div>
    );
}
