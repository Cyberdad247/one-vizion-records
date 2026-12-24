'use client';

import { useRef, useState } from 'react';
import { songVideo } from '@/data/concert-videos';
import { CONCERT_ACTS, CONCERT_TRACKS, concertArt, concertPreview, type ConcertTrack } from '@/data/concert';

// The 24-song running order by act. Each cover plays its silent seven-second preview on hover or tap.
export default function ConcertLineup({ inSet, parts }: { inSet: number[]; parts: string[] }) {
    const [playing, setPlaying] = useState<ConcertTrack | null>(null);
    const src = playing ? songVideo(playing.n, parts) : null;
    return (
        <section aria-labelledby="lineup-h">
            <p className="font-mono text-[0.55rem] tracking-[0.4em] uppercase" style={{ color: '#D4AF37' }}>The animated concert</p>
            <h2 id="lineup-h" className="text-3xl font-serif mt-2 mb-8 text-gold">Running order</h2>
            {playing && src && (
                <div className="sticky top-2 z-20 mb-8 p-2" style={{ background: '#12030a', border: '1px solid #D4AF37' }}>
                    <div className="flex items-center justify-between gap-4 pb-2">
                        <p className="font-serif">{playing.n}. {playing.title}</p>
                        <button type="button" onClick={() => setPlaying(null)} className="font-mono text-[0.6rem] tracking-[0.3em] uppercase">Close</button>
                    </div>
                    <iframe
                        key={src}
                        src={src}
                        title={playing.title}
                        className="block w-full aspect-video max-h-[60vh]"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                    />
                </div>
            )}
            {CONCERT_ACTS.map(act => (
                <div key={act.n} className="mb-10">
                    <h3 className="font-mono text-[0.6rem] tracking-[0.35em] uppercase mb-4" style={{ color: '#C9A84C' }}>
                        {act.n <= 4 ? `Act ${['I', 'II', 'III', 'IV'][act.n - 1]} · ` : ''}{act.title}
                    </h3>
                    <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                        {CONCERT_TRACKS.filter(t => t.act === act.n).map(t => (
                            <Card key={t.n} t={t} playable={inSet.includes(t.n)} onWatch={songVideo(t.n, parts) ? () => setPlaying(t) : undefined} />
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}

function Card({ t, playable, onWatch }: { t: ConcertTrack; playable: boolean; onWatch?: () => void }) {
    const vid = useRef<HTMLVideoElement>(null);
    const play = () => { vid.current?.play().catch(() => {}); };
    const stop = () => { const v = vid.current; if (v) { v.pause(); v.currentTime = 0; } };
    return (
        <li
            className="group"
            onPointerEnter={play}
            onPointerLeave={stop}
            onFocus={play}
            onBlur={stop}
            tabIndex={0}
            aria-label={`${t.n}. ${t.title} by ${t.cast.join(', ')}, ${t.duration}`}
        >
            <div className="relative aspect-square overflow-hidden" style={{ border: `1px solid ${playable ? '#D4AF37' : '#3D0711'}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={concertArt(t.n)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                <video
                    ref={vid}
                    src={concertPreview(t.n)}
                    muted
                    playsInline
                    loop
                    preload="none"
                    className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity"
                />
                <span className="absolute top-1 left-1 font-mono text-[0.6rem] px-1.5 py-0.5" style={{ background: 'rgba(11,2,7,.8)', color: '#F6DC8A' }}>
                    {String(t.n).padStart(2, '0')}
                </span>
                {playable && (
                    <span className="absolute bottom-1 right-1 font-mono text-[0.5rem] tracking-widest uppercase px-1.5 py-0.5" style={{ background: '#D4AF37', color: '#12030a' }}>
                        In your set
                    </span>
                )}
            </div>
            <p className="mt-2 font-serif text-sm leading-snug">{t.title}</p>
            <p className="text-[0.7rem]" style={{ color: '#F5F0E8', opacity: 0.6 }}>{t.cast.join(' · ')} · {t.duration}</p>
            {onWatch && (
                <button type="button" onClick={onWatch} className="mt-1 font-mono text-[0.6rem] tracking-[0.25em] uppercase underline" style={{ color: '#F6DC8A' }}>
                    Watch video
                </button>
            )}
        </li>
    );
}
