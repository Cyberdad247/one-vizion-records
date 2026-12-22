'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { YouTubeVideo } from '@/lib/youtube';

// Featured player plus a grid of the channel's latest uploads.
export default function WatchPlayer({ videos }: { videos: YouTubeVideo[] }) {
    const [current, setCurrent] = useState(videos[0]?.id ?? null);
    const active = videos.find(v => v.id === current) ?? videos[0];
    if (!active) return null;

    return (
        <div>
            <div className="relative w-full overflow-hidden" style={{ aspectRatio: '16 / 9', border: '1px solid #3D2F10', background: '#000' }}>
                <iframe
                    key={active.id}
                    src={`https://www.youtube-nocookie.com/embed/${active.id}?rel=0`}
                    title={active.title}
                    className="absolute inset-0 w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                />
            </div>
            <h2 className="mt-4 mb-10 text-2xl" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8' }}>
                {active.title}
            </h2>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {videos.map(v => (
                    <li key={v.id}>
                        <button
                            type="button"
                            onClick={() => { setCurrent(v.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            aria-current={v.id === active.id ? 'true' : undefined}
                            className="w-full text-left group"
                        >
                            <div className="relative w-full overflow-hidden" style={{ aspectRatio: '16 / 9', border: `1px solid ${v.id === active.id ? '#C9A84C' : '#1a0f00'}` }}>
                                <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-amber-200">▶ Play video</span><Image onError={e=>{e.currentTarget.style.visibility="hidden"}} src={v.thumbnail} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                            </div>
                            <p className="mt-2 text-sm leading-snug" style={{ color: '#F5F0E8' }}>{v.title}</p>
                            {v.published && (
                                <p className="font-mono text-[0.55rem] tracking-[0.2em] uppercase mt-1" style={{ color: '#7A6230' }}>
                                    {new Date(v.published).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}
                                </p>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
