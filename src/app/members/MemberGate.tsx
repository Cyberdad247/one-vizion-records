'use client';

import { useState } from 'react';

export default function MemberGate({ next }: { next: string | null }) {
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const res = await fetch('/api/members/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code }),
            });
            if (res.ok) {
                window.location.assign(next ?? '/members');
                return;
            }
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            setError(data.error ?? 'That code did not work');
        } catch {
            setError('Could not reach the site. Check your connection.');
        }
        setBusy(false);
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-3">
            <label htmlFor="member-code" className="sr-only">Access code</label>
            <input
                id="member-code"
                value={code}
                onChange={e => setCode(e.target.value)}
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Access code"
                className="px-4 py-4 text-center text-lg tracking-[0.2em] bg-transparent outline-none focus:ring-1"
                style={{ border: '1px solid #D4AF37', color: '#F6DC8A' }}
                required
            />
            <button
                type="submit"
                disabled={busy || !code.trim()}
                className="font-mono text-xs tracking-[0.35em] uppercase px-6 py-4 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#F6DC8A,#D4AF37 55%,#8A6A1C)', color: '#12030a' }}
            >
                {busy ? 'Checking…' : 'Unlock'}
            </button>
            {error && <p role="alert" className="text-sm" style={{ color: '#F6A08A' }}>{error}</p>}
        </form>
    );
}
