import type { Metadata } from 'next';
import { LABEL_LINKS } from '@/lib/label-links';
import { getLatestVideos, type YouTubeVideo } from '@/lib/youtube';
import WatchPlayer from './WatchPlayer';

export const metadata: Metadata = {
    title: 'Watch · ONE VIZION RECORDS',
    description: 'Latest videos and visualizers from the One Vizion Records YouTube channel.',
};

// Rebuild at most every 30 minutes; the feed is also cached for 30 minutes.
export const revalidate = 1800;

export default async function WatchPage() {
    let videos: YouTubeVideo[] = [];
    try {
        videos = await getLatestVideos(12);
    } catch (err) {
        console.error('[watch] feed read failed:', err instanceof Error ? err.message : err);
    }

    return (
        <div className="min-h-screen bg-black text-white px-6 lg:px-16 py-14 max-w-6xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                <div>
                    <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase mb-3" style={{ color: '#7A6230' }}>
                        One Vizion Records on YouTube
                    </p>
                    <h1 className="text-5xl md:text-7xl uppercase tracking-wider text-gold" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                        Watch
                    </h1>
                </div>
                <a
                    href={LABEL_LINKS.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[0.55rem] tracking-[0.4em] uppercase px-6 py-3 transition-all hover:scale-[1.02]"
                    style={{ border: '1px solid #C9A84C', color: '#C9A84C' }}
                >
                    Open the channel ↗
                </a>
            </div>

            {videos.length ? (
                <WatchPlayer videos={videos} />
            ) : (
                <p className="text-lg" style={{ color: '#F5F0E8', opacity: 0.8 }}>
                    The latest videos could not be loaded right now. They are all on the{' '}
                    <a href={LABEL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#C9A84C' }}>
                        One Vizion Records channel
                    </a>.
                </p>
            )}
        </div>
    );
}
