import type { Metadata } from 'next';
import ParallaxHero from '@/app/components/ParallaxHero';
import { CONCERT } from '@/data/concert';
import { SECTIONS } from '@/data/concert-videos';
import { getConcertParts, getSharedDriveParts } from '@/lib/concert-parts';
import ConcertParts from './ConcertParts';

const description = 'Watch the Christmas 26 animated concert: six parts, 24 songs and the skits. Play any song on its own.';

export const metadata: Metadata = {
    title: 'Christmas 26 · ONE VIZION RECORDS',
    description,
    openGraph: { title: 'Christmas 26: The Animated Concert', description, images: ['/concert/parts/1.jpg'] },
};

// New uploads appear within about five minutes.
export const revalidate = 300;

export default async function ChristmasPage() {
    const parts = await getConcertParts();
    const drive = await getSharedDriveParts(parts);
    return (
        <div className="min-h-screen text-white">
            <ParallaxHero eyebrow={CONCERT.subtitle} title={CONCERT.title}>
                <p className="mt-4 font-serif italic text-lg" style={{ color: '#F6DC8A' }}>{CONCERT.tagline}</p>
            </ParallaxHero>
            <div className="px-4 sm:px-6 lg:px-16 py-10 max-w-5xl mx-auto">
                <ConcertParts sections={SECTIONS} parts={parts} drive={drive} />
                <p className="mt-12 text-center font-mono text-[0.5rem] tracking-[0.3em] uppercase" style={{ color: '#B89A5A' }}>
                    {CONCERT.credit}
                </p>
            </div>
        </div>
    );
}
