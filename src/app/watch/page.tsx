import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import { LABEL_LINKS } from '@/lib/label-links';
import { getLatestVideos, type YouTubeVideo } from '@/lib/youtube';
import WatchPlayer from './WatchPlayer';
import ParallaxHero from '@/app/components/ParallaxHero';

export const metadata: Metadata = seo('/watch','Watch · ONE VIZION RECORDS','Latest videos and visualizers from the One Vizion Records YouTube channel.');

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
        <div className="min-h-screen text-white">
            <ParallaxHero eyebrow="One Vizion Records on YouTube" title="Watch">
                <a
                    href={LABEL_LINKS.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-6 font-mono text-[0.55rem] tracking-[0.4em] uppercase px-6 py-3 transition-all hover:scale-[1.02]"
                    style={{ border: '1px solid #D4AF37', color: '#F6DC8A' }}
                >
                    Open the channel ↗
                </a>
            </ParallaxHero>
            <div className="px-6 lg:px-16 py-14 max-w-6xl mx-auto">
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
        </div>
    );
}
