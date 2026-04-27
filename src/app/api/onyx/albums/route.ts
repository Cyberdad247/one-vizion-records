import { NextResponse } from 'next/server';
import { readdir, readFile, access } from 'fs/promises';
import path from 'path';

interface OnyxAlbum {
    slug: string;
    album: string;
    artist: string;
    year: string;
    genre: string;
    subgenre?: string;
    coverUrl: string | null;
    autogenTheme?: string;
}

function parseOnyxYaml(content: string): Record<string, string> {
    const result: Record<string, string> = {};
    for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const colonIdx = trimmed.indexOf(':');
        if (colonIdx === -1) continue;
        const key = trimmed.slice(0, colonIdx).trim();
        const value = trimmed.slice(colonIdx + 1).trim();
        if (key && value) result[key] = value;
    }
    // Extract autogen-theme from comment lines
    for (const line of content.split('\n')) {
        const match = line.match(/^#\s*autogen-theme:\s*(.+)$/);
        if (match) result['autogen-theme'] = match[1].trim();
    }
    return result;
}

const ONYX_ALBUMS_DIR = path.resolve(process.cwd(), '..', 'onyx', 'albums');
const ONYX_COVERS_DIR = path.resolve(process.cwd(), '..', 'onyx', 'covers');

async function fileExists(p: string): Promise<boolean> {
    try { await access(p); return true; } catch { return false; }
}

export async function GET() {
    try {
        const files = await readdir(ONYX_ALBUMS_DIR);
        const yamlFiles = files.filter(f => f.endsWith('.yml'));

        const albums: OnyxAlbum[] = await Promise.all(
            yamlFiles.map(async (file) => {
                const slug = file.replace('.yml', '');
                const content = await readFile(path.join(ONYX_ALBUMS_DIR, file), 'utf-8');
                const data = parseOnyxYaml(content);

                let coverUrl: string | null = null;
                for (const ext of ['.jpg', '.jpeg', '.png', '.bmp']) {
                    if (await fileExists(path.join(ONYX_COVERS_DIR, slug + ext))) {
                        coverUrl = `/api/onyx/covers/${slug}${ext}`;
                        break;
                    }
                }

                return {
                    slug,
                    album: data['album'] || slug,
                    artist: data['artist'] || 'Unknown',
                    year: data['year'] || '',
                    genre: data['genre'] || '',
                    subgenre: data['subgenre'],
                    coverUrl,
                    autogenTheme: data['autogen-theme'],
                };
            })
        );

        albums.sort((a, b) => a.artist.localeCompare(b.artist) || a.album.localeCompare(b.album));
        return NextResponse.json({ albums, total: albums.length });
    } catch (err) {
        console.error('[api/onyx/albums] catalog read failed:', err);
        return NextResponse.json({ albums: [], total: 0, error: 'Album catalog unavailable' });
    }
}
