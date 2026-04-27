import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

const ONYX_COVERS_DIR = path.resolve(process.cwd(), '..', 'onyx', 'covers');

const MIME: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.bmp': 'image/bmp',
};

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ slug: string[] }> }
) {
    const { slug } = await params;
    const filename = slug.join('/');

    if (filename.includes('..') || filename.includes('/')) {
        return new NextResponse('Forbidden', { status: 403 });
    }

    try {
        const filePath = path.join(ONYX_COVERS_DIR, filename);
        const data = await readFile(filePath);
        const ext = path.extname(filename).toLowerCase();
        return new NextResponse(data, {
            headers: {
                'Content-Type': MIME[ext] || 'application/octet-stream',
                'Cache-Control': 'public, max-age=86400',
            },
        });
    } catch {
        return new NextResponse('Not Found', { status: 404 });
    }
}
