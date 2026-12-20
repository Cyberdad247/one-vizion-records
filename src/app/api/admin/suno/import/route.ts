import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { addTrack, getTracks, isNotebookConfigured, upsertCollection } from '@/lib/notebook';
import { fetchSunoPlaylist, fetchSunoSong, parseSunoUrl, resolveShortLink, sunoIdFromAudioUrl, type SunoRef } from '@/lib/suno';
import { cleanString, intInRange, readJson } from '@/lib/validation';

// Admin only: import a Suno song or playlist link into the track catalog.
// Songs already in the catalog (same Suno id) are skipped.
// A playlist can be imported as plain songs, as a new artist (songs credited to the playlist's name)
// or as an album credited to an existing artist.

const MAX_PLAYLIST = 30;

export async function POST(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    if (!isNotebookConfigured()) return NextResponse.json({ error: 'Storage is not configured' }, { status: 503 });

    const body = await readJson(req);
    const url = cleanString(body?.url, 500);
    const artist = cleanString(body?.artist, 80);
    const bpm = body?.bpm === undefined || body?.bpm === '' ? 120 : intInRange(body.bpm, 60, 220);
    const titleOverride = body?.title ? cleanString(body.title, 120) : null;
    const as = body?.as === 'artist' || body?.as === 'album' ? body.as : 'songs';
    const nameOverride = body?.name ? cleanString(body.name, 60) : null;
    if (!url || bpm === null || (as !== 'artist' && !artist)) {
        return NextResponse.json({ error: 'A Suno link, an artist and a BPM between 60 and 220 are required' }, { status: 400 });
    }

    let ref: SunoRef | null = parseSunoUrl(url);
    if (ref?.kind === 'short') {
        try { ref = await resolveShortLink(ref.url); } catch { ref = null; }
    }
    if (!ref || ref.kind === 'short') {
        return NextResponse.json({ error: 'That is not a Suno song or playlist link' }, { status: 400 });
    }

    let songIds: string[];
    let playlistTitle: string | null = null;
    if (ref.kind === 'playlist') {
        try {
            const list = await fetchSunoPlaylist(ref.id, MAX_PLAYLIST);
            songIds = list.songIds;
            playlistTitle = list.title;
        } catch (err) {
            console.error('[api/admin/suno/import] playlist read failed:', err instanceof Error ? err.message : err);
            return NextResponse.json({ error: 'Could not read that playlist from Suno. Is it public?' }, { status: 502 });
        }
        if (!songIds.length) return NextResponse.json({ error: 'No songs found on that playlist page' }, { status: 404 });
    } else {
        songIds = [ref.id];
    }

    if (as !== 'songs' && ref.kind !== 'playlist') {
        return NextResponse.json({ error: 'Only a playlist link can become an artist or an album' }, { status: 400 });
    }
    const collectionName = nameOverride ?? playlistTitle ?? 'Untitled playlist';
    const credit = as === 'artist' ? collectionName : artist!;

    // Suno id → catalog track id, for skipping duplicates and for album/artist membership.
    let existing: Map<string, string>;
    try {
        existing = new Map();
        for (const t of await getTracks()) {
            const sid = sunoIdFromAudioUrl(t.audio_url);
            if (sid) existing.set(sid, t.id);
        }
    } catch (err) {
        console.error('[api/admin/suno/import] catalog read failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not read the catalog' }, { status: 500 });
    }

    const fresh = songIds.filter(id => !existing.has(id));
    const added: { id: string; title: string }[] = [];
    let failed = 0;

    // Read Suno pages a few at a time, then save in order.
    const songs = [];
    for (let i = 0; i < fresh.length; i += 5) {
        songs.push(...await Promise.all(fresh.slice(i, i + 5).map(id => fetchSunoSong(id))));
    }
    for (const song of songs) {
        try {
            const track = await addTrack({
                title: (songIds.length === 1 && titleOverride) || song.title,
                artist: credit,
                bpm,
                audio_url: song.audio_url,
                cover_url: song.cover_url,
                video_url: null,
            });
            added.push({ id: track.id, title: track.title });
        } catch (err) {
            failed++;
            console.error('[api/admin/suno/import] save failed:', err instanceof Error ? err.message : err);
        }
    }

    let collection: { kind: string; name: string } | null = null;
    if (as !== 'songs' && ref.kind === 'playlist') {
        const ids = [...songIds.map(id => existing.get(id)).filter((v): v is string => !!v), ...added.map(a => a.id)];
        try {
            const saved = await upsertCollection({
                kind: as,
                name: collectionName,
                artist: credit,
                suno_playlist_id: ref.id,
                cover_url: songs[0]?.cover_url ?? null,
                track_ids: ids,
            });
            collection = { kind: saved.kind, name: saved.name };
        } catch (err) {
            console.error('[api/admin/suno/import] collection save failed:', err instanceof Error ? err.message : err);
            return NextResponse.json({ error: 'Songs were added, but the artist or album could not be saved', added }, { status: 500 });
        }
    }

    return NextResponse.json({ ok: true, added, skipped: songIds.length - fresh.length, failed, collection });
}
