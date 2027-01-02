import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ParallaxHero from '@/app/components/ParallaxHero';
import { embedUrl, featuredSong, watchUrl } from '@/data/concert-videos';

const description = 'The New Year Drop from Breakout Boyz. Watch the video, then play the song in the free rhythm game.';

export const metadata: Metadata = {
    title: 'No-Nicki · Breakout Boyz · ONE VIZION RECORDS',
    description,
    alternates: { canonical: '/no-nicki' },
    openGraph: { title: 'No-Nicki: watch it, then play it', description, images: [{ url: '/no-nicki/og.jpg', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: ['/no-nicki/og.jpg'] },
};

// Short address for the release: 1vizionrcrds.com/no-nicki. The video ID comes from public/concert/videos.json.
export default function NoNickiPage() {
    const song = featuredSong('no-nicki');
    if (!song) notFound();
    const button = 'flex min-h-14 items-center justify-center rounded-full px-8 text-center font-serif text-lg font-bold transition-transform hover:scale-[1.02]';
    return (
        <div className="min-h-screen text-white">
            <ParallaxHero eyebrow={song.shelf ?? 'New release'} title={song.title}>
                <p className="mt-4 font-serif italic text-lg" style={{ color: '#F6DC8A' }}>{song.artist}</p>
            </ParallaxHero>
            <div className="px-4 sm:px-6 py-10 max-w-3xl mx-auto">
                <a href="/booth/index.html?song=no-nicki" className={button} style={{ background: '#D4AF37', color: '#12030a' }}>
                    Play this song free
                </a>
                <p className="mt-3 text-center text-sm" style={{ color: '#B89A5A' }}>Rhythm game, four levels, nothing to install</p>
                <iframe
                    className="mt-8 w-full aspect-video rounded-xl"
                    style={{ border: '1px solid #3D2F10' }}
                    src={embedUrl(song.id, song.lead ?? 0, undefined, false)}
                    title={`${song.title} by ${song.artist}`}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                />
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <a href="/r/yt-sub" target="_blank" rel="noopener noreferrer" className={button} style={{ background: '#c4161c', color: '#fff' }}>
                        Subscribe on YouTube
                    </a>
                    <a href={watchUrl(song.id)} target="_blank" rel="noopener noreferrer" className={button} style={{ border: '1px solid #D4AF37', color: '#F6DC8A' }}>
                        Comment your favorite line
                    </a>
                </div>
            </div>
        </div>
    );
}
