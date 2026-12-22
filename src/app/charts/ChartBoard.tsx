'use client';

import { useEffect, useState } from 'react';
import type { Chart } from '@/lib/charts';

type Extra = { mine: string[]; maxVotes: number };

function Move({ move }: { move: number | null }) {
    if (move === null) return <span className="text-xs" style={{ color: '#7A6230' }} aria-label="New chart">·</span>;
    if (move === 0) return <span className="text-xs" style={{ color: '#7A6230' }} aria-label="No change">–</span>;
    const up = move > 0;
    return (
        <span className="text-xs font-bold" style={{ color: up ? '#34d399' : '#f87171' }} aria-label={`${up ? 'Up' : 'Down'} ${Math.abs(move)} places`}>
            {up ? '▲' : '▼'}{Math.abs(move)}
        </span>
    );
}

export default function ChartBoard({ initial }: { initial: Chart }) {
    const [chart, setChart] = useState<Chart>(initial);
    const [mine, setMine] = useState<Set<string>>(new Set());
    const [max, setMax] = useState(10);
    const [all, setAll] = useState(false);
    const [note, setNote] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => {
        let alive = true;
        fetch('/api/charts').then(r => r.json()).then((d: Chart & Extra) => {
            if (!alive) return;
            setChart(d); setMine(new Set(d.mine)); setMax(d.maxVotes);
        }).catch(() => {});
        return () => { alive = false; };
    }, []);

    const left = Math.max(0, max - mine.size);

    async function vote(songId: string) {
        setBusy(songId); setNote(null);
        try {
            const res = await fetch('/api/charts/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ songId }) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) { setNote(data.error ?? 'Something went wrong. Try again.'); setBusy(null); return; }
            setMine(prev => new Set(prev).add(songId));
            // Pull the fresh chart so the order updates.
            const fresh = await fetch('/api/charts').then(r => r.json()) as Chart & Extra;
            setChart(fresh); setMine(new Set(fresh.mine));
            setNote('Vote counted! Thank you.');
        } catch {
            setNote('No connection. Try again.');
        }
        setBusy(null);
    }

    const shown = all ? chart.entries : chart.entries.slice(0, 10);

    return (
        <div>
            {!chart.open && (
                <p role="status" className="mb-6 p-4 text-base rounded-lg" style={{ border: '1px solid #3D2F10', background: 'rgba(201,168,76,0.05)', color: '#E8DDB8' }}>
                    Voting opens soon. Here is the lineup while we get ready.
                </p>
            )}
            {chart.open && (
                <p className="mb-4 text-base" style={{ color: '#E8DDB8' }} aria-live="polite">
                    <strong style={{ color: '#F6DC8A' }}>{left}</strong> {left === 1 ? 'vote' : 'votes'} left this week.
                    {note && <span className="ml-3" style={{ color: '#C9A84C' }}>{note}</span>}
                </p>
            )}

            <ol className="grid grid-cols-1 gap-3">
                {shown.map(e => {
                    const voted = mine.has(e.songId);
                    const top = e.rank === 1;
                    return (
                        <li key={e.songId} className="min-w-0 flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg"
                            style={{ border: `2px solid ${top ? '#C9A84C' : '#3D2F10'}`, background: top ? 'linear-gradient(120deg, rgba(201,168,76,0.16), rgba(8,2,5,0.85))' : 'rgba(8,2,5,0.7)' }}>
                            <div className="w-9 text-center shrink-0">
                                <div className="text-2xl font-bold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: top ? '#F6DC8A' : '#C9A84C' }}>{e.rank}</div>
                                <Move move={e.move} />
                            </div>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={e.cover} alt="" width={top ? 72 : 56} height={top ? 72 : 56} loading={e.rank <= 3 ? 'eager' : 'lazy'} className="rounded-md shrink-0 object-cover" style={{ width: top ? 72 : 56, height: top ? 72 : 56, background: '#1a0f00' }} />
                            <div className="min-w-0 flex-1">
                                <p className="font-semibold text-lg leading-tight" style={{ color: '#fff' }}>{e.title}</p>
                                <p className="text-sm" style={{ color: '#8A8070' }}>{e.cast.join(' & ')}</p>
                                <p className="text-sm mt-0.5" style={{ color: '#C9A84C' }}>{e.votes} {e.votes === 1 ? 'vote' : 'votes'}</p>
                            </div>
                            <button
                                onClick={() => vote(e.songId)}
                                disabled={!chart.open || voted || busy === e.songId || left === 0}
                                aria-label={voted ? `You voted for ${e.title}` : `Vote for ${e.title}`}
                                className="min-h-12 min-w-20 px-4 text-base font-bold rounded-full shrink-0 disabled:opacity-60"
                                style={{ background: voted ? 'transparent' : '#C9A84C', color: voted ? '#34d399' : '#0a0810', border: voted ? '2px solid #34d399' : '2px solid #C9A84C' }}
                            >
                                {voted ? 'Voted ✓' : busy === e.songId ? '…' : 'Vote'}
                            </button>
                        </li>
                    );
                })}
            </ol>

            {chart.entries.length > 10 && (
                <button onClick={() => setAll(a => !a)} className="mt-5 min-h-12 px-6 text-base font-semibold rounded-full" style={{ border: '2px solid #9C7A2C', color: '#F6DC8A' }}>
                    {all ? 'Show the top 10' : `Show all ${chart.entries.length} songs`}
                </button>
            )}
        </div>
    );
}
