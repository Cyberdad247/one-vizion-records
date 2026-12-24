"use client";
import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play } from 'lucide-react';
import type { ArtistProfile } from '@/lib/artists';
import type { Track } from '@/lib/notebook';

type TabId = 'tracks' | 'archive' | 'about';

export default function ArtistTabs({ artist, tracks }: { artist: ArtistProfile; tracks: Track[] }) {
    const [tab, setTab] = useState<TabId>('tracks');
    const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
        tracks: null,
        archive: null,
        about: null,
    });

    const tabs: { id: TabId; label: string; count?: number }[] = [
        { id: 'tracks', label: 'Tracks', count: tracks.length },
        { id: 'archive', label: 'Archive', count: artist.archive.length },
        { id: 'about', label: 'About' },
    ];

    const activate = (id: TabId) => setTab(id);

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        let next = index;
        if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        else return;
        e.preventDefault();
        const target = tabs[next];
        activate(target.id);
        tabRefs.current[target.id]?.focus();
    };

    return (
        <div>
            {/* Tab bar */}
            <div
                className="px-8 lg:px-16 flex items-center gap-1 overflow-x-auto"
                role="tablist"
                aria-label={`${artist.name} sections`}
                style={{ borderBottom: '1px solid #1a0f00' }}
            >
                {tabs.map(({ id, label, count }, index) => {
                    const active = tab === id;
                    return (
                        <button
                            key={id}
                            ref={el => { tabRefs.current[id] = el; }}
                            id={`artist-tab-${id}`}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-controls={`artist-panel-${id}`}
                            tabIndex={active ? 0 : -1}
                            onClick={() => activate(id)}
                            onKeyDown={e => handleTabKeyDown(e, index)}
                            className="font-mono text-[0.55rem] tracking-[0.5em] uppercase px-5 min-h-[44px] transition-colors duration-150 shrink-0"
                            style={{
                                color: active ? artist.accent : '#B89A5A',
                                borderBottom: active ? `1px solid ${artist.accent}` : '1px solid transparent',
                                background: active ? `${artist.accent}0d` : 'transparent',
                                marginBottom: '-1px',
                            }}
                        >
                            {label}
                            {count !== undefined && (
                                <span style={{ color: active ? artist.accent : '#3D2F10' }}> · {count}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tracks */}
            {tab === 'tracks' && (
                <div
                    id="artist-panel-tracks"
                    role="tabpanel"
                    aria-labelledby="artist-tab-tracks"
                    className="tab-panel px-8 lg:px-16 py-16"
                >
                    <div className="flex items-center gap-4 mb-10">
                        <div className="h-px flex-1 max-w-16" style={{ background: `linear-gradient(to right, transparent, ${artist.accent}55)` }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#B89A5A' }}>
                            On Christmas 26
                        </span>
                        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, transparent, ${artist.accent}55)` }} />
                    </div>

                    {tracks.length === 0 ? (
                        <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                            Live catalog offline
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {tracks.map(track => (
                                <div
                                    key={track.id}
                                    className="group flex flex-col transition-transform duration-200 hover:scale-[1.015]"
                                    style={{
                                        background: 'linear-gradient(135deg, #0A0A0F 0%, #0D0810 100%)',
                                        border: `1px solid ${artist.accent}22`,
                                    }}
                                >
                                    <div className="aspect-square relative overflow-hidden" style={{ background: '#0D0D12' }}>
                                        {track.cover_url ? (
                                            <Image
                                                src={track.cover_url}
                                                alt={track.title}
                                                fill
                                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <div
                                                    className="w-16 h-16 rounded-full border-4 flex items-center justify-center group-hover:rotate-[360deg] transition-transform duration-[2s] ease-linear"
                                                    style={{ borderColor: `${artist.accent}33`, background: '#060504' }}
                                                >
                                                    <div className="w-3 h-3 rounded-full" style={{ background: artist.accent, opacity: 0.5 }} />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-4 flex flex-col flex-1">
                                        <h3
                                            className="text-base tracking-wide mb-1"
                                            style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                        >
                                            {track.title}
                                        </h3>
                                        <p className="font-mono text-[0.5rem] tracking-widest mb-1 uppercase" style={{ color: '#B89A5A' }}>
                                            {track.artist}
                                        </p>
                                        <div className="flex items-center justify-between gap-2 mt-auto pt-2">
                                            <p className="font-mono text-[0.45rem] tracking-widest" style={{ color: '#3D2F10' }}>
                                                {track.bpm} BPM
                                            </p>
                                            <Link
                                                href={`/?play=${encodeURIComponent(track.id)}`}
                                                aria-label={`Play ${track.title} in the venue`}
                                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 font-mono text-[0.45rem] tracking-[0.3em] uppercase transition-colors duration-150 hover:text-black"
                                                style={{
                                                    border: `1px solid ${artist.accent}55`,
                                                    color: artist.accent,
                                                    background: `${artist.accent}0d`,
                                                }}
                                            >
                                                <Play size={10} fill="currentColor" aria-hidden="true" />
                                                Play
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Archive */}
            {tab === 'archive' && (
                <div
                    id="artist-panel-archive"
                    role="tabpanel"
                    aria-labelledby="artist-tab-archive"
                    className="tab-panel px-8 lg:px-16 py-16"
                >
                    <div className="flex items-center gap-4 mb-10">
                        <div className="h-px flex-1 max-w-16" style={{ background: `linear-gradient(to right, transparent, ${artist.accent}55)` }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#B89A5A' }}>
                            Archive
                        </span>
                        <div className="h-px flex-1" style={{ background: `linear-gradient(to left, transparent, ${artist.accent}55)` }} />
                    </div>

                    {artist.archive.length === 0 ? (
                        <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                            No archive releases yet
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {artist.archive.map(release => (
                                <div
                                    key={release.title}
                                    className="p-5"
                                    style={{
                                        background: 'linear-gradient(135deg, #0A0A0F 0%, #0D0810 100%)',
                                        border: `1px solid ${artist.accent}22`,
                                    }}
                                >
                                    <h3
                                        className="text-base tracking-wide mb-1"
                                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                                    >
                                        {release.title}
                                    </h3>
                                    <p className="font-mono text-[0.5rem] tracking-widest" style={{ color: '#B89A5A' }}>
                                        {release.genre} · {release.year}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* About */}
            {tab === 'about' && (
                <div
                    id="artist-panel-about"
                    role="tabpanel"
                    aria-labelledby="artist-tab-about"
                    className="tab-panel px-8 lg:px-16 py-16"
                >
                    <div className="max-w-3xl">
                        <div className="flex items-center gap-4 mb-10">
                            <div className="h-px flex-1 max-w-16" style={{ background: `linear-gradient(to right, transparent, ${artist.accent}55)` }} />
                            <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#B89A5A' }}>
                                About
                            </span>
                            <div className="h-px flex-1" style={{ background: `linear-gradient(to left, transparent, ${artist.accent}55)` }} />
                        </div>

                        <p className="font-mono text-[0.5rem] tracking-[0.4em] uppercase mb-2" style={{ color: artist.accent + 'aa' }}>
                            {artist.tagline}
                        </p>
                        <p className="font-mono text-[0.45rem] tracking-widest uppercase mb-8" style={{ color: '#3D2F10' }}>
                            {artist.genre}
                        </p>

                        <p
                            className="text-lg md:text-xl leading-relaxed mb-8"
                            style={{ color: '#8A8070', fontFamily: 'var(--font-geist-sans)' }}
                        >
                            {artist.bio}
                        </p>

                        {artist.quote && (
                            <p
                                className="text-2xl italic leading-relaxed"
                                style={{
                                    fontFamily: 'var(--font-cormorant, Georgia, serif)',
                                    color: '#F5F0E8',
                                    fontWeight: 300,
                                    opacity: 0.7,
                                }}
                            >
                                &ldquo;{artist.quote}&rdquo;
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
