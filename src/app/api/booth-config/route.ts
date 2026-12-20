import { NextResponse } from 'next/server';
import { getBoothConfig, isNotebookConfigured } from '@/lib/notebook';
import { DEFAULT_BOOTH_CONFIG, sanitizeBoothConfig } from '@/lib/booth-config';

// Public: the rhythm booth reads its settings here on every visit.
export async function GET() {
    if (!isNotebookConfigured()) {
        return NextResponse.json({ config: DEFAULT_BOOTH_CONFIG, source: 'default' });
    }

    try {
        const raw = await getBoothConfig();
        return NextResponse.json(
            { config: sanitizeBoothConfig(raw), source: raw ? 'saved' : 'default' },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        console.error('[api/booth-config] read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ config: DEFAULT_BOOTH_CONFIG, source: 'default' });
    }
}
