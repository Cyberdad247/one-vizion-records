'use client';

import { useState } from 'react';

const TOOLS = ['Suno', 'Udio', 'Stable Audio', 'ElevenLabs Music', 'Other'];
const LINKS: { key: string; label: string; placeholder: string }[] = [
    { key: 'suno', label: 'Suno profile', placeholder: 'https://suno.com/@yourname' },
    { key: 'spotify', label: 'Spotify', placeholder: 'https://open.spotify.com/artist/...' },
    { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourname' },
    { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourname' },
    { key: 'website', label: 'Website', placeholder: 'https://' },
];

const field = 'w-full px-3 py-2.5 text-sm outline-none focus:border-[#C9A84C]';
const fieldStyle = { background: '#0c0a12', border: '1px solid #3D2F10', color: '#F5F0E8' } as const;
const label = 'block font-mono text-[0.55rem] tracking-[0.3em] uppercase mb-1.5';

export default function ApplyForm() {
    const [tools, setTools] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ref, setRef] = useState<string | null>(null);

    async function submit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const text = (k: string) => String(f.get(k) ?? '').trim();
        const links: Record<string, string> = {};
        for (const l of LINKS) if (text(`link_${l.key}`)) links[l.key] = text(`link_${l.key}`);
        const body = {
            company: text('company'),
            artistName: text('artistName'), contactName: text('contactName'), email: text('email'),
            genre: text('genre'), tagline: text('tagline'), bio: text('bio'),
            aiTools: tools, links,
            sampleUrls: [text('sample1'), text('sample2'), text('sample3')].filter(Boolean),
            wantsHumanMusician: f.get('wantsHumanMusician') === 'on',
            hasHumanCollaborator: f.get('hasHumanCollaborator') === 'on',
            rightsConfirmed: f.get('rightsConfirmed') === 'on',
            aiDisclosed: f.get('aiDisclosed') === 'on',
        };
        setBusy(true);
        setError(null);
        try {
            const res = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            const data = (await res.json().catch(() => ({}))) as { error?: string; ref?: string };
            if (res.ok) { setRef(data.ref ?? 'OVR'); }
            else setError(data.error ?? 'Something went wrong. Please try again.');
        } catch {
            setError('Could not reach the site. Check your connection.');
        }
        setBusy(false);
    }

    if (ref) {
        return (
            <div role="status" className="p-8 text-center" style={{ border: '1px solid #C9A84C', background: 'rgba(201,168,76,0.05)' }}>
                <h2 className="text-3xl uppercase tracking-[0.15em] text-gold mb-3" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>Application received</h2>
                <p style={{ color: '#CDBF98' }}>Thank you. We read every application and will email you at the address you gave.</p>
                <p className="font-mono text-xs mt-4" style={{ color: '#7A6230' }}>Reference {ref}</p>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className="grid gap-6" noValidate>
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
                <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <div><label className={label} style={{ color: '#7A6230' }} htmlFor="artistName">Artist name</label>
                    <input id="artistName" name="artistName" required maxLength={80} className={field} style={fieldStyle} /></div>
                <div><label className={label} style={{ color: '#7A6230' }} htmlFor="genre">Genre</label>
                    <input id="genre" name="genre" required maxLength={80} placeholder="Gospel trap, synthwave, afro-soul…" className={field} style={fieldStyle} /></div>
                <div><label className={label} style={{ color: '#7A6230' }} htmlFor="contactName">Your name</label>
                    <input id="contactName" name="contactName" required maxLength={80} autoComplete="name" className={field} style={fieldStyle} /></div>
                <div><label className={label} style={{ color: '#7A6230' }} htmlFor="email">Email</label>
                    <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className={field} style={fieldStyle} /></div>
            </div>

            <div><label className={label} style={{ color: '#7A6230' }} htmlFor="tagline">One-line tagline (optional)</label>
                <input id="tagline" name="tagline" maxLength={100} className={field} style={fieldStyle} /></div>

            <div><label className={label} style={{ color: '#7A6230' }} htmlFor="bio">Your sound and story</label>
                <textarea id="bio" name="bio" required rows={5} maxLength={1200} className={field} style={fieldStyle} /></div>

            <fieldset>
                <legend className={label} style={{ color: '#7A6230' }}>What do you make your music with?</legend>
                <div className="flex flex-wrap gap-3">
                    {TOOLS.map(t => (
                        <label key={t} className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: '#CDBF98' }}>
                            <input type="checkbox" checked={tools.includes(t)} onChange={ev => setTools(ev.target.checked ? [...tools, t] : tools.filter(x => x !== t))} />
                            {t}
                        </label>
                    ))}
                </div>
            </fieldset>

            <fieldset className="grid gap-3">
                <legend className={label} style={{ color: '#7A6230' }}>Songs we can hear (1 to 3 links)</legend>
                {[1, 2, 3].map(n => (
                    <input key={n} name={`sample${n}`} type="url" aria-label={`Sample song link ${n}`} placeholder="https://suno.com/song/…" maxLength={300} className={field} style={fieldStyle} />
                ))}
            </fieldset>

            <fieldset className="grid gap-3 md:grid-cols-2">
                <legend className={label} style={{ color: '#7A6230' }}>Where to find you (optional)</legend>
                {LINKS.map(l => (
                    <input key={l.key} name={`link_${l.key}`} type="url" aria-label={l.label} placeholder={`${l.label}: ${l.placeholder}`} maxLength={300} className={field} style={fieldStyle} />
                ))}
            </fieldset>

            <fieldset className="grid gap-3" style={{ borderTop: '1px solid #3D2F10', paddingTop: '1.25rem' }}>
                <legend className={label} style={{ color: '#7A6230' }}>Real musicians</legend>
                <label className="flex items-start gap-3 text-sm cursor-pointer" style={{ color: '#CDBF98' }}>
                    <input type="checkbox" name="wantsHumanMusician" className="mt-1" />
                    I would like a real musician (player, producer or vocalist) to work on my music.
                </label>
                <label className="flex items-start gap-3 text-sm cursor-pointer" style={{ color: '#CDBF98' }}>
                    <input type="checkbox" name="hasHumanCollaborator" className="mt-1" />
                    I already work with a real musician.
                </label>
            </fieldset>

            <fieldset className="grid gap-3" style={{ borderTop: '1px solid #3D2F10', paddingTop: '1.25rem' }}>
                <legend className={label} style={{ color: '#7A6230' }}>Rights</legend>
                <p className="text-sm" style={{ color: '#8A8070' }}>Read the <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#C9A84C' }}>terms in plain words</a> first.</p>
                <label className="flex items-start gap-3 text-sm cursor-pointer" style={{ color: '#CDBF98' }}>
                    <input type="checkbox" name="rightsConfirmed" required className="mt-1" />
                    I have the right to release the songs I shared commercially, under the terms of the tool I made them with.
                </label>
                <label className="flex items-start gap-3 text-sm cursor-pointer" style={{ color: '#CDBF98' }}>
                    <input type="checkbox" name="aiDisclosed" required className="mt-1" />
                    I am happy to be listed on the label as an AI artist.
                </label>
            </fieldset>

            {error && <p role="alert" className="text-sm" style={{ color: '#ff7a7a' }}>{error}</p>}

            <button
                type="submit"
                disabled={busy}
                className="justify-self-start font-mono text-[0.65rem] tracking-[0.4em] uppercase px-10 py-4 transition-opacity disabled:opacity-50"
                style={{ background: '#C9A84C', color: '#0a0810' }}
            >
                {busy ? 'Sending…' : 'Send application'}
            </button>
        </form>
    );
}
