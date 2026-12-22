import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import { getChart } from '@/lib/charts';
import ChartBoard from './ChartBoard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = seo('/charts','Billboard · One Vizion Records','The weekly fan chart. Vote for your favorite songs and watch them climb. A new chart starts every Monday.');

export default async function ChartsPage() {
    const chart = await getChart();
    return (
        <div className="min-h-screen px-4 sm:px-6 lg:px-16 pt-24 pb-24" style={{ background: 'var(--void)' }}>
            <div className="max-w-3xl mx-auto">
                <p className="font-mono text-[0.6rem] tracking-[0.4em] uppercase mb-3" style={{ color: '#9C7A2C' }}>{chart.weekLabel}</p>
                <h1 className="text-4xl sm:text-6xl uppercase tracking-wider text-gold mb-4" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                    Billboard
                </h1>
                <p className="text-lg sm:text-xl leading-relaxed mb-8" style={{ color: '#CDBF98', fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>
                    You decide who climbs. Tap <strong>Vote</strong> on the songs you love. You get 10 votes a week, and the chart starts fresh every Monday.
                </p>
                <ChartBoard initial={chart} />
            </div>
        </div>
    );
}
