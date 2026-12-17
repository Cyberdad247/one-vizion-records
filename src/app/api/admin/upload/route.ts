import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { intInRange, readJson } from '@/lib/validation';

const BUCKET = 'one-vizion-assets';

const AUDIO_TYPES: Record<string, string> = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/mp4': 'm4a',
    'audio/aac': 'aac',
    'audio/flac': 'flac',
};

const COVER_TYPES: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
};

const MAX_BYTES = {
    audio: 100 * 1024 * 1024,
    cover: 5 * 1024 * 1024,
} as const;

/**
 * Creates a short-lived signed upload URL so the browser can upload a file
 * straight to Supabase Storage. No storage write policy is needed for anon or
 * authenticated users. Returns the path, token and final public URL.
 */
export async function POST(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const kind = body.kind;
    const contentType = typeof body.content_type === 'string' ? body.content_type.toLowerCase() : '';
    const size = intInRange(body.size, 1, Number.MAX_SAFE_INTEGER);

    if (kind !== 'audio' && kind !== 'cover') {
        return NextResponse.json({ error: 'kind must be audio or cover' }, { status: 400 });
    }
    if (size === null || size > MAX_BYTES[kind]) {
        return NextResponse.json({ error: `File too large. Max ${Math.round(MAX_BYTES[kind] / (1024 * 1024))} MB.` }, { status: 400 });
    }

    const typeMap = kind === 'audio' ? AUDIO_TYPES : COVER_TYPES;
    const ext = typeMap[contentType];
    if (!ext) {
        return NextResponse.json({ error: `File type not allowed: ${contentType || 'unknown'}` }, { status: 400 });
    }

    const path = `${kind}s/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const { data, error } = await check.admin.storage.from(BUCKET).createSignedUploadUrl(path);

    if (error || !data) {
        console.error('[api/admin/upload] signed url failed:', error?.message);
        return NextResponse.json({ error: 'Could not start upload' }, { status: 500 });
    }

    const { data: pub } = check.admin.storage.from(BUCKET).getPublicUrl(path);

    return NextResponse.json({
        ok: true,
        path: data.path,
        token: data.token,
        publicUrl: pub.publicUrl,
    });
}
