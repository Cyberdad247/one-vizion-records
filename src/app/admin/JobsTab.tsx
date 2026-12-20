'use client';

import { useEffect, useState } from 'react';
import { getAdminToken } from '@/lib/admin-client';

// Job board: approve musicians, and pass "ask to work together" requests on to them.

type M = { id: string; created_at: string; status: 'pending' | 'approved' | 'declined'; name: string; email: string; instruments: string[]; styles: string[]; bio: string; sample_url: string; availability: string; rate_note: string | null; admin_notes: string | null };
type R = { id: string; created_at: string; musician_id: string; musician_name: string; from_name: string; from_email: string; artist_name: string | null; message: string; status: 'new' | 'passed_on' | 'closed' };

const label = 'font-mono text-[0.5rem] tracking-[0.3em] uppercase';
const pill = (on: boolean) => ({ border: `1px solid ${on ? '#C9A84C' : '#3D2F10'}`, color: on ? '#C9A84C' : '#7A6230', background: on ? 'rgba(201,168,76,0.06)' : 'transparent' });

async function api(path: string, init?: RequestInit) {
    const token = getAdminToken();
    if (!token) throw new Error('Session expired. Sign in again.');
    const res = await fetch(path, { ...init, headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
    return json;
}

export default function JobsTab() {
    const [view, setView] = useState<'musicians' | 'requests'>('requests');
    const [mStatus, setMStatus] = useState<'pending' | 'approved' | 'declined'>('pending');
    const [rStatus, setRStatus] = useState<'new' | 'passed_on' | 'closed'>('new');
    const [ms, setMs] = useState<M[] | null>(null);
    const [rs, setRs] = useState<R[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let alive = true;
        const url = view === 'musicians' ? `/api/admin/jobs?view=musicians&status=${mStatus}` : `/api/admin/jobs?view=requests&status=${rStatus}`;
        api(url).then(d => {
            if (!alive) return;
            setError(null);
            if (view === 'musicians') setMs(d.musicians as M[]); else setRs(d.requests as R[]);
        }).catch(e => { if (alive) { setError(e instanceof Error ? e.message : 'Could not load'); if (view === 'musicians') setMs([]); else setRs([]); } });
        return () => { alive = false; };
    }, [view, mStatus, rStatus, tick]);

    async function patch(body: object) {
        setBusy(true);
        try { await api('/api/admin/jobs', { method: 'PATCH', body: JSON.stringify(body) }); setTick(t => t + 1); }
        catch (e) { setError(e instanceof Error ? e.message : 'Could not update'); }
        setBusy(false);
    }

    const btn = 'font-mono text-[0.55rem] tracking-[0.3em] uppercase px-5 py-2.5 disabled:opacity-50';

    return (
        <div>
            <div className="flex flex-wrap gap-2 mt-8 mb-3" role="tablist" aria-label="Job board section">
                <button role="tab" aria-selected={view === 'requests'} onClick={() => setView('requests')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-4 py-2" style={pill(view === 'requests')}>Requests</button>
                <button role="tab" aria-selected={view === 'musicians'} onClick={() => setView('musicians')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-4 py-2" style={pill(view === 'musicians')}>Musicians</button>
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
                {view === 'requests'
                    ? (['new', 'passed_on', 'closed'] as const).map(s => <button key={s} onClick={() => setRStatus(s)} className="font-mono text-[0.5rem] tracking-[0.3em] uppercase px-3 py-1.5" style={pill(rStatus === s)}>{s.replace('_', ' ')}</button>)
                    : (['pending', 'approved', 'declined'] as const).map(s => <button key={s} onClick={() => setMStatus(s)} className="font-mono text-[0.5rem] tracking-[0.3em] uppercase px-3 py-1.5" style={pill(mStatus === s)}>{s}</button>)}
            </div>

            {error && <p role="alert" className="text-sm mb-4" style={{ color: '#ff9a7a' }}>{error}{error.includes('DATABASE_URL') ? ' Add it in Vercel to turn the job board on.' : ''}</p>}

            {view === 'requests' && (
                <ul className="grid gap-3">
                    {rs && !rs.length && !error && <li className="text-sm" style={{ color: '#7A6230' }}>No {rStatus.replace('_', ' ')} requests.</li>}
                    {rs?.map(r => (
                        <li key={r.id} className="p-5" style={{ border: '1px solid #3D2F10', background: 'rgba(8,2,5,0.6)' }}>
                            <p className="text-sm mb-2" style={{ color: '#8A8070' }}>
                                <strong style={{ color: '#C9A84C' }}>{r.from_name}</strong>{r.artist_name ? ` (${r.artist_name})` : ''} wants <strong style={{ color: '#fff' }}>{r.musician_name}</strong> · {new Date(r.created_at).toLocaleDateString()}
                            </p>
                            <p className="text-sm mb-3" style={{ color: '#CDBF98' }}>{r.message}</p>
                            <p className={label} style={{ color: '#7A6230' }}>Reach them at <a href={`mailto:${r.from_email}`} className="underline normal-case tracking-normal text-sm">{r.from_email}</a></p>
                            <div className="flex flex-wrap gap-3 mt-4">
                                {r.status !== 'passed_on' && <button disabled={busy} onClick={() => patch({ kind: 'request', id: r.id, status: 'passed_on' })} className={btn} style={{ background: '#C9A84C', color: '#0a0810' }}>Mark passed on</button>}
                                {r.status !== 'closed' && <button disabled={busy} onClick={() => patch({ kind: 'request', id: r.id, status: 'closed' })} className={btn} style={{ border: '1px solid #3D2F10', color: '#8A8070' }}>Close</button>}
                                {r.status !== 'new' && <button disabled={busy} onClick={() => patch({ kind: 'request', id: r.id, status: 'new' })} className={btn} style={{ border: '1px solid #3D2F10', color: '#8A8070' }}>Back to new</button>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {view === 'musicians' && (
                <ul className="grid gap-3">
                    {ms && !ms.length && !error && <li className="text-sm" style={{ color: '#7A6230' }}>No {mStatus} musicians.</li>}
                    {ms?.map(m => (
                        <li key={m.id} className="p-5" style={{ border: '1px solid #3D2F10', background: 'rgba(8,2,5,0.6)' }}>
                            <p className="text-lg text-gold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>{m.name} <span className="text-sm" style={{ color: '#8A8070' }}>{m.instruments.join(' · ')}{m.styles.length ? ` — ${m.styles.join(', ')}` : ''}</span></p>
                            <p className="text-sm my-2" style={{ color: '#CDBF98' }}>{m.bio}</p>
                            <p className="text-sm" style={{ color: '#8A8070' }}>
                                <a href={`mailto:${m.email}`} className="underline">{m.email}</a> · <a href={m.sample_url} target="_blank" rel="noopener noreferrer" className="underline">hear them</a> · {m.availability}{m.rate_note ? ` · pay: ${m.rate_note}` : ''}
                            </p>
                            <div className="flex flex-wrap gap-3 mt-4">
                                {m.status !== 'approved' && <button disabled={busy} onClick={() => patch({ kind: 'musician', id: m.id, action: 'approve' })} className={btn} style={{ background: '#C9A84C', color: '#0a0810' }}>Approve and list</button>}
                                {m.status !== 'declined' && <button disabled={busy} onClick={() => patch({ kind: 'musician', id: m.id, action: 'decline' })} className={btn} style={{ border: '1px solid #7a3030', color: '#e07a7a' }}>{m.status === 'approved' ? 'Take off the board' : 'Decline'}</button>}
                                {m.status === 'declined' && <button disabled={busy} onClick={() => patch({ kind: 'musician', id: m.id, action: 'reopen' })} className={btn} style={{ border: '1px solid #3D2F10', color: '#8A8070' }}>Back to pending</button>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
