'use client';

import { useEffect, useState } from 'react';
import { INSTRUMENTS } from '@/lib/musician-options';

type M = { id: string; name: string; instruments: string[]; styles: string[]; bio: string; sample_url: string; availability: string; rate_note: string | null };
type Mode = 'browse' | 'list' | 'ask';

const field = 'w-full mt-1 px-3 py-3 text-base rounded-md';
const fieldStyle = { background: '#0c0a12', border: '2px solid #3D2F10', color: '#F5F0E8' } as const;
const lab = 'block text-sm font-semibold mt-5';

export default function JobBoard() {
    const [mode, setMode] = useState<Mode>('browse');
    const [open, setOpen] = useState(true);
    const [list, setList] = useState<M[] | null>(null);
    const [filter, setFilter] = useState<string | null>(null);
    const [target, setTarget] = useState<M | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // musician form
    const [name, setName] = useState(''); const [email, setEmail] = useState('');
    const [inst, setInst] = useState<string[]>([]); const [styles, setStyles] = useState('');
    const [bio, setBio] = useState(''); const [sample, setSample] = useState('');
    const [avail, setAvail] = useState('open'); const [rate, setRate] = useState('');
    const [mine, setMine] = useState(false); const [trap, setTrap] = useState('');
    // ask form
    const [fName, setFName] = useState(''); const [fEmail, setFEmail] = useState('');
    const [artist, setArtist] = useState(''); const [msg, setMsg] = useState('');

    useEffect(() => {
        let alive = true;
        fetch('/api/jobs/musicians',{signal: AbortSignal.timeout(10000)}).then(r => r.json()).then(d => { if (alive) { setList(d.musicians ?? []); setOpen(d.open === true); } }).catch(() => { if (alive) {setOpen(false);setList([]);} });
        return () => { alive = false; };
    }, []);

    function go(m: Mode) { setMode(m); setErr(null); setDone(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }

    async function post(url: string, body: unknown, ok: string) {
        setBusy(true); setErr(null);
        try {
            const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) { setErr(data.error ?? 'Something went wrong. Try again.'); setBusy(false); return; }
            setDone(ok);
        } catch { setErr('No connection. Try again.'); }
        setBusy(false);
    }

    const shown = (list ?? []).filter(m => !filter || m.instruments.includes(filter));

    if (done) {
        return (
            <div role="status" className="p-6 rounded-lg" style={{ border: '2px solid #34d399', background: 'rgba(52,211,153,0.06)' }}>
                <h2 className="text-2xl mb-2 text-white" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>Got it!</h2>
                <p className="text-lg mb-5" style={{ color: '#E8DDB8' }}>{done}</p>
                <button onClick={() => go('browse')} className="min-h-12 px-6 text-base font-bold rounded-full" style={{ background: '#C9A84C', color: '#0a0810' }}>Back to the board</button>
            </div>
        );
    }

    if (mode === 'list') {
        return (
            <form onSubmit={e => { e.preventDefault(); post('/api/jobs/musicians', { name, email, instruments: inst, styles, bio, sampleUrl: sample, availability: avail, rateNote: rate, termsOk: mine, company: trap }, 'Your profile is with the label team. When they approve it, you show up on the board.'); }} className="max-w-xl">
                <h2 className="text-2xl text-white mb-1" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>List yourself as a musician</h2>
                <p style={{ color: '#8A8070' }}>Takes about two minutes. Your email stays private.</p>
                <label className={lab} style={{ color: '#E8DDB8' }}>Your name or stage name
                    <input className={field} style={fieldStyle} value={name} onChange={e => setName(e.target.value)} maxLength={80} required />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>Your email (we never show it)
                    <input type="email" className={field} style={fieldStyle} value={email} onChange={e => setEmail(e.target.value)} maxLength={200} required />
                </label>
                <fieldset className="mt-5"><legend className="text-sm font-semibold" style={{ color: '#E8DDB8' }}>What do you do? Pick up to 6.</legend>
                    <div className="flex flex-wrap gap-2 mt-2">
                        {INSTRUMENTS.map(i => {
                            const on = inst.includes(i);
                            return <button type="button" key={i} aria-pressed={on} onClick={() => setInst(p => on ? p.filter(x => x !== i) : p.length < 6 ? [...p, i] : p)} className="min-h-11 px-4 rounded-full text-base" style={{ border: `2px solid ${on ? '#C9A84C' : '#3D2F10'}`, background: on ? 'rgba(201,168,76,0.18)' : 'transparent', color: on ? '#fff' : '#CDBF98' }}>{i}</button>;
                        })}
                    </div>
                </fieldset>
                <label className={lab} style={{ color: '#E8DDB8' }}>Styles you like (separate with commas)
                    <input className={field} style={fieldStyle} value={styles} onChange={e => setStyles(e.target.value)} placeholder="Gospel, trap, soul" maxLength={150} />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>Tell us about you
                    <textarea className={field} style={fieldStyle} rows={4} value={bio} onChange={e => setBio(e.target.value)} maxLength={600} required />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>A link where we can hear you play (https://…)
                    <input type="url" className={field} style={fieldStyle} value={sample} onChange={e => setSample(e.target.value)} placeholder="https://" maxLength={300} required />
                </label>
                <div className="grid grid-cols-2 gap-3">
                    <label className={lab} style={{ color: '#E8DDB8' }}>Right now I am
                        <select className={field} style={fieldStyle} value={avail} onChange={e => setAvail(e.target.value)}><option value="open">Open for work</option><option value="busy">Busy</option></select>
                    </label>
                    <label className={lab} style={{ color: '#E8DDB8' }}>Pay note (optional)
                        <input className={field} style={fieldStyle} value={rate} onChange={e => setRate(e.target.value)} placeholder="Ask me" maxLength={100} />
                    </label>
                </div>
                <label className="flex gap-3 mt-6 text-base" style={{ color: '#E8DDB8' }}>
                    <input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} className="mt-1 w-5 h-5" />
                    <span>The playing I shared is mine.</span>
                </label>
                <div aria-hidden="true" className="absolute -left-[9999px]"><input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></div>
                {err && <p role="alert" className="mt-4 text-base" style={{ color: '#ff9a7a' }}>{err}</p>}
                <div className="flex gap-3 mt-6">
                    <button disabled={busy} className="min-h-12 px-6 text-base font-bold rounded-full disabled:opacity-60" style={{ background: '#C9A84C', color: '#0a0810' }}>{busy ? 'Sending…' : 'Send my profile'}</button>
                    <button type="button" onClick={() => go('browse')} className="min-h-12 px-6 text-base font-semibold rounded-full" style={{ border: '2px solid #3D2F10', color: '#CDBF98' }}>Cancel</button>
                </div>
            </form>
        );
    }

    if (mode === 'ask' && target) {
        return (
            <form onSubmit={e => { e.preventDefault(); post('/api/jobs/request', { musicianId: target.id, fromName: fName, fromEmail: fEmail, artistName: artist, message: msg, company: trap }, `The label team will pass your message to ${target.name} and help you two get in touch.`); }} className="max-w-xl">
                <h2 className="text-2xl text-white mb-1" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>Ask {target.name} to work with you</h2>
                <p style={{ color: '#8A8070' }}>Your message goes to the label team first. They pass it on and help you connect.</p>
                <label className={lab} style={{ color: '#E8DDB8' }}>Your name
                    <input className={field} style={fieldStyle} value={fName} onChange={e => setFName(e.target.value)} maxLength={80} required />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>Your email
                    <input type="email" className={field} style={fieldStyle} value={fEmail} onChange={e => setFEmail(e.target.value)} maxLength={200} required />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>Your artist name (optional)
                    <input className={field} style={fieldStyle} value={artist} onChange={e => setArtist(e.target.value)} maxLength={80} />
                </label>
                <label className={lab} style={{ color: '#E8DDB8' }}>What do you need?
                    <textarea className={field} style={fieldStyle} rows={5} value={msg} onChange={e => setMsg(e.target.value)} placeholder="I made a song with AI and I need a real drummer for the chorus…" maxLength={800} required />
                </label>
                <div aria-hidden="true" className="absolute -left-[9999px]"><input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></div>
                {err && <p role="alert" className="mt-4 text-base" style={{ color: '#ff9a7a' }}>{err}</p>}
                <div className="flex gap-3 mt-6">
                    <button disabled={busy} className="min-h-12 px-6 text-base font-bold rounded-full disabled:opacity-60" style={{ background: '#C9A84C', color: '#0a0810' }}>{busy ? 'Sending…' : 'Send message'}</button>
                    <button type="button" onClick={() => go('browse')} className="min-h-12 px-6 text-base font-semibold rounded-full" style={{ border: '2px solid #3D2F10', color: '#CDBF98' }}>Cancel</button>
                </div>
            </form>
        );
    }

    return (
        <div>
            {open && list && <>
            <div className="grid gap-3 sm:grid-cols-2 mb-8">
                <button onClick={() => go('list')} className="p-5 text-left rounded-lg" style={{ border: '2px solid #22d3ee', background: 'rgba(34,211,238,0.07)' }}>
                    <span className="block text-xl font-bold text-white mb-1">I&rsquo;m a musician</span>
                    <span className="block text-base" style={{ color: '#CDBF98' }}>List yourself so artists can ask you to play.</span>
                </button>
                <a href="#board" className="p-5 text-left rounded-lg block" style={{ border: '2px solid #C9A84C', background: 'rgba(201,168,76,0.07)' }}>
                    <span className="block text-xl font-bold text-white mb-1">I need a musician</span>
                    <span className="block text-base" style={{ color: '#CDBF98' }}>Look through the board and tap &ldquo;Ask to work together&rdquo;.</span>
                </a>
            </div>

            <h2 id="board" className="font-mono text-[0.65rem] tracking-[0.35em] uppercase mb-3" style={{ color: '#C9A84C' }}>The board</h2>
            <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter by what they play">
                <button aria-pressed={!filter} onClick={() => setFilter(null)} className="min-h-11 px-4 rounded-full text-base" style={{ border: `2px solid ${!filter ? '#C9A84C' : '#3D2F10'}`, color: !filter ? '#fff' : '#CDBF98' }}>Everyone</button>
                {INSTRUMENTS.filter(i => (list ?? []).some(m => m.instruments.includes(i))).map(i => (
                    <button key={i} aria-pressed={filter === i} onClick={() => setFilter(f => f === i ? null : i)} className="min-h-11 px-4 rounded-full text-base" style={{ border: `2px solid ${filter === i ? '#C9A84C' : '#3D2F10'}`, color: filter === i ? '#fff' : '#CDBF98' }}>{i}</button>
                ))}
            </div>

            </>}
            {!open && <p role="status" className="p-4 rounded-lg text-base" style={{ border: '1px solid #3D2F10', color: '#E8DDB8' }}>The musician board is unavailable. Please check back later.</p>}
            {open && list === null && <p style={{ color: '#8A8070' }}>Loading…</p>}
            {open && list && !shown.length && (
                <p className="p-4 rounded-lg text-base" style={{ border: '1px solid #3D2F10', color: '#E8DDB8' }}>
                    {filter ? `No ${filter.toLowerCase()} players yet.` : 'No musicians yet. Be the first one on the board!'}
                </p>
            )}
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {shown.map(m => (
                    <li key={m.id} className="min-w-0 p-4 rounded-lg flex flex-col" style={{ border: '2px solid #3D2F10', background: 'rgba(8,2,5,0.7)' }}>
                        <div className="flex items-center justify-between gap-2 mb-1">
                            <h3 className="text-xl font-semibold text-white">{m.name}</h3>
                            <span className="text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-full" style={{ background: m.availability === 'open' ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.12)', color: m.availability === 'open' ? '#34d399' : '#f87171' }}>{m.availability === 'open' ? 'Open' : 'Busy'}</span>
                        </div>
                        <p className="text-sm mb-2" style={{ color: '#C9A84C' }}>{m.instruments.join(' · ')}{m.styles.length ? ` — ${m.styles.join(', ')}` : ''}</p>
                        <p className="text-base mb-3" style={{ color: '#CDBF98' }}>{m.bio}</p>
                        {m.rate_note && <p className="text-sm mb-3" style={{ color: '#8A8070' }}>Pay: {m.rate_note}</p>}
                        <div className="mt-auto flex flex-wrap gap-2">
                            <a href={m.sample_url} target="_blank" rel="noopener noreferrer" className="min-h-11 inline-flex items-center px-4 rounded-full text-base font-semibold" style={{ border: '2px solid #9C7A2C', color: '#F6DC8A' }}>Hear them ↗</a>
                            <button onClick={() => { setTarget(m); go('ask'); }} className="min-h-11 px-4 rounded-full text-base font-bold" style={{ background: '#C9A84C', color: '#0a0810' }}>Ask to work together</button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
