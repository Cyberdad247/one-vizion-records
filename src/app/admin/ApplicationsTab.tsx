'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAdminToken } from '@/lib/admin-client';

// Applications: AI artists who want to sign. Review, approve (creates their artist page), waitlist or decline.

type App = {
    id: string; created_at: string; status: 'pending' | 'approved' | 'declined' | 'waitlist';
    artist_name: string; contact_name: string; email: string; genre: string; tagline: string | null; bio: string;
    ai_tools: string[]; links: Record<string, string>; sample_urls: string[];
    wants_human_musician: boolean; has_human_collaborator: boolean;
    admin_notes: string | null; artist_slug: string | null;
};

const FILTERS = ['pending', 'waitlist', 'approved', 'declined'] as const;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const label = 'font-mono text-[0.5rem] tracking-[0.3em] uppercase';

async function api(path: string, init?: RequestInit) {
    const token = getAdminToken();
    if (!token) throw new Error('Session expired. Sign in again.');
    const res = await fetch(path, { ...init, headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
    return json;
}

export default function ApplicationsTab() {
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>('pending');
    const [apps, setApps] = useState<App[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [open, setOpen] = useState<string | null>(null);
    const [slug, setSlug] = useState('');
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const data = await api(`/api/admin/applications?status=${filter}`);
            setApps(data.applications as App[]);
        } catch (e) {
            setApps([]);
            setError(e instanceof Error ? e.message : 'Could not load applications');
        }
    }, [filter]);

    useEffect(() => {
        let alive = true;
        api(`/api/admin/applications?status=${filter}`)
            .then(d => { if (alive) { setError(null); setApps(d.applications as App[]); } })
            .catch(e => { if (alive) { setApps([]); setError(e instanceof Error ? e.message : 'Could not load applications'); } });
        return () => { alive = false; };
    }, [filter]);

    function openApp(a: App) {
        setOpen(open === a.id ? null : a.id);
        setSlug(a.artist_slug ?? a.artist_name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60));
        setNotes(a.admin_notes ?? '');
        setMsg(null);
    }

    async function act(a: App, action: 'approve' | 'decline' | 'waitlist' | 'reopen') {
        if (action === 'approve' && !SLUG_RE.test(slug)) { setMsg('The page address can use lowercase letters, numbers and dashes only.'); return; }
        setBusy(true);
        setMsg(null);
        try {
            await api(`/api/admin/applications/${a.id}`, { method: 'PATCH', body: JSON.stringify({ action, slug: action === 'approve' ? slug : undefined, notes }) });
            setOpen(null);
            await load();
        } catch (e) {
            setMsg(e instanceof Error ? e.message : 'Could not update');
        }
        setBusy(false);
    }

    return (
        <div>
            <div className="flex flex-wrap gap-2 mt-8 mb-6" role="tablist" aria-label="Application status">
                {FILTERS.map(f => (
                    <button key={f} role="tab" aria-selected={filter === f} onClick={() => { setFilter(f); setOpen(null); }}
                        className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-4 py-2"
                        style={{ border: `1px solid ${filter === f ? '#C9A84C' : '#3D2F10'}`, color: filter === f ? '#C9A84C' : '#7A6230', background: filter === f ? 'rgba(201,168,76,0.06)' : 'transparent' }}>
                        {f}
                    </button>
                ))}
            </div>

            {error && <p role="alert" className="text-sm mb-4" style={{ color: '#ff9a7a' }}>{error}{error.includes('DATABASE_URL') ? ' Add it in Vercel to turn applications on.' : ''}</p>}
            {apps === null && <p className="text-sm" style={{ color: '#7A6230' }}>Loading…</p>}
            {apps && !apps.length && !error && <p className="text-sm" style={{ color: '#7A6230' }}>No {filter} applications.</p>}

            <ul className="grid gap-3">
                {apps?.map(a => (
                    <li key={a.id} style={{ border: '1px solid #3D2F10', background: 'rgba(8,2,5,0.6)' }}>
                        <button onClick={() => openApp(a)} className="w-full text-left px-5 py-4 flex flex-wrap items-center justify-between gap-3" aria-expanded={open === a.id}>
                            <span>
                                <span className="text-lg text-gold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>{a.artist_name}</span>
                                <span className="ml-3 text-sm" style={{ color: '#8A8070' }}>{a.genre}</span>
                            </span>
                            <span className="flex items-center gap-3">
                                {a.wants_human_musician && <span className={label} style={{ color: '#34d399' }}>wants a musician</span>}
                                <span className={label} style={{ color: '#7A6230' }}>{new Date(a.created_at).toLocaleDateString()}</span>
                            </span>
                        </button>

                        {open === a.id && (
                            <div className="px-5 pb-5 grid gap-4" style={{ borderTop: '1px solid #1a0f00' }}>
                                <p className="pt-4 text-sm" style={{ color: '#CDBF98' }}>{a.tagline ? <em>&ldquo;{a.tagline}&rdquo; · </em> : null}{a.bio}</p>
                                <dl className="grid gap-2 text-sm md:grid-cols-2" style={{ color: '#8A8070' }}>
                                    <div><dt className={label} style={{ color: '#7A6230' }}>Contact</dt><dd>{a.contact_name} · <a href={`mailto:${a.email}`} className="underline">{a.email}</a></dd></div>
                                    <div><dt className={label} style={{ color: '#7A6230' }}>Made with</dt><dd>{a.ai_tools.join(', ')}</dd></div>
                                    <div><dt className={label} style={{ color: '#7A6230' }}>Real musicians</dt><dd>{a.wants_human_musician ? 'Wants one' : 'Does not need one'}{a.has_human_collaborator ? ' · already has a collaborator' : ''}</dd></div>
                                    <div><dt className={label} style={{ color: '#7A6230' }}>Links</dt><dd>{Object.entries(a.links).map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener noreferrer" className="underline mr-3">{k}</a>)}{!Object.keys(a.links).length && 'None'}</dd></div>
                                </dl>
                                <div>
                                    <p className={label} style={{ color: '#7A6230' }}>Songs to hear</p>
                                    <ul className="mt-1 grid gap-1 text-sm">{a.sample_urls.map(u => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="underline break-all" style={{ color: '#C9A84C' }}>{u}</a></li>)}</ul>
                                </div>
                                <div className="grid gap-3 md:grid-cols-2">
                                    <div>
                                        <label htmlFor={`slug-${a.id}`} className={label} style={{ color: '#7A6230' }}>Page address (/artists/…)</label>
                                        <input id={`slug-${a.id}`} value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} maxLength={60} disabled={a.status === 'approved'}
                                            className="w-full mt-1 px-3 py-2 text-sm" style={{ background: '#0c0a12', border: '1px solid #3D2F10', color: '#F5F0E8' }} />
                                    </div>
                                    <div>
                                        <label htmlFor={`notes-${a.id}`} className={label} style={{ color: '#7A6230' }}>Private notes</label>
                                        <input id={`notes-${a.id}`} value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000}
                                            className="w-full mt-1 px-3 py-2 text-sm" style={{ background: '#0c0a12', border: '1px solid #3D2F10', color: '#F5F0E8' }} />
                                    </div>
                                </div>
                                {msg && <p role="alert" className="text-sm" style={{ color: '#ff9a7a' }}>{msg}</p>}
                                <div className="flex flex-wrap gap-3">
                                    {a.status !== 'approved' && <button disabled={busy} onClick={() => act(a, 'approve')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-5 py-2.5 disabled:opacity-50" style={{ background: '#C9A84C', color: '#0a0810' }}>Approve and publish page</button>}
                                    {a.status !== 'waitlist' && a.status !== 'approved' && <button disabled={busy} onClick={() => act(a, 'waitlist')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-5 py-2.5 disabled:opacity-50" style={{ border: '1px solid #C9A84C', color: '#C9A84C' }}>Waitlist</button>}
                                    {a.status !== 'declined' && <button disabled={busy} onClick={() => act(a, 'decline')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-5 py-2.5 disabled:opacity-50" style={{ border: '1px solid #7a3030', color: '#e07a7a' }}>{a.status === 'approved' ? 'Take page down' : 'Decline'}</button>}
                                    {(a.status === 'declined' || a.status === 'waitlist') && <button disabled={busy} onClick={() => act(a, 'reopen')} className="font-mono text-[0.55rem] tracking-[0.3em] uppercase px-5 py-2.5 disabled:opacity-50" style={{ border: '1px solid #3D2F10', color: '#8A8070' }}>Back to pending</button>}
                                </div>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
