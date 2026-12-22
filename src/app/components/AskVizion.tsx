'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LABEL_LINKS } from '@/lib/label-links';

type Msg = { role: 'user' | 'assistant'; content: string };

const HIDDEN = ['/admin', '/login'];
const STARTERS = ['Play music', 'How do I vote?', 'How do I join the label?', 'I need a musician'];
const GREETING: Msg = { role: 'assistant', content: "I'm Vizion. I can show you around, introduce the artists and point you to the newest songs. What are you in the mood for?" };
const OUTSIDE = new Set<string>([LABEL_LINKS.youtube, LABEL_LINKS.suno]);

/** Plain text with [label](href) links. Only site paths and the label's YouTube and Suno become links. */
function Rich({ text, onNav }: { text: string; onNav: () => void }) {
    const parts: React.ReactNode[] = [];
    const re = /\[([^\]\n]{1,80})\]\(([^)\s]{1,200})\)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    let k = 0;
    while ((m = re.exec(text))) {
        parts.push(text.slice(last, m.index).replace(/\*\*/g, ''));
        const [, label, href] = m;
        if (/^\/(?!\/)[\w\-./?=&#]*$/.test(href)) {
            parts.push(<Link key={k++} href={href} onClick={onNav} className="underline" style={{ color: '#F6DC8A' }}>{label}</Link>);
        } else if (OUTSIDE.has(href)) {
            parts.push(<a key={k++} href={href} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#F6DC8A' }}>{label} ↗</a>);
        } else {
            parts.push(label);
        }
        last = m.index + m[0].length;
    }
    parts.push(text.slice(last).replace(/\*\*/g, ''));
    return <>{parts}</>;
}

export default function AskVizion() {
    const pathname = usePathname();
    const [directory,setDirectory]=useState(false);
    const [enabled, setEnabled] = useState(false);
    const [open, setOpen] = useState(false);
    const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
    const [input, setInput] = useState('');
    const [busy, setBusy] = useState(false);
    const list = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetch('/api/concierge').then(r => r.json()).then(d => {setDirectory(d.mode==='directory');if(d.mode==='directory')setMsgs([{role:'assistant',content:'I’m the directory guide. Choose music, artists, membership or voting for a quick link. Live AI chat is offline.'}]);setEnabled(!!d.enabled)}).catch(() => setEnabled(false));
    }, []);
    // Other parts of the site (the tour) can open the chat with: window.dispatchEvent(new CustomEvent('ovr:open-guide')).
    useEffect(() => {
        const openIt = () => setOpen(true);
        window.addEventListener('ovr:open-guide', openIt);
        return () => window.removeEventListener('ovr:open-guide', openIt);
    }, []);
    useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs, open]);
    useEffect(() => { if (open) field.current?.focus(); }, [open]);
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    if (!enabled || HIDDEN.some(p => pathname.startsWith(p))) return null;

    async function ask(q: string) {
        const question = q.trim().slice(0, 600);
        if (!question || busy) return;
        const history: Msg[] = [...msgs.filter(m => m !== GREETING), { role: 'user', content: question }];
        setMsgs([...msgs, { role: 'user', content: question }, { role: 'assistant', content: '' }]);
        setInput('');
        setBusy(true);
        const write = (content: string) => setMsgs(cur => [...cur.slice(0, -1), { role: 'assistant', content }]);
        try {
            const res = await fetch('/api/concierge', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history }),
            });
            if (!res.ok || !res.body) {
                const d = (await res.json().catch(() => ({}))) as { error?: string };
                write(d.error ?? 'The guide is having trouble right now.');
            } else {
                const reader = res.body.getReader();
                const dec = new TextDecoder();
                let text = '';
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    text += dec.decode(value, { stream: true });
                    write(text);
                }
                if (!text.trim()) write("I couldn't come up with an answer. Try asking another way.");
            }
        } catch {
            write('Could not reach the guide. Check your connection.');
        }
        setBusy(false);
    }

    return (
        <>
            {open && (
                <div
                    role="dialog"
                    aria-label="Ask Vizion, the site guide"
                    className="fixed z-[60] flex flex-col right-3 sm:right-6 w-[min(92vw,380px)] h-[min(58dvh,560px)]"
                    style={{ bottom: 'calc(180px + env(safe-area-inset-bottom, 0px))', background: 'rgba(14,3,9,.97)', border: '1px solid #D4AF37', boxShadow: '0 20px 60px rgba(0,0,0,.6)' }}
                >
                    <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #3D0711' }}>
                        <span className="font-serif text-lg text-gold">{directory?'Vizion · Directory':'Ask Vizion'}</span>
                        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="px-2 text-lg" style={{ color: '#C9A84C' }}>✕</button>
                    </div>
                    <div ref={list} className="flex-1 overflow-y-auto px-4 py-3 space-y-3" aria-live="polite">
                        {msgs.map((m, i) => (
                            <p
                                key={i}
                                className={`text-sm leading-relaxed whitespace-pre-wrap px-3 py-2 ${m.role === 'user' ? 'ml-8' : 'mr-6'}`}
                                style={m.role === 'user'
                                    ? { background: '#3D0711', color: '#F5F0E8' }
                                    : { background: 'rgba(212,175,55,.08)', color: '#F5F0E8', border: '1px solid rgba(212,175,55,.25)' }}
                            >
                                {m.content ? <Rich text={m.content} onNav={() => setOpen(false)} /> : <span style={{ opacity: 0.6 }}>…</span>}
                            </p>
                        ))}
                        {msgs.length === 1 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                                {STARTERS.map(s => (
                                    <button key={s} type="button" onClick={() => ask(s)} className="text-xs px-3 py-1.5" style={{ border: '1px solid #7A6230', color: '#F6DC8A' }}>{s}</button>
                                ))}
                            </div>
                        )}
                    </div>
                    <form
                        onSubmit={e => { e.preventDefault(); ask(input); }}
                        className="flex gap-2 p-3"
                        style={{ borderTop: '1px solid #3D0711' }}
                    >
                        <label htmlFor="ask-vizion" className="sr-only">Your question</label>
                        <input
                            id="ask-vizion"
                            ref={field}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            maxLength={600}
                            placeholder="Ask about artists, songs, the app…"
                            className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm outline-none"
                            style={{ border: '1px solid #7A6230', color: '#F5F0E8' }}
                        />
                        <button type="submit" disabled={busy || !input.trim()} className="px-4 text-xs font-mono uppercase tracking-widest disabled:opacity-50" style={{ background: '#D4AF37', color: '#12030a' }}>
                            Ask
                        </button>
                    </form>
                </div>
            )}
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                aria-expanded={open}
                aria-label={open ? 'Close the site guide' : 'Ask Vizion, the site guide'}
                className="fixed z-[60] right-3 sm:right-6 flex items-center gap-2 pl-3 pr-4 py-3 rounded-full transition-transform hover:scale-105"
                style={{ bottom: 'calc(116px + env(safe-area-inset-bottom, 0px))', background: 'linear-gradient(135deg,#F6DC8A,#D4AF37 55%,#8A6A1C)', color: '#12030a', boxShadow: '0 8px 24px rgba(0,0,0,.5)' }}
            >
                <span aria-hidden="true" className="text-lg leading-none">✦</span>
                <span className="font-mono text-[0.65rem] tracking-[0.25em] uppercase">{open ? 'Close' : directory?'Guide':'Ask Vizion'}</span>
            </button>
        </>
    );
}
