import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { bifrost, relay } from '@/lib/bifrost';
import { readJson } from '@/lib/validation';

// Admin only: list recent Studio songs, or start a new one through Bifrost.
export async function GET(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    return relay(() => bifrost('GET', '/v1/songs?limit=20'));
}

export async function POST(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const body = await readJson(req);
    if (!body || typeof body.caption !== 'string' || !body.caption.trim()) {
        return NextResponse.json({ error: 'Describe the song first' }, { status: 400 });
    }
    // Bifrost validates every field again; the actor comes from the admin session, never the browser.
    const song = {
        caption: body.caption, lyrics: body.lyrics, duration: body.duration, seed: body.seed,
        bpm: body.bpm, keyscale: body.keyscale, language: body.language,
        actor: { id: check.session.email, role: 'admin' },
    };
    return relay(() => bifrost('POST', '/v1/songs', song));
}
