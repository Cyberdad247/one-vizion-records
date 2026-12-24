'use client';

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { drivePreviewUrl, embedUrl, isVideoId, type Chapter, type Section } from '@/data/concert-videos';
import { LABEL_LINKS } from '@/lib/label-links';

const gold = '#D4AF37';
const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// The open tab is kept in the address (#part-3), so a part can be shared.
const subscribe = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
// A shared song adds its start time: #part-3-t-424.
const hashRe = /^#part-([1-6])(?:-t-(\d+))?$/;
const hashPart = () => Number(hashRe.exec(window.location.hash)?.[1]) || 1;
const hashStart = () => Number(hashRe.exec(window.location.hash)?.[2] ?? -1);

export default function ConcertParts({ sections, parts, drive }: { sections: Section[]; parts: string[]; drive: string[] }) {
    const open = useSyncExternalStore(subscribe, hashPart, () => 1);
    // What is playing in the open part: a chapter, the whole part, or nothing yet.
    const [playing, setPlaying] = useState<{ part: number; chapter: Chapter | null } | null>(null);
    const sharedStart = useSyncExternalStore(subscribe, hashStart, () => -1);
    const [keepGoing, setKeepGoing] = useState(true);
    const [copied, setCopied] = useState<string | null>(null);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const player = useRef<HTMLDivElement>(null);

    const section = sections[open - 1] ?? sections[0];
    const id = parts[section.n - 1] ?? '';
    const online = isVideoId(id);
    const current = playing?.part === section.n ? playing : null;
    // Until the part is on YouTube, its shared Drive copy plays the whole part.
    const driveId = online ? '' : drive[section.n - 1] ?? '';
    const shared = section.chapters.find(c => c.start === sharedStart);
    // Where the Drive copy opens: the song just picked, or the one in a shared link.
    const jump = current ? current.chapter : shared;

    const share = async (part: number, c: Chapter) => {
        const url = `${window.location.origin}/christmas26#part-${part}-t-${c.start}`;
        try {
            if (navigator.share) await navigator.share({ title: `${c.label} · Christmas 26`, url });
            else { await navigator.clipboard.writeText(url); setCopied(`${part}-${c.start}`); }
        } catch { /* the visitor closed the share sheet */ }
    };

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
    const play = (chapter: Chapter | null, part = section.n) => {
        if (part !== section.n) select(part);
        setPlaying({ part, chapter });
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
                            src={current.chapter ? embedUrl(id, current.chapter.start, keepGoing ? undefined : current.chapter.end) : embedUrl(id)}
                            title={current.chapter?.label ?? section.title}
                            className="absolute inset-0 w-full h-full"
                            allow="autoplay; encrypted-media; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                        />
                    ) : driveId ? (
                        <iframe key={`${driveId}-${jump?.start ?? 0}`} src={jump ? `${drivePreviewUrl(driveId)}?t=${jump.start}` : drivePreviewUrl(driveId)} title={section.title} className="absolute inset-0 w-full h-full" allow="autoplay; fullscreen" allowFullScreen />
                    ) : (
                        <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/concert/parts/${section.n}.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
                            {online ? (
                                <button
                                    type="button"
                                    onClick={() => play(shared ?? null)}
                                    className="absolute inset-0 m-auto h-14 w-fit max-w-[90%] px-5 font-mono text-xs tracking-[0.3em] uppercase"
                                    style={{ background: 'rgba(11,2,7,.85)', color: '#F6DC8A', border: `1px solid ${gold}` }}
                                >
                                    ▶ Play {shared ? shared.label : `part ${section.n}`}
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

                {driveId && (
                    <p className="text-sm mb-3" style={{ color: '#F6DC8A' }}>
                        {jump ? `Press play on the video to start ${jump.label}.` : 'Tap a song below, then press play on the video.'}
                    </p>
                )}
                {online && (
                    <label className="flex items-center gap-2 py-2 text-sm" style={{ color: '#F6DC8A' }}>
                        <input type="checkbox" checked={keepGoing} onChange={e => setKeepGoing(e.target.checked)} className="w-5 h-5" />
                        Play all: keep going after the song you pick
                    </label>
                )}

            </div>

            <h2 className="text-2xl font-serif text-gold mt-10 mb-2">The whole set list</h2>
            {sections.map(sec => {
                const ready = isVideoId(parts[sec.n - 1] ?? '') || Boolean(drive[sec.n - 1]);
                return (
                    <section key={sec.n} aria-label={`Part ${sec.n}`}>
                        <h3 className="font-mono text-xs tracking-[0.25em] uppercase pt-6 pb-2" style={{ color: gold, borderBottom: `1px solid ${gold}` }}>
                            Part {sec.n} · {sec.title}
                        </h3>
                        <ol>
                            {sec.chapters.map(c => {
                                const active = playing?.part === sec.n && playing.chapter?.start === c.start;
                                const key = `${sec.n}-${c.start}`;
                                return (
                                    <li key={key} className="flex items-stretch" style={{ borderBottom: '1px solid #3D0711' }}>
                                        <button
                                            type="button"
                                            disabled={!ready}
                                            onClick={() => play(c, sec.n)}
                                            aria-current={active ? 'true' : undefined}
                                            className="flex-1 min-w-0 flex items-center gap-4 text-left py-3 px-2 disabled:opacity-60 enabled:hover:bg-[#2A0614]"
                                            style={active ? { background: '#2A0614' } : undefined}
                                        >
                                            <span className="w-7 shrink-0 font-mono text-sm" style={{ color: gold }}>{c.n ?? '★'}</span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block font-serif text-lg leading-snug">{c.label}</span>
                                                <span className="block text-xs" style={{ color: '#F5F0E8', opacity: 0.65 }}>{c.artist}</span>
                                            </span>
                                            <span className="shrink-0 font-mono text-xs" style={{ color: '#F5F0E8', opacity: 0.7 }}>{time(c.end - c.start)}</span>
                                        </button>
                                        <button type="button" onClick={() => share(sec.n, c)} aria-label={`Share ${c.label}`} className="shrink-0 px-3 text-xs" style={{ color: '#F6DC8A' }}>
                                            {copied === key ? 'Copied' : 'Share'}
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                );
            })}
        </div>
    );
}
