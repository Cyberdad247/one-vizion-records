import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import JobBoard from './JobBoard';

export const metadata: Metadata = seo('/jobs','Job Board · One Vizion Records','Real musicians for hire, and artists who need them. List yourself as a musician, or find a player for your song.');

export default function JobsPage() {
    return (
        <div className="min-h-screen px-4 sm:px-6 lg:px-16 pt-24 pb-24" style={{ background: 'var(--void)' }}>
            <div className="max-w-4xl mx-auto">
                <p className="font-mono text-[0.6rem] tracking-[0.4em] uppercase mb-3" style={{ color: '#9C7A2C' }}>Real people behind the music</p>
                <h1 className="text-4xl sm:text-6xl uppercase tracking-wider text-gold mb-4" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                    Job Board
                </h1>
                <p className="text-lg sm:text-xl leading-relaxed mb-8 max-w-2xl" style={{ color: '#CDBF98', fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>
                    AI artists can team up with real players. Singers, guitarists, drummers and producers can list themselves here and get asked to work on songs.
                </p>
                <JobBoard />
            </div>
        </div>
    );
}
