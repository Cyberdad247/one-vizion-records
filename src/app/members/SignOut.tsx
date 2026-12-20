'use client';

export default function SignOut() {
    return (
        <button
            type="button"
            onClick={async () => {
                await fetch('/api/members/logout', { method: 'POST' }).catch(() => null);
                window.location.assign('/members');
            }}
            className="font-mono text-[0.55rem] tracking-[0.35em] uppercase px-4 py-2"
            style={{ border: '1px solid #7A6230', color: '#C9A84C' }}
        >
            Sign out
        </button>
    );
}
