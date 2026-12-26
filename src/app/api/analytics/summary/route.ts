import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

interface ClickEvent {
    ts: string;
    slug: string;
    referrerHost: string;
}

export async function GET(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const bySlug: Record<string, number> = {};
    const byReferrerHost: Record<string, number> = {};
    let totalClicks = 0;

    try {
        const raw = await readFile(path.join(process.cwd(), 'data', 'click_attribution.jsonl'), 'utf8');
        for (const line of raw.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
                const ev = JSON.parse(trimmed) as Partial<ClickEvent>;
                if (typeof ev.slug === 'string') {
                    totalClicks += 1;
                    bySlug[ev.slug] = (bySlug[ev.slug] ?? 0) + 1;
                    const host = typeof ev.referrerHost === 'string' ? ev.referrerHost : 'unknown';
                    byReferrerHost[host] = (byReferrerHost[host] ?? 0) + 1;
                }
            } catch {
                // Skip malformed lines
            }
        }
    } catch {
        // Log file not yet created — return zeroed summary cleanly.
    }

    return NextResponse.json(
        {
            totalClicks,
            bySlug,
            byReferrerHost,
            generatedAt: new Date().toISOString(),
        },
        { headers: { 'Cache-Control': 'no-store' } },
    );
}
