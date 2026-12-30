// Server-only data layer. Persists venue data as JSON notes in an Open Notebook
// instance (self-hosted on the Camelot-OS VPS hub).
// Never import this module from a "use client" component — the API password stays on the server.

import { scoreWeek, weekKey } from '@/lib/week';

export interface Track {
    id: string;
    title: string;
    artist: string;
    bpm: number;
    audio_url: string;
    cover_url: string | null;
    video_url: string | null;
    created_at: string;
}

export interface ScoreRecord {
    user_id: string;
    display_name: string;
    track_id: string | null;
    score: number;
    combo: number;
    perfect: number;
    upvote_ratio: number;
    created_at: string;
    /** Booth song key (yt-3, set-2 or a catalog track id). Older records have none. */
    song?: string | null;
    song_title?: string | null;
    accuracy?: number | null;
    grade?: string | null;
    /** Leaderboard week (Monday's date, New York time). Older records have none and use created_at. */
    week?: string | null;
}

/** The board a score belongs to: its song key, or its catalog track for older records. */
export const scoreSong = (s: Pick<ScoreRecord, 'song' | 'track_id'>) => s.song ?? s.track_id ?? null;

export type VoteValue = 'up' | 'down';
export type VoteMap = Record<string, Record<string, VoteValue>>;

export class TrackNotFoundError extends Error {
    constructor() {
        super('Track not found');
        this.name = 'TrackNotFoundError';
    }
}

class NotebookError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
        this.name = 'NotebookError';
    }
}

const NOTEBOOK_NAME = 'one-vizion-records';
const NOTEBOOK_DESCRIPTION = 'One Vizion Records venue data (tracks, votes, scores)';

const NOTE_TRACKS = 'ovr:tracks';
const NOTE_VOTES = 'ovr:votes';
const NOTE_SCORES = 'ovr:scores';
const NOTE_BOOTH = 'ovr:booth-config';
const NOTE_COLLECTIONS = 'ovr:collections';

interface NotebookRow {
    id: string;
    name: string;
}

interface NoteRow {
    id: string;
    title?: string | null;
    content?: string | null;
    note_type?: string | null;
}

let notebookIdCache: string | null = null;
const noteIdCache = new Map<string, string>();

// Serialize writes inside this server instance so read-modify-write cannot race.
let dataChain: Promise<unknown> = Promise.resolve();
function withDataLock<T>(fn: () => Promise<T>): Promise<T> {
    const run = dataChain.then(fn, fn);
    dataChain = run.catch(() => undefined);
    return run;
}

function config(): { url: string; password: string } | null {
    const url = (process.env.OPEN_NOTEBOOK_URL ?? '').trim().replace(/\/+$/, '');
    const password = (process.env.OPEN_NOTEBOOK_PASSWORD ?? '').trim();
    if (!url || !password) return null;
    return { url, password };
}

export function isNotebookConfigured(): boolean {
    return config() !== null;
}

async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const cfg = config();
    if (!cfg) throw new NotebookError('Open Notebook is not configured', 503);

    const res = await fetch(`${cfg.url}${path}`, {
        method: init?.method ?? 'GET',
        headers: {
            Authorization: `Bearer ${cfg.password}`,
            ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
        cache: 'no-store',
    });

    if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new NotebookError(
            `Open Notebook ${init?.method ?? 'GET'} ${path} failed: ${res.status} ${detail.slice(0, 200)}`,
            res.status,
        );
    }

    return (await res.json()) as T;
}

async function getNotebookId(): Promise<string> {
    if (notebookIdCache) return notebookIdCache;
    const list = await api<NotebookRow[]>('/api/notebooks');
    let notebook = list.find(n => n.name === NOTEBOOK_NAME);
    if (!notebook) {
        notebook = await api<NotebookRow>('/api/notebooks', {
            method: 'POST',
            body: { name: NOTEBOOK_NAME, description: NOTEBOOK_DESCRIPTION },
        });
    }
    notebookIdCache = notebook.id;
    return notebook.id;
}

