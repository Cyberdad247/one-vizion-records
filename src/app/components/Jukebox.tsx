"use client";
import { useState, useEffect, useRef, useMemo } from 'react';
import { useEngine } from '../context/EngineContext';
import WaveformVisualizer from './WaveformVisualizer';
import { Play, Pause, SkipBack, SkipForward, Volume2, ListMusic, X } from 'lucide-react';
import Image from 'next/image';

type Track = {
    id: string;
    title: string;
    artist: string;
    cover_url?: string | null;
    audio_url: string;
    duration?: string;
    bpm?: number;
};

const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function Jukebox({ compact = false }: { compact?: boolean }) {
    const [tracks, setTracks] = useState<Track[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [isPlayingLocal, setIsPlayingLocal] = useState(false);
    const [isLibraryOpen, setIsLibraryOpen] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [volume, setVolume] = useState(1);
    const [showVolume, setShowVolume] = useState(false);
    const { setIsPlaying, setBpm, setCurrentTrack } = useEngine();
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const isPlayingRef = useRef(false);
    const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
    const [requestedTrackId, setRequestedTrackId] = useState<string | null>(null);

    useEffect(() => { isPlayingRef.current = isPlayingLocal; }, [isPlayingLocal]);
    useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume]);

    // Deep link support: /?play=<trackId> and the spotlight search event.
    useEffect(() => {
        const fromUrl = new URLSearchParams(window.location.search).get('play');
        if (fromUrl) setRequestedTrackId(fromUrl);
        const onPlayRequest = (event: Event) => {
            const id = (event as CustomEvent<string>).detail;
            if (id) setRequestedTrackId(id);
        };
        window.addEventListener('ovr:play', onPlayRequest);
        return () => window.removeEventListener('ovr:play', onPlayRequest);
    }, []);

    useEffect(() => {
        if (!requestedTrackId || tracks.length === 0) return;
        const index = tracks.findIndex(track => track.id === requestedTrackId);
        if (index >= 0) {
            setCurrentIdx(index);
            setIsLibraryOpen(false);
            setIsPlayingLocal(false);
            setIsPlaying(false);
            setProgress(0);
            setCurrentTime(0);
        }
        setRequestedTrackId(null);
    }, [requestedTrackId, tracks, setIsPlaying]);

    useEffect(() => {
        const fetchTracks = async () => {
            try {
                const res = await fetch('/api/tracks');
                const data = await res.json().catch(() => ({})) as { tracks?: Track[]; error?: string };
                if (res.ok && data.tracks && data.tracks.length > 0) {
                    setTracks(data.tracks);
                } else {
                    throw new Error(data.error || 'No tracks found');
                }
            } catch (err) {
                console.warn('Track sync failed, using fallback:', err);
                setTracks([
                    {
                        id: 'dev-1',
                        title: 'Ransom Note',
                        artist: 'The Gilded Fuse · Sovereign Strike',
                        audio_url: 'https://v-o-h-audio.pages.dev/tracks/track-1.mp3',
                        cover_url: '/covers/ransom-note.png',
                        bpm: 128,
                    },
                    {
                        id: 'dev-2',
                        title: 'Neon Pulse (Tech Mix)',
                        artist: 'Digital Drift',
                        audio_url: 'https://v-o-h-audio.pages.dev/tracks/track-2.mp3',
                        cover_url: 'https://images.unsplash.com/photo-1557672172-298e090bd0f1?q=80&w=200&auto=format&fit=crop',
                        bpm: 140,
                    },
                ]);
            }
        };
        fetchTracks();
    }, []);

    const current = useMemo(
        () => tracks[currentIdx] || { id: 'loading', title: 'Loading...', artist: '...', cover_url: '', audio_url: '', bpm: 120 },
        [tracks, currentIdx]
    );

    useEffect(() => {
        setBpm(current?.bpm ?? 120);
        if (current.id !== 'loading') setCurrentTrack(current);
    }, [current, setBpm, setCurrentTrack]);

    useEffect(() => {
        if (!audioRef.current || !current.audio_url) return;
        audioRef.current.pause();
        audioRef.current.src = current.audio_url;
        audioRef.current.load();
        setProgress(0);
        setCurrentTime(0);
        if (isPlayingRef.current) {
            audioRef.current.play().catch(e => console.warn('Auto-advance failed:', e));
        }
    }, [current.audio_url]);

    useEffect(() => { return () => { audioCtxRef.current?.close(); }; }, []);

    const initAudioContext = () => {
        if (audioCtxRef.current || !audioRef.current) return;
        const AudioContextClass =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioContextClass();
        const source = ctx.createMediaElementSource(audioRef.current);
        const node = ctx.createAnalyser();
        node.fftSize = 256;
        source.connect(node);
        node.connect(ctx.destination);
        audioCtxRef.current = ctx;
        setAnalyser(node);
    };

    const handleTimeUpdate = () => {
        if (!audioRef.current) return;
        const { currentTime: ct, duration } = audioRef.current;
        if (duration > 0) { setProgress(ct / duration); setCurrentTime(ct); }
    };

    const togglePlay = () => {
        if (!audioRef.current) return;
        initAudioContext();
        if (audioCtxRef.current?.state === 'suspended') audioCtxRef.current.resume();
        const next = !isPlayingLocal;
        if (isPlayingLocal) { audioRef.current.pause(); } else { audioRef.current.play().catch(e => console.warn('Playback blocked:', e)); }
        setIsPlayingLocal(next);
        setIsPlaying(next);
    };

    const nextTrack = () => { setCurrentIdx(prev => (prev + 1) % tracks.length); setIsPlayingLocal(false); setIsPlaying(false); setProgress(0); setCurrentTime(0); };
    const prevTrack = () => { setCurrentIdx(prev => (prev - 1 + tracks.length) % tracks.length); setIsPlayingLocal(false); setIsPlaying(false); setProgress(0); setCurrentTime(0); };
    const selectTrack = (index: number) => { setCurrentIdx(index); setIsLibraryOpen(false); setIsPlayingLocal(false); setIsPlaying(false); setProgress(0); setCurrentTime(0); };

    if (!current) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">INITIALIZING_SYNC...</span>
                </div>
            </div>
        );
    }

    // ── Compact / strip mode ─────────────────────────────────────────────────
    if (compact) {
        return (
            <div
                className="w-full h-full flex items-center gap-3 px-4 relative overflow-hidden"
                style={{
                    background: 'linear-gradient(90deg, #040408 0%, #060610 50%, #040408 100%)',
                    borderTop: '1px solid #3D2F10',
                }}
            >
                {/* BPM pulse line */}
                {isPlayingLocal && (
                    <div
                        className="absolute inset-x-0 top-0 h-px pointer-events-none"
                        style={{
                            background: 'linear-gradient(90deg, transparent 0%, #C9A84C 30%, #FFD275 50%, #C9A84C 70%, transparent 100%)',
                            opacity: 0.5,
                            animation: `gold-pulse ${(60 / Math.max(current.bpm ?? 120, 1)).toFixed(2)}s ease-in-out infinite`,
                        }}
                    />
                )}

                {/* Cover */}
                <div className="shrink-0 w-12 h-12 relative overflow-hidden" style={{ border: '1px solid rgba(201,168,76,0.2)' }}>
                    {current.cover_url ? (
                        <Image src={current.cover_url} alt="" fill className="object-cover" sizes="48px" />
                    ) : (
                        <div className="w-full h-full" style={{ background: '#0a0a14' }} />
                    )}
                </div>

                {/* Track info */}
                <div className="flex-1 min-w-0">
                    <p
                        className="text-sm truncate leading-tight"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                    >
                        {current.id !== 'loading' ? current.title : 'Loading...'}
                    </p>
                    <p className="font-mono text-[0.4rem] tracking-widest uppercase truncate" style={{ color: '#7A6230' }}>
                        {current.id !== 'loading' ? current.artist : '···'}
                    </p>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2 shrink-0">
                    <button onClick={prevTrack} className="transition-colors" style={{ color: '#7A6230' }}>
                        <SkipBack size={14} />
                    </button>
                    <button
                        onClick={togglePlay}
                        className="w-8 h-8 flex items-center justify-center rounded-full transition-all"
                        style={{ background: '#C9A84C', color: '#000' }}
                    >
                        {isPlayingLocal ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                    </button>
                    <button onClick={nextTrack} className="transition-colors" style={{ color: '#7A6230' }}>
                        <SkipForward size={14} />
                    </button>
                </div>

                {/* Progress + time */}
                <div className="flex items-center gap-2 flex-1 min-w-0 max-w-[180px]">
                    <span className="font-mono text-[0.4rem] text-zinc-600 shrink-0">{formatTime(currentTime)}</span>
                    <div className="flex-1 h-[2px] bg-white/5 rounded-full overflow-hidden">
                        <div
                            className="h-full transition-all duration-100"
                            style={{
                                width: `${progress * 100}%`,
                                background: 'linear-gradient(90deg, #C9A84C, #FFD275)',
                                boxShadow: '0 0 6px rgba(201,168,76,0.6)',
                            }}
                        />
                    </div>
                </div>

                {/* BPM */}
                <div className="shrink-0 px-2 py-0.5" style={{ border: '1px solid rgba(201,168,76,0.15)' }}>
                    <span className="font-mono text-[0.4rem] tracking-widest uppercase" style={{ color: '#7A6230' }}>
                        {current.bpm ?? 120} BPM
                    </span>
                </div>

                {/* Library toggle */}
                <button
                    onClick={() => setIsLibraryOpen(v => !v)}
                    className="shrink-0 transition-colors"
                    style={{ color: isLibraryOpen ? '#C9A84C' : '#7A6230' }}
                >
                    <ListMusic size={14} />
                </button>

                {/* Volume */}
                <div className="relative shrink-0">
                    <button onClick={() => setShowVolume(v => !v)} style={{ color: '#7A6230' }}>
                        <Volume2 size={14} />
                    </button>
                    {showVolume && (
                        <div className="absolute bottom-10 right-0 p-3 flex flex-col items-center gap-2 z-20" style={{ background: 'rgba(4,4,8,0.98)', border: '1px solid #3D2F10' }}>
                            <input
                                type="range" min={0} max={1} step={0.05} value={volume}
                                onChange={e => setVolume(Number(e.target.value))}
                                className="cursor-pointer"
                                style={{ writingMode: 'vertical-lr', direction: 'rtl', height: '70px', width: '16px', accentColor: '#C9A84C' }}
                            />
                            <span className="text-[9px] font-mono" style={{ color: '#7A6230' }}>{Math.round(volume * 100)}%</span>
                        </div>
                    )}
                </div>

                {/* Track library panel */}
                {isLibraryOpen && (
                    <div className="absolute bottom-full left-0 right-0 z-30 p-4 flex flex-col gap-2" style={{ background: 'rgba(4,4,8,0.99)', border: '1px solid #3D2F10', borderBottom: 'none', maxHeight: '240px', overflowY: 'auto' }}>
                        <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-[0.4rem] tracking-[0.3em] uppercase" style={{ color: '#7A6230' }}>Track Archive</span>
                            <button onClick={() => setIsLibraryOpen(false)} style={{ color: '#7A6230' }}><X size={12} /></button>
                        </div>
                        {tracks.map((track, i) => (
                            <button
                                key={track.id}
                                onClick={() => selectTrack(i)}
                                className="flex items-center gap-3 p-2 text-left transition-all"
                                style={{
                                    background: currentIdx === i ? 'rgba(201,168,76,0.08)' : 'transparent',
                                    border: `1px solid ${currentIdx === i ? 'rgba(201,168,76,0.2)' : 'transparent'}`,
                                }}
                            >
                                <div className="w-8 h-8 relative shrink-0 overflow-hidden" style={{ border: '1px solid rgba(201,168,76,0.1)' }}>
                                    {track.cover_url && <Image src={track.cover_url} alt="" fill className="object-cover" sizes="32px" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs truncate" style={{ color: currentIdx === i ? '#C9A84C' : '#F5F0E8' }}>{track.title}</p>
                                    <p className="font-mono text-[0.4rem] truncate" style={{ color: '#7A6230' }}>{track.artist}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                <audio ref={audioRef} crossOrigin="anonymous" onTimeUpdate={handleTimeUpdate} onEnded={nextTrack} />
            </div>
        );
    }

    // ── Full mode ─────────────────────────────────────────────────────────────
    return (
        <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-white/10 shadow-[0_0_30px_rgba(6,182,212,0.15)] bg-zinc-900 relative">
                        {current.cover_url && (
                            <Image src={current.cover_url} alt="Cover" fill className="object-cover" sizes="96px" />
                        )}
                    </div>
                    <div>
                        <h4 className="text-cyan-400 font-mono text-[10px] tracking-[0.2em] mb-1">NOW PLAYING</h4>
                        <h3 className="text-xl font-bold text-white tracking-tight">{current.title}</h3>
                        <p className="text-zinc-400 text-sm font-medium">{current.artist}</p>
                    </div>
                </div>

                <div className="flex flex-col items-end cursor-pointer group/lib" onClick={() => setIsLibraryOpen(!isLibraryOpen)}>
                    <ListMusic size={18} className="text-zinc-400 mb-1 group-hover/lib:text-cyan-400 transition-colors" />
                    <span className="text-[10px] font-mono whitespace-nowrap tracking-tighter text-zinc-600 group-hover/lib:text-zinc-400">OPEN_LIBRARY</span>
                </div>
            </div>

            <div className="h-12 w-full mt-4 -mb-2 bg-black/20 rounded-lg overflow-hidden relative">
                <WaveformVisualizer analyser={analyser} isPlaying={isPlayingLocal} />
                <div className="absolute inset-x-0 bottom-0 h-[1px] bg-white/5" />
            </div>

            <div className="flex items-center gap-4 mt-auto">
                <div className="flex items-center gap-3">
                    <button onClick={prevTrack} className="text-zinc-500 hover:text-white transition-colors"><SkipBack size={20} /></button>
                    <button
                        onClick={togglePlay}
                        className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    >
                        {isPlayingLocal ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                    </button>
                    <button onClick={nextTrack} className="text-zinc-500 hover:text-white transition-colors"><SkipForward size={20} /></button>
                </div>

                <div className="flex-1 flex items-center gap-3 px-4">
                    <span className="text-[10px] text-zinc-600 font-mono w-8">{formatTime(currentTime)}</span>
                    <div className="flex-1 h-[2px] bg-white/5 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 shadow-[0_0_10px_rgba(6,182,212,0.8)] transition-all duration-100"
                            style={{ width: `${progress * 100}%` }}
                        />
                    </div>
                    <span className="text-[10px] text-pink-500/50 font-mono uppercase tracking-widest">
                        {current.bpm ? `${current.bpm}_BPM` : 'SYNC_OFFLINE'}
                    </span>
                </div>

                <div className="relative">
                    <button onClick={() => setShowVolume(v => !v)}>
                        <Volume2 size={18} className="text-zinc-600 hover:text-zinc-400 transition-colors" />
                    </button>
                    {showVolume && (
                        <div className="absolute bottom-8 right-0 bg-zinc-900/95 border border-white/10 rounded-xl p-3 flex flex-col items-center gap-2 z-20">
                            <input
                                type="range" min={0} max={1} step={0.05} value={volume}
                                onChange={e => setVolume(Number(e.target.value))}
                                className="cursor-pointer accent-cyan-400"
                                style={{ writingMode: 'vertical-lr', direction: 'rtl', height: '80px', width: '20px' }}
                            />
                            <span className="text-[9px] font-mono text-zinc-500">{Math.round(volume * 100)}%</span>
                        </div>
                    )}
                </div>
            </div>

            <audio ref={audioRef} crossOrigin="anonymous" onTimeUpdate={handleTimeUpdate} onEnded={nextTrack} />

            {isLibraryOpen && (
                <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl p-6 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xs font-mono tracking-[0.3em] text-zinc-500 uppercase">Track_Archive_v1.0</h3>
                        <button onClick={() => setIsLibraryOpen(false)} className="text-zinc-400 hover:text-white transition-colors"><X size={20} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2">
                        <div className="flex flex-col gap-2">
                            {tracks.map((track, i) => (
                                <div
                                    key={track.id}
                                    onClick={() => selectTrack(i)}
                                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${currentIdx === i ? 'bg-cyan-500/10 border border-cyan-500/20' : 'hover:bg-white/5 border border-transparent'}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-800 relative">
                                            {track.cover_url && (
                                                <Image src={track.cover_url} alt="" fill className="object-cover group-hover:scale-110 transition-transform duration-500" sizes="40px" />
                                            )}
                                        </div>
                                        <div>
                                            <h4 className={`text-sm font-bold ${currentIdx === i ? 'text-cyan-400' : 'text-white'}`}>{track.title}</h4>
                                            <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{track.artist}</p>
                                        </div>
                                    </div>
                                    {currentIdx === i && isPlayingLocal && (
                                        <div className="flex gap-1 items-end h-3">
                                            <div className="w-0.5 h-full bg-cyan-400 animate-bounce" style={{ animationDuration: '0.5s' }} />
                                            <div className="w-0.5 h-2/3 bg-cyan-400 animate-bounce" style={{ animationDuration: '0.7s' }} />
                                            <div className="w-0.5 h-full bg-cyan-400 animate-bounce" style={{ animationDuration: '0.4s' }} />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
