'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getAdminToken } from '@/lib/admin-client';

// Studio: the label's own song generator (ACE Music V1 Flash behind the Bifrost gateway).
// Describe a song, follow it while it renders, preview it, and add it to the catalog.

type Song = {
    id: string;
    state: 'queued' | 'submitting' | 'running' | 'complete' | 'failed' | 'stopped';
    created: string;
    options: { caption: string; lyrics?: string; duration?: number; seed?: number; bpm?: number };
    metadata: { bpm?: number; keyscale?: string; duration?: number; language?: string } | null;
    progress: { stage?: string; current?: number; total?: number } | null;
    seconds: number;
    error: string | null;
    position?: number;
    review?: boolean;
    published: { audio_url: string; cover_url: string | null } | null;
};

const LIVE = new Set(['queued', 'submitting', 'running']);
const STATE_LABEL: Record<Song['state'], string> = {
    queued: 'Waiting', submitting: 'Starting', running: 'Rendering', complete: 'Ready', failed: 'Failed', stopped: 'Stopped',
};
const LANGS = [['', 'Auto'], ['en', 'English'], ['es', 'Spanish'], ['fr', 'French'], ['pt', 'Portuguese'], ['ja', 'Japanese'], ['ko', 'Korean'], ['zh', 'Chinese']];
const TAGS = ['[Intro]', '[Verse]', '[Pre-Chorus]', '[Chorus]', '[Bridge]', '[Outro]'];

const panel: React.CSSProperties = { border: '1px solid rgba(201,168,76,0.35)', background: 'linear-gradient(160deg, rgba(74,10,20,0.55), rgba(18,4,10,0.85))' };
const label = 'block font-mono text-[0.6rem] tracking-[0.3em] uppercase mb-2';
const input = 'w-full px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-[#E8C872]';
const inputStyle: React.CSSProperties = { background: 'rgba(8,2,5,0.8)', border: '1px solid #4a3410', color: '#F5F0E8' };

