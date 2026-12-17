import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { cleanString, intInRange, isHttpsUrl, isUuid, readJson } from '@/lib/validation';

export async function POST(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const admin = check.admin;

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const title = cleanString(body.title, 120);
    const artist = cleanString(body.artist, 120);
    const audioUrl = isHttpsUrl(body.audio_url) ? body.audio_url : null;
    const bpm = body.bpm === undefined ? 120 : intInRange(body.bpm, 1, 400);

    let coverUrl: string | null = null;
    if (body.cover_url !== undefined && body.cover_url !== null && body.cover_url !== '') {
        if (!isHttpsUrl(body.cover_url)) {
            return NextResponse.json({ error: 'cover_url must be an https URL' }, { status: 400 });
        }
        coverUrl = body.cover_url;
    }

    let videoUrl: string | null = null;
    if (body.video_url !== undefined && body.video_url !== null && body.video_url !== '') {
        if (!isHttpsUrl(body.video_url)) {
            return NextResponse.json({ error: 'video_url must be an https URL' }, { status: 400 });
        }
        videoUrl = body.video_url;
    }

    if (!title || !artist || !audioUrl || bpm === null) {
        return NextResponse.json({ error: 'title, artist and an https audio_url are required' }, { status: 400 });
    }

    const { data, error } = await admin
        .from('tracks')
        .insert({ title, artist, bpm, audio_url: audioUrl, cover_url: coverUrl, video_url: videoUrl })
        .select('id')
        .single();

    if (error) {
        console.error('[api/admin/tracks] insert failed:', error.message);
        return NextResponse.json({ error: 'Could not save track' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const admin = check.admin;

    let id: unknown = req.nextUrl.searchParams.get('id');
    if (!id) {
        const body = await readJson(req);
        id = body?.id;
    }
    if (!isUuid(id)) return NextResponse.json({ error: 'Valid track id required' }, { status: 400 });

    const { data, error } = await admin
        .from('tracks')
        .delete()
        .eq('id', id)
        .select('id');

    if (error) {
        console.error('[api/admin/tracks] delete failed:', error.message);
        return NextResponse.json({ error: 'Could not delete track' }, { status: 500 });
    }
    if (!data || data.length === 0) {
        return NextResponse.json({ error: 'Track not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
}
