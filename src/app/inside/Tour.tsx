'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PATHS, ROOMS, roomById, type Room } from '@/lib/rooms';

const FLOORS: { n: 1 | 2 | 3; label: string }[] = [
    { n: 3, label: 'Top floor · Make it and join it' },
    { n: 2, label: 'Middle floor · Play, vote, meet' },
    { n: 1, label: 'Ground floor · Listen and watch' },
];

function openGuide() {
    window.dispatchEvent(new CustomEvent('ovr:open-guide'));
}

export default function Tour() {
    const [selected, setSelected] = useState<Room>(() => roomById('stage')!);
    const [walking, setWalking] = useState(false);
    const [guideOn, setGuideOn] = useState(false);

    useEffect(() => {
        let alive = true;
        fetch('/api/concierge').then(r => r.json()).then(d => { if (alive) setGuideOn(!!d.enabled); }).catch(() => {});
        return () => { alive = false; };
    }, []);

    // The "you" marker sits on the chosen room. Rows are top floor first, so floor 3 is row 0.
    const row = 3 - selected.floor;
    const col = selected.col - 1;

    function choose(room: Room) {
        if (room.id === selected.id) return;
        setWalking(true);
        setSelected(room);
        window.setTimeout(() => setWalking(false), 700);
    }

    return (
        <div>
            <section aria-labelledby="want" className="mb-8">
                <h2 id="want" className="font-mono text-[0.65rem] tracking-[0.35em] uppercase mb-3" style={{ color: '#C9A84C' }}>I want to…</h2>
                <ul className="flex flex-wrap gap-3">
                    {PATHS.map(p => {
                        const room = roomById(p.room)!;
                        const on = selected.id === room.id;
                        return (
                            <li key={p.id}>
                                <button
                                    onClick={() => choose(room)}
                                    aria-pressed={on}
                                    className="min-h-12 px-5 py-3 text-base font-semibold rounded-full transition-colors"
                                    style={{ border: `2px solid ${on ? room.accent : '#3D2F10'}`, background: on ? `${room.accent}22` : 'rgba(255,255,255,0.02)', color: on ? '#fff' : '#E8DDB8' }}
                                >
                                    {p.label}
                                </button>
                            </li>
                        );
                    })}
                    {guideOn && <li>
                        <button onClick={openGuide} className="min-h-12 px-5 py-3 text-base font-semibold rounded-full" style={{ border: '2px dashed #9C7A2C', color: '#F6DC8A' }}>
                            Ask for help
                        </button>
                    </li>}
                </ul>
            </section>

            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] items-start">
                {/* The building */}
                <div className="relative" role="group" aria-label="Floor plan of the label. Tap a room.">
                    <div className="grid gap-2">
                        {FLOORS.map(f => (
                            <div key={f.n}>
                                <p className="font-mono text-[0.55rem] tracking-[0.3em] uppercase mb-1" style={{ color: '#7A6230' }}>{f.label}</p>
                                <ul className="grid grid-cols-3 gap-2">
                                    {ROOMS.filter(r => r.floor === f.n).sort((a, b) => a.col - b.col).map(r => {
                                        const on = selected.id === r.id;
                                        return (
                                            <li key={r.id}>
                                                <button
                                                    onClick={() => choose(r)}
                                                    aria-pressed={on}
                                                    aria-label={`${r.name}. ${r.what}`}
                                                    className="w-full min-h-24 sm:min-h-28 p-3 text-left rounded-lg transition-all"
                                                    style={{
                                                        border: `2px solid ${on ? r.accent : '#3D2F10'}`,
                                                        background: on ? `linear-gradient(160deg, ${r.accent}30, rgba(8,2,5,0.8))` : 'rgba(8,2,5,0.7)',
                                                        boxShadow: on ? `0 0 24px ${r.accent}55` : 'none',
                                                    }}
                                                >
                                                    <span className="block w-3 h-3 rounded-full mb-2" style={{ background: r.accent, opacity: on ? 0 : 1 }} aria-hidden="true" />
                                                    <span className="block text-sm sm:text-base font-semibold leading-tight" style={{ color: on ? '#fff' : '#E8DDB8' }}>{r.name}</span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                    {/* You are here */}
                    <div
                        aria-hidden="true"
                        className="tour-you pointer-events-none absolute"
                        style={{
                            // Each floor block is label + one row of rooms. Percent positions line the marker up with the chosen room.
                            left: `calc(${col} * 33.333% + 0.9rem)`,
                            top: `calc(${row} * 33.333% + 2.2rem)`,
                            transition: 'left .6s cubic-bezier(.4,0,.2,1), top .6s cubic-bezier(.4,0,.2,1)',
                        }}
                    >
                        <span className={`block rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider ${walking ? 'tour-bob' : ''}`} style={{ background: '#C9A84C', color: '#0a0810' }}>You</span>
                    </div>
                </div>

                {/* What is in this room */}
                <aside className="lg:sticky lg:top-20 p-5 rounded-lg" style={{ border: `2px solid ${selected.accent}`, background: 'rgba(8,2,5,0.85)' }} aria-live="polite">
                    <p className="font-mono text-[0.55rem] tracking-[0.3em] uppercase mb-2" style={{ color: selected.accent }}>You are in</p>
                    <h2 className="text-3xl mb-2 text-white" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>{selected.name}</h2>
                    <p className="text-lg mb-4" style={{ color: '#E8DDB8' }}>{selected.what}</p>
                    <p className="font-mono text-[0.55rem] tracking-[0.3em] uppercase mb-2" style={{ color: '#9C7A2C' }}>What you can do here</p>
                    <ul className="mb-5 grid gap-1.5">
                        {selected.doHere.map(d => (
                            <li key={d} className="flex gap-2 text-base" style={{ color: '#CDBF98' }}>
                                <span aria-hidden="true" style={{ color: selected.accent }}>›</span>{d}
                            </li>
                        ))}
                    </ul>
                    <Link href={selected.href} className="inline-flex items-center justify-center min-h-12 px-6 text-base font-bold rounded-full" style={{ background: selected.accent, color: '#0a0810' }}>
                        {selected.go} →
                    </Link>
                </aside>
            </div>

            {guideOn && (
                <p className="mt-10 text-base" style={{ color: '#8A8070' }}>
                    Lost? The chat bubble in the corner is the Help Desk. Ask it anything, like &ldquo;where do I start?&rdquo;
                </p>
            )}

            <style>{`
                .tour-bob { animation: tourbob .35s ease-in-out 2; }
                @keyframes tourbob { 50% { transform: translateY(-6px); } }
                @media (prefers-reduced-motion: reduce) { .tour-you { transition: none !important; } .tour-bob { animation: none; } }
            `}</style>
        </div>
    );
}