async function resolveNoteId(title: string): Promise<string | null> {
    const cached = noteIdCache.get(title);
    if (cached) return cached;

    const notebookId = await getNotebookId();
    const notes = await api<NoteRow[]>(`/api/notes?notebook_id=${encodeURIComponent(notebookId)}`);
    for (const note of notes) {
        if (note.title) noteIdCache.set(note.title, note.id);
    }
    return noteIdCache.get(title) ?? null;
}

async function readNoteRaw(title: string, fallback: string): Promise<string> {
    const id = await resolveNoteId(title);
    if (!id) return fallback;

    try {
        const note = await api<NoteRow>(`/api/notes/${encodeURIComponent(id)}`);
        return typeof note.content === 'string' && note.content.trim() !== '' ? note.content : fallback;
    } catch (err) {
        if (err instanceof NotebookError && err.status === 404) {
            noteIdCache.delete(title);
            return fallback;
        }
        throw err;
    }
}

async function writeNoteRaw(title: string, content: string): Promise<void> {
    const id = await resolveNoteId(title);

    if (!id) {
        const notebookId = await getNotebookId();
        const created = await api<NoteRow>('/api/notes', {
            method: 'POST',
            body: { title, content, note_type: 'human', notebook_id: notebookId },
        });
        noteIdCache.set(title, created.id);
        return;
    }

    try {
        await api<NoteRow>(`/api/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: { content } });
    } catch (err) {
        if (err instanceof NotebookError && err.status === 404) {
            noteIdCache.delete(title);
            const notebookId = await getNotebookId();
            const created = await api<NoteRow>('/api/notes', {
                method: 'POST',
                body: { title, content, note_type: 'human', notebook_id: notebookId },
            });
            noteIdCache.set(title, created.id);
            return;
        }
        throw err;
    }
}

function parseJson<T>(raw: string, fallback: T): T {
    try {
        const value: unknown = JSON.parse(raw);
        return (value ?? fallback) as T;
    } catch {
        return fallback;
    }
}

function isTrack(value: unknown): value is Track {
    if (!value || typeof value !== 'object') return false;
    const t = value as Record<string, unknown>;
    return typeof t.id === 'string' && typeof t.title === 'string' && typeof t.artist === 'string'
        && typeof t.audio_url === 'string' && typeof t.created_at === 'string';
}

function isScore(value: unknown): value is ScoreRecord {
    if (!value || typeof value !== 'object') return false;
    const s = value as Record<string, unknown>;
    return typeof s.user_id === 'string' && typeof s.score === 'number' && typeof s.created_at === 'string';
}

async function readTracks(): Promise<Track[]> {
    const raw = await readNoteRaw(NOTE_TRACKS, '[]');
    const list = parseJson<unknown>(raw, []);
    if (!Array.isArray(list)) return [];
    return list.filter(isTrack).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function readVotes(): Promise<VoteMap> {
    const raw = await readNoteRaw(NOTE_VOTES, '{}');
    const value = parseJson<unknown>(raw, {});
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return value as VoteMap;
}

async function readScores(): Promise<ScoreRecord[]> {
    const raw = await readNoteRaw(NOTE_SCORES, '[]');
    const list = parseJson<unknown>(raw, []);
    if (!Array.isArray(list)) return [];
    return list.filter(isScore).map(s => ({
        user_id: s.user_id,
        display_name: typeof s.display_name === 'string' ? s.display_name : 'Guest',
        track_id: typeof s.track_id === 'string' ? s.track_id : null,
        score: s.score,
        combo: typeof s.combo === 'number' ? s.combo : 0,
        perfect: typeof s.perfect === 'number' ? s.perfect : 0,
        upvote_ratio: typeof s.upvote_ratio === 'number' ? s.upvote_ratio : 0,
        created_at: s.created_at,
        song: typeof s.song === 'string' ? s.song : null,
        song_title: typeof s.song_title === 'string' ? s.song_title : null,
        accuracy: typeof s.accuracy === 'number' ? s.accuracy : null,
        grade: typeof s.grade === 'string' ? s.grade : null,
        week: scoreWeek({ week: typeof s.week === 'string' ? s.week : null, created_at: s.created_at }),
    }));
}

// ── Tracks ──────────────────────────────────────────────────────────────────

// Full-length files in the hub's asset folder are not for download: never hand their addresses to visitors.
const PRIVATE_MEDIA = /\/ovr-assets\/(audio|video)\//i;
export const isPrivateMedia = (url: string | null | undefined) => !!url && PRIVATE_MEDIA.test(url);

export function publicTracks(tracks: Track[]): Track[] {
    return tracks
        .filter(t => !isPrivateMedia(t.audio_url))
        .map(t => (isPrivateMedia(t.video_url) ? { ...t, video_url: null } : t));
}

// For pages that list songs by name: keep the song, drop the private file address.
export function redactTracks(tracks: Track[]): Track[] {
    return tracks.map(t => ({
        ...t,
        audio_url: isPrivateMedia(t.audio_url) ? '' : t.audio_url,
        video_url: isPrivateMedia(t.video_url) ? null : t.video_url,
    }));
}

export async function getTracks(): Promise<Track[]> {
    return readTracks();
}

export async function addTrack(input: {
    title: string;
    artist: string;
    bpm: number;
    audio_url: string;
    cover_url: string | null;
    video_url: string | null;
}): Promise<Track> {
    return withDataLock(async () => {
        const tracks = await readTracks();
        const track: Track = {
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
            ...input,
        };
        tracks.push(track);
        await writeNoteRaw(NOTE_TRACKS, JSON.stringify(tracks));
        return track;
    });
}

export type TrackPatch = Partial<Pick<Track, 'title' | 'artist' | 'bpm' | 'audio_url' | 'cover_url' | 'video_url'>>;

export async function updateTrack(id: string, patch: TrackPatch): Promise<Track | null> {
    return withDataLock(async () => {
        const tracks = await readTracks();
        const idx = tracks.findIndex(t => t.id === id);
        if (idx < 0) return null;
        const updated: Track = {
            ...tracks[idx],
            ...patch,
            id: tracks[idx].id,
            created_at: tracks[idx].created_at,
        };
        tracks[idx] = updated;
        await writeNoteRaw(NOTE_TRACKS, JSON.stringify(tracks));
        return updated;
    });
}

export async function deleteTrack(id: string): Promise<boolean> {
    return withDataLock(async () => {
        const tracks = await readTracks();
        const next = tracks.filter(t => t.id !== id);
        if (next.length === tracks.length) return false;
        await writeNoteRaw(NOTE_TRACKS, JSON.stringify(next));

        const votes = await readVotes();
        if (votes[id]) {
            delete votes[id];
            await writeNoteRaw(NOTE_VOTES, JSON.stringify(votes));
        }

        const scores = await readScores();
        const remainingScores = scores.filter(s => s.track_id !== id);
        if (remainingScores.length !== scores.length) {
            await writeNoteRaw(NOTE_SCORES, JSON.stringify(remainingScores));
        }

        return true;
    });
}

// ── Votes ───────────────────────────────────────────────────────────────────

export async function getVoteCounts(trackId: string): Promise<{ upvotes: number; downvotes: number; ratio: number }> {
    const votes = await readVotes();
    const byTrack = votes[trackId] ?? {};
    let upvotes = 0;
    let downvotes = 0;
    for (const vote of Object.values(byTrack)) {
        if (vote === 'up') upvotes += 1;
        else if (vote === 'down') downvotes += 1;
    }
    const total = upvotes + downvotes;
    return { upvotes, downvotes, ratio: total > 0 ? upvotes / total : 0 };
}

export async function castVote(trackId: string, userId: string, vote: VoteValue): Promise<'ok' | 'not_found'> {
    return withDataLock(async () => {
        const tracks = await readTracks();
        if (!tracks.some(t => t.id === trackId)) return 'not_found';

        const votes = await readVotes();
        const byTrack = votes[trackId] ?? {};
        byTrack[userId] = vote;
        votes[trackId] = byTrack;
        await writeNoteRaw(NOTE_VOTES, JSON.stringify(votes));
        return 'ok';
    });
}

// ── Scores ──────────────────────────────────────────────────────────────────

export async function getScores(): Promise<ScoreRecord[]> {
    return readScores();
}

export async function submitScore(input: Omit<ScoreRecord, 'created_at' | 'week'>): Promise<ScoreRecord> {
    return withDataLock(async () => {
        if (input.track_id) {
            const tracks = await readTracks();
            if (!tracks.some(t => t.id === input.track_id)) throw new TrackNotFoundError();
        }

        const scores = await readScores();
        const now = new Date();
        const record: ScoreRecord = { ...input, created_at: now.toISOString(), week: weekKey(now) };
        // One record per player per song per week, so boards reset every Monday and past weeks stay for shout-outs.
        // Within a week, a lower run never replaces a higher one.
        const idx = scores.findIndex(s => s.user_id === record.user_id && scoreSong(s) === scoreSong(record)
            && scoreWeek(s) === record.week);
        if (idx >= 0 && scores[idx].score > record.score) return scores[idx];
        if (idx >= 0) scores[idx] = record;
        else scores.push(record);
        await writeNoteRaw(NOTE_SCORES, JSON.stringify(scores));
        return record;
    });
}

// ── Rhythm booth config ─────────────────────────────────────────────────────

/** Saved booth config as stored, or null when none has been saved. Sanitize before use. */
export async function getBoothConfig(): Promise<unknown> {
    const raw = await readNoteRaw(NOTE_BOOTH, '');
    return raw ? parseJson<unknown>(raw, null) : null;
}

export async function saveBoothConfig(config: unknown): Promise<void> {
    await withDataLock(() => writeNoteRaw(NOTE_BOOTH, JSON.stringify(config)));
}

// ── Suno playlist collections (each playlist becomes an artist or an album) ─

export interface Collection {
    id: string;
    kind: 'artist' | 'album';
    name: string;
    /** Album: the credited artist. Artist: same as name. */
    artist: string;
    suno_playlist_id: string;
    cover_url: string | null;
    track_ids: string[];
    created_at: string;
}

function isCollection(v: unknown): v is Collection {
    if (!v || typeof v !== 'object') return false;
    const c = v as Record<string, unknown>;
    return typeof c.id === 'string' && (c.kind === 'artist' || c.kind === 'album') && typeof c.name === 'string'
        && typeof c.artist === 'string' && typeof c.suno_playlist_id === 'string' && Array.isArray(c.track_ids);
}

export async function getCollections(): Promise<Collection[]> {
    const raw = await readNoteRaw(NOTE_COLLECTIONS, '[]');
    const list = parseJson<unknown[]>(raw, []);
    return Array.isArray(list) ? list.filter(isCollection) : [];
}

/** Create the collection for a playlist, or add new track ids to the existing one. */
export async function upsertCollection(input: Omit<Collection, 'id' | 'created_at'>): Promise<Collection> {
    return withDataLock(async () => {
        const raw = await readNoteRaw(NOTE_COLLECTIONS, '[]');
        const parsed = parseJson<unknown[]>(raw, []);
        const list = Array.isArray(parsed) ? parsed.filter(isCollection) : [];
        const found = list.find(c => c.suno_playlist_id === input.suno_playlist_id && c.kind === input.kind);
        let saved: Collection;
        if (found) {
            found.track_ids = [...new Set([...found.track_ids, ...input.track_ids])];
            found.cover_url = found.cover_url ?? input.cover_url;
            saved = found;
        } else {
            saved = { ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() };
            list.push(saved);
        }
        await writeNoteRaw(NOTE_COLLECTIONS, JSON.stringify(list));
        return saved;
    });
}
