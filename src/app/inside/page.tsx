import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import Tour from './Tour';

export const metadata: Metadata = seo('/inside','Walk inside · One Vizion Records','Take a tour of the label. Nine rooms: listen, play, vote, join, and find real musicians. Tap a room to see what it is for.');

export default function InsidePage() {
    return (
        <div className="min-h-screen px-4 sm:px-6 lg:px-16 pt-24 pb-24" style={{ background: 'var(--void)' }}>
            <div className="max-w-5xl mx-auto">
                <p className="font-mono text-[0.6rem] tracking-[0.4em] uppercase mb-3" style={{ color: '#9C7A2C' }}>The tour</p>
                <h1 className="text-4xl sm:text-6xl uppercase tracking-wider text-gold mb-4" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                    Walk inside
                </h1>
                <p className="text-lg sm:text-xl leading-relaxed mb-8 max-w-2xl" style={{ color: '#CDBF98', fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>
                    One Vizion Records is like a building with a room for everything. Tell us what you want to do, or tap any room.
                </p>
                <Tour />
            </div>
        </div>
    );
}