async function api(path: string, init?: RequestInit) {
    const token = getAdminToken();
    if (!token) throw new Error('Session expired. Sign in again.');
    const res = await fetch(path, { ...init, headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
    return json;
}

export default function StudioTab() {
    const [caption, setCaption] = useState('');
    const [lyrics, setLyrics] = useState('');
    const [duration, setDuration] = useState(120);
    const [bpm, setBpm] = useState('');
    const [keyscale, setKeyscale] = useState('');
    const [language, setLanguage] = useState('');
    const [seed, setSeed] = useState('');
    const [songs, setSongs] = useState<Song[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const lyricsRef = useRef<HTMLTextAreaElement>(null);

    const refresh = useCallback(async () => {
        try {
            const data = await api('/api/admin/studio/songs');
            setSongs(data.songs ?? []);
            setError(null);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not reach the Studio');
        }
    }, []);

    // Poll while anything is rendering; otherwise refresh every 20 s.
    const anyLive = songs.some(s => LIVE.has(s.state));
    useEffect(() => {
        const first = setTimeout(refresh, 0);
        const t = setInterval(refresh, anyLive ? 2000 : 20000);
        return () => { clearTimeout(first); clearInterval(t); };
    }, [refresh, anyLive]);

    const addTag = (tag: string) => {
        const el = lyricsRef.current;
        const at = el?.selectionStart ?? lyrics.length;
        const next = `${lyrics.slice(0, at)}${at && !lyrics.slice(0, at).endsWith('\n') ? '\n' : ''}${tag}\n${lyrics.slice(at)}`;
        setLyrics(next);
        requestAnimationFrame(() => el?.focus());
    };

    const generate = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const num = (v: string) => (v.trim() === '' ? undefined : Number(v));
            const song = await api('/api/admin/studio/songs', {
                method: 'POST',
                body: JSON.stringify({ caption, lyrics: lyrics || undefined, duration, bpm: num(bpm), keyscale: keyscale || undefined, language: language || undefined, seed: num(seed) }),
            });
            setSelected(song.id);
            await refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not start the song');
        } finally {
            setBusy(false);
        }
    };

    const current = songs.find(s => s.id === selected) ?? songs[0] ?? null;

    return (
        <div className="max-w-6xl mx-auto py-10 px-6">
            <div className="mb-8">
                <h2 className="text-4xl uppercase tracking-[0.2em] text-gold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                    Studio
                </h2>
                <p className="font-mono text-xs mt-2" style={{ color: '#B89A5A' }}>
                    Describe a song and the One Vizion engine writes it. Finished songs can go straight into the catalog.
                </p>
            </div>

            {error && (
                <p role="alert" className="mb-6 p-4 font-mono text-xs" style={{ background: 'rgba(139,0,48,0.18)', border: '1px solid rgba(255,107,107,0.4)', color: '#ffb3b3' }}>{error}</p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-8">
                <form onSubmit={generate} className="p-6 space-y-5" style={panel}>
                    <div>
                        <label htmlFor="st-caption" className={label} style={{ color: '#E8C872' }}>The sound</label>
                        <textarea id="st-caption" required maxLength={1000} rows={3} value={caption} onChange={e => setCaption(e.target.value)}
                            placeholder="Cinematic trap anthem, gold brass stabs, 808s, confident male vocal, 140 BPM"
                            className={input} style={inputStyle} />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <label htmlFor="st-lyrics" className={label + ' mb-0'} style={{ color: '#E8C872' }}>Lyrics</label>
                            <div className="flex flex-wrap gap-1">
                                {TAGS.map(t => (
                                    <button key={t} type="button" onClick={() => addTag(t)} className="px-2 py-1 font-mono text-[0.6rem]" style={{ border: '1px solid #4a3410', color: '#C9A84C' }}>{t}</button>
                                ))}
                            </div>
                        </div>
                        <textarea id="st-lyrics" ref={lyricsRef} maxLength={5000} rows={8} value={lyrics} onChange={e => setLyrics(e.target.value)}
                            placeholder={'[Verse]\nEye on the crown…\n\n[Chorus]\nOne Vizion…\n\nLeave empty for an instrumental.'}
                            className={input + ' font-mono'} style={inputStyle} />
                    </div>
                    <div>
                        <label htmlFor="st-len" className={label} style={{ color: '#E8C872' }}>Length · {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, '0')}</label>
                        <input id="st-len" type="range" min={10} max={600} step={5} value={duration} onChange={e => setDuration(Number(e.target.value))} className="w-full accent-[#C9A84C]" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <label htmlFor="st-bpm" className={label} style={{ color: '#B89A5A' }}>BPM</label>
                            <input id="st-bpm" type="number" min={40} max={240} placeholder="Auto" value={bpm} onChange={e => setBpm(e.target.value)} className={input} style={inputStyle} />
                        </div>
                        <div>
                            <label htmlFor="st-key" className={label} style={{ color: '#B89A5A' }}>Key</label>
                            <input id="st-key" type="text" maxLength={24} placeholder="Auto" value={keyscale} onChange={e => setKeyscale(e.target.value)} className={input} style={inputStyle} />
                        </div>
                        <div>
                            <label htmlFor="st-lang" className={label} style={{ color: '#B89A5A' }}>Vocals</label>
                            <select id="st-lang" value={language} onChange={e => setLanguage(e.target.value)} className={input} style={inputStyle}>
                                {LANGS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="st-seed" className={label} style={{ color: '#B89A5A' }}>Seed</label>
                            <input id="st-seed" type="number" min={0} placeholder="Random" value={seed} onChange={e => setSeed(e.target.value)} className={input} style={inputStyle} />
                        </div>
                    </div>
                    <button type="submit" disabled={busy || !caption.trim()} className="w-full py-4 font-mono text-[0.65rem] tracking-[0.45em] uppercase disabled:opacity-40 transition-transform hover:scale-[1.01]"
                        style={{ background: 'linear-gradient(135deg, #8a6a1c, #E8C872 45%, #C9A84C 70%, #8a6a1c)', color: '#1a0508' }}>
                        {busy ? 'Sending to the engine…' : 'Generate'}
                    </button>
                </form>

                <div className="space-y-6">
                    {current ? <SongDetail key={current.id} song={current} onChanged={refresh} /> : (
                        <div className="p-6" style={panel}><p className="font-mono text-xs" style={{ color: '#B89A5A' }}>Your songs appear here while they render.</p></div>
                    )}
                    {songs.length > 0 && (
                        <ul className="divide-y" style={{ ...panel, borderColor: 'rgba(201,168,76,0.25)' }} aria-label="Recent Studio songs">
                            {songs.map(s => (
                                <li key={s.id}>
                                    <button type="button" onClick={() => setSelected(s.id)} aria-current={s.id === current?.id ? 'true' : undefined}
                                        className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[rgba(201,168,76,0.06)]">
                                        <span className="text-sm truncate" style={{ color: s.id === current?.id ? '#E8C872' : '#F5F0E8' }}>{s.options.caption}</span>
                                        <StateChip song={s} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

function StateChip({ song }: { song: Song }) {
    const color = song.state === 'complete' ? '#E8C872' : song.state === 'failed' ? '#ff8080' : LIVE.has(song.state) ? '#f5b8c4' : '#B89A5A';
    return (
        <span className="shrink-0 font-mono text-[0.55rem] tracking-[0.25em] uppercase px-2 py-1" style={{ border: `1px solid ${color}55`, color }}>
            {song.published ? 'In catalog' : STATE_LABEL[song.state]}{song.state === 'queued' && song.position ? ` #${song.position}` : ''}
        </span>
    );
}

function SongDetail({ song, onChanged }: { song: Song; onChanged: () => void }) {
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [title, setTitle] = useState(song.options.caption.split(',')[0].slice(0, 60));
    const [artist, setArtist] = useState('');
    const [roster, setRoster] = useState<string[]>([]);
    const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
    const [working, setWorking] = useState(false);

    useEffect(() => {
        let alive = true;
        fetch('/api/artists', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then((d: { artists?: { name: string }[] } | null) => {
            if (!alive || !d?.artists?.length) return;
            setRoster(d.artists.map(a => a.name));
            setArtist(prev => prev || d.artists![0].name);
        }).catch(() => {});
        return () => { alive = false; };
    }, []);

    // Load the preview once the song has audio. The route needs the admin token, so fetch it as a blob.
    const playable = song.state === 'complete' || song.state === 'stopped';
    useEffect(() => {
        if (!playable) return;
        let url: string | null = null;
        let alive = true;
        const token = getAdminToken();
        fetch(`/api/admin/studio/songs/${song.id}/audio`, { headers: { Authorization: `Bearer ${token ?? ''}` } })
            .then(r => (r.ok ? r.blob() : null))
            .then(b => { if (alive && b) { url = URL.createObjectURL(b); setAudioUrl(url); } })
            .catch(() => {});
        return () => { alive = false; if (url) URL.revokeObjectURL(url); };
    }, [song.id, playable]);

    const stop = async () => {
        setWorking(true);
        try { await api(`/api/admin/studio/songs/${song.id}/stop`, { method: 'POST', body: '{}' }); onChanged(); }
        catch (e) { setNote({ ok: false, text: e instanceof Error ? e.message : 'Could not stop' }); }
        finally { setWorking(false); }
    };
    const publish = async (e: React.FormEvent) => {
        e.preventDefault();
        setWorking(true);
        setNote(null);
        try {
            await api(`/api/admin/studio/songs/${song.id}/publish`, { method: 'POST', body: JSON.stringify({ title, artist, bpm: song.metadata?.bpm ?? song.options.bpm ?? 120 }) });
            setNote({ ok: true, text: `“${title}” is in the catalog for ${artist}. It now plays in the jukebox and the booth.` });
            onChanged();
        } catch (err) {
            setNote({ ok: false, text: err instanceof Error ? err.message : 'Could not add it' });
        } finally {
            setWorking(false);
        }
    };

    const pct = song.progress?.total ? Math.round(((song.progress.current ?? 0) / song.progress.total) * 100) : null;
    const md = song.metadata;

    return (
        <div className="p-6 space-y-4" style={panel}>
            <div className="flex items-start justify-between gap-3">
                <p className="text-lg leading-snug" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8' }}>{song.options.caption}</p>
                <StateChip song={song} />
            </div>
            {md && (
                <p className="font-mono text-[0.65rem] tracking-[0.15em]" style={{ color: '#B89A5A' }}>
                    {[md.bpm && `${md.bpm} BPM`, md.keyscale, md.duration && `${Math.round(md.duration)} s`, md.language, song.options.seed !== undefined && `seed ${song.options.seed}`].filter(Boolean).join(' · ')}
                </p>
            )}
            {song.review && <p className="font-mono text-xs" style={{ color: '#f5b8c4' }}>Flagged for review: the description or lyrics contain a link.</p>}
            {LIVE.has(song.state) && (
                <div>
                    <div className="h-1.5 w-full overflow-hidden" style={{ background: 'rgba(201,168,76,0.15)' }}>
                        <div className="h-full transition-all duration-500" style={{ width: `${pct ?? 8}%`, background: 'linear-gradient(90deg, #8a6a1c, #E8C872)', opacity: pct === null ? 0.7 : 1 }} />
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <p className="font-mono text-[0.6rem]" style={{ color: '#B89A5A' }}>
                            {song.state === 'queued' ? `Waiting for the engine${song.position ? ` · ${song.position} ahead` : ''}` : `${song.progress?.stage ?? 'Writing'}${song.seconds ? ` · ${song.seconds} s of audio` : ''}`}
                        </p>
                        <button type="button" onClick={stop} disabled={working} className="font-mono text-[0.6rem] tracking-[0.3em] uppercase px-3 py-1.5" style={{ border: '1px solid #4a3410', color: '#C9A84C' }}>Stop</button>
                    </div>
                </div>
            )}
            {song.state === 'failed' && <p className="font-mono text-xs" style={{ color: '#ff8080' }}>{song.error ?? 'The engine could not finish this song.'}</p>}
            {playable && (audioUrl ? <audio controls src={audioUrl} className="w-full" /> : <p className="font-mono text-xs" style={{ color: '#B89A5A' }}>Loading preview…</p>)}
            {song.state === 'complete' && !song.published && (
                <form onSubmit={publish} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end pt-2">
                    <div>
                        <label htmlFor="pub-title" className={label} style={{ color: '#B89A5A' }}>Title</label>
                        <input id="pub-title" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} className={input} style={inputStyle} />
                    </div>
                    <div>
                        <label htmlFor="pub-artist" className={label} style={{ color: '#B89A5A' }}>Artist</label>
                        <select id="pub-artist" required value={artist} onChange={e => setArtist(e.target.value)} className={input} style={inputStyle}>
                            {roster.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={working || !artist} className="px-5 py-2.5 font-mono text-[0.6rem] tracking-[0.3em] uppercase disabled:opacity-40" style={{ background: '#C9A84C', color: '#1a0508' }}>
                        Add to catalog
                    </button>
                </form>
            )}
            {song.published && <p className="font-mono text-xs" style={{ color: '#E8C872' }}>In the catalog. <a className="underline" href={song.published.audio_url} target="_blank" rel="noopener noreferrer">Public file ↗</a></p>}
            {note && <p role="status" className="font-mono text-xs" style={{ color: note.ok ? '#E8C872' : '#ff8080' }}>{note.text}</p>}
        </div>
    );
}
