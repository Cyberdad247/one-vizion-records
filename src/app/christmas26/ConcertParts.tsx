'use client';

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { embedUrl, isVideoId, type Chapter, type Section } from '@/data/concert-videos';
import { LABEL_LINKS } from '@/lib/label-links';

const gold = '#D4AF37';
const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// The open tab is kept in the address (#part-3), so a part can be shared.
const subscribe = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
const hashPart = () => { const n = Number(/^#part-([1-6])$/.exec(window.location.hash)?.[1]); return n || 1; };

export default function ConcertParts({ sections, parts }: { sections: Section[]; parts: string[] }) {
    const open = useSyncExternalStore(subscribe, hashPart, () => 1);
    // What is playing in the open part: a chapter, the whole part, or nothing yet.
    const [playing, setPlaying] = useState<{ part: number; chapter: Chapter | null } | null>(null);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const player = useRef<HTMLDivElement>(null);

    const section = sections[open - 1] ?? sections[0];
    const id = parts[section.n - 1] ?? '';
    const online = isVideoId(id);
    const current = playing?.part === section.n ? playing : null;

    const select = (n: number) => {
        history.replaceState(null, '', `#part-${n}`);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        setPlaying(null);
    };
    const onKey = (e: KeyboardEvent) => {
        const next = e.key === 'ArrowRight' ? (open % sections.length) + 1
            : e.key === 'ArrowLeft' ? ((open + sections.length - 2) % sections.length) + 1 : 0;
        if (!next) return;
        e.preventDefault();
        select(next);
        tabs.current[next - 1]?.focus();
    };
    const play = (chapter: Chapter | null) => {
        setPlaying({ part: section.n, chapter });
        player.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    return (
        <div>
            <div role="tablist" aria-label="Concert parts" className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-6" onKeyDown={onKey}>
                {sections.map(s => (
                    <button
                        key={s.n}
                        ref={el => { tabs.current[s.n - 1] = el; }}
                        type="button"
                        role="tab"
                        id={`tab-${s.n}`}
                        aria-selected={s.n === section.n}
                        aria-controls="part-panel"
                        tabIndex={s.n === section.n ? 0 : -1}
                        onClick={() => select(s.n)}
                        className="font-mono text-[0.65rem] tracking-[0.25em] uppercase py-3"
                        style={s.n === section.n
                            ? { background: gold, color: '#12030a', border: `1px solid ${gold}` }
                            : { color: '#F6DC8A', border: '1px solid #3D2F10' }}
                    >
                        Part {s.n}
                    </button>
                ))}
            </div>

            <div role="tabpanel" id="part-panel" aria-labelledby={`tab-${section.n}`}>
                <h2 className="text-2xl sm:text-3xl font-serif text-gold mb-4">{section.title}</h2>

                <div ref={player} className="relative w-full overflow-hidden scroll-mt-16" style={{ aspectRatio: '16 / 9', border: `1px solid ${gold}`, background: '#000' }}>
                    {online && current ? (
                        <iframe
                            key={`${section.n}-${current.chapter?.start ?? 'all'}`}
                            src={current.chapter ? embedUrl(id, current.chapter.start, current.chapter.end) : embedUrl(id)}
                            title={current.chapter?.label ?? section.title}
                            className="absolute inset-0 w-full h-full"
                            allow="autoplay; encrypted-media; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                        />
                    ) : (
                        <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/concert/parts/${section.n}.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
                            {online ? (
                                <button
                                    type="button"
                                    onClick={() => play(null)}
                                    className="absolute inset-0 m-auto h-14 w-48 font-mono text-xs tracking-[0.3em] uppercase"
                                    style={{ background: 'rgba(11,2,7,.85)', color: '#F6DC8A', border: `1px solid ${gold}` }}
                                >
                                    ▶ Play part {section.n}
                                </button>
                            ) : (
                                <p className="absolute inset-x-0 bottom-0 px-4 py-3 text-center text-sm" style={{ background: 'rgba(11,2,7,.85)', color: '#F6DC8A' }}>
                                    Part {section.n} premieres soon on the{' '}
                                    <a href={LABEL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="underline">1VizionRcrds channel</a>.
                                </p>
                            )}
                        </>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-2">
                    <p className="font-mono text-[0.6rem] tracking-[0.3em] uppercase" style={{ color: '#B89A5A' }}>Songs and skits · {time(section.seconds)}</p>
                    {online && (
                        <div className="flex gap-5 font-mono text-[0.6rem] tracking-[0.25em] uppercase" style={{ color: '#F6DC8A' }}>
                            <button type="button" onClick={() => play(null)} className="underline">Play the whole part</button>
                            <a href={`https://youtu.be/${id}`} target="_blank" rel="noopener noreferrer" className="underline">YouTube ↗</a>
                        </div>
                    )}
                </div>

                <ol>
                    {section.chapters.map(c => {
                        const active = current?.chapter?.start === c.start;
                        return (
                            <li key={c.start} style={{ borderBottom: '1px solid #3D0711' }}>
                                <button
                                    type="button"
                                    disabled={!online}
                                    onClick={() => play(c)}
                                    aria-current={active ? 'true' : undefined}
                                    className="w-full flex items-center gap-4 text-left py-3 px-2 disabled:opacity-60 enabled:hover:bg-[#2A0614]"
                                    style={active ? { background: '#2A0614' } : undefined}
                                >
                                    <span className="w-7 shrink-0 font-mono text-sm" style={{ color: gold }}>{c.n ?? '★'}</span>
                                    <span className="flex-1 min-w-0">
                                        <span className="block font-serif text-lg leading-snug">{c.label}</span>
                                        <span className="block text-xs" style={{ color: '#F5F0E8', opacity: 0.65 }}>{c.artist}</span>
                                    </span>
                                    <span className="shrink-0 font-mono text-xs" style={{ color: '#F5F0E8', opacity: 0.7 }}>
                                        {active ? 'Playing' : time(c.end - c.start)}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </div>
    );
}
