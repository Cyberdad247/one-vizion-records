import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-6 text-center">
            <h1 className="text-4xl font-serif text-gold">That room is not in the building</h1>
            <p className="text-sm" style={{ color: '#F5F0E8' }}>The page you asked for does not exist.</p>
            <div className="flex gap-4 font-mono text-xs tracking-[0.25em] uppercase" style={{ color: '#F6DC8A' }}>
                <Link href="/christmas26" className="underline">Christmas 26</Link>
                <Link href="/" className="underline">Back to the venue</Link>
            </div>
        </div>
    );
}
