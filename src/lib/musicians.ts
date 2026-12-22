// Job board for real musicians. Server only. Emails stay private: the public list never includes them,
// and "ask to work together" requests go to the label team, who make the introduction.
import { createHash } from 'node:crypto';
import { query } from '@/lib/db';
import { cleanString, isHttpsUrl } from '@/lib/validation';
import { INSTRUMENTS } from '@/lib/musician-options';

export { INSTRUMENTS } from '@/lib/musician-options';
export const AVAILABILITY = ['open', 'busy'] as const;
export type MusicianStatus = 'pending' | 'approved' | 'declined';
export type RequestStatus = 'new' | 'passed_on' | 'closed';

export interface MusicianInput {
    name: string; email: string; instruments: string[]; styles: string[]; bio: string; sampleUrl: string; availability: string; rateNote: string | null;
}

export interface PublicMusician {
    id: string; name: string; instruments: string[]; styles: string[]; bio: string; sample_url: string; availability: string; rate_note: string | null;
}

export interface MusicianRow extends PublicMusician {
    created_at: string; status: MusicianStatus; email: string; admin_notes: string | null; reviewed_at: string | null;
}

export interface RequestRow {
    id: string; created_at: string; musician_id: string; musician_name: string; from_name: string; from_email: string;
    artist_name: string | null; message: string; status: RequestStatus; handled_at: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function hashIp(ip: string): string {
    return createHash('sha256').update(`${process.env.ADMIN_SESSION_SECRET ?? ''}|jobs|${ip}`).digest('hex').slice(0, 32);
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseMusician(body: Record<string, unknown>): Parsed<MusicianInput> {
    const name = cleanString(body.name, 80);
    if (!name || name.length < 2) return { ok: false, error: 'Add your name or stage name.' };
    const email = cleanString(body.email, 200);
    if (!email || !EMAIL_RE.test(email)) return { ok: false, error: 'Add an email address we can reach you on.' };
    const inst = Array.isArray(body.instruments) ? body.instruments : [];
    const instruments = [...new Set(inst.filter((i): i is string => typeof i === 'string' && (INSTRUMENTS as readonly string[]).includes(i)))].slice(0, 6);
    if (!instruments.length) return { ok: false, error: 'Pick what you play or do (up to 6).' };
    const stylesRaw = Array.isArray(body.styles) ? body.styles : typeof body.styles === 'string' ? body.styles.split(',') : [];
    const styles = [...new Set(stylesRaw.map(s => (typeof s === 'string' ? s.trim() : '')).filter(s => s.length > 0 && s.length <= 30))].slice(0, 5);
    const bio = cleanString(body.bio, 600);
    if (!bio || bio.length < 20) return { ok: false, error: 'Tell us about you in at least 20 characters.' };
    if (!isHttpsUrl(body.sampleUrl) || (body.sampleUrl as string).length > 300) return { ok: false, error: 'Add a full https:// link where we can hear your playing.' };
    const availability = typeof body.availability === 'string' && (AVAILABILITY as readonly string[]).includes(body.availability) ? body.availability : 'open';
    let rateNote: string | null = null;
    if (body.rateNote !== undefined && body.rateNote !== null && body.rateNote !== '') {
        rateNote = cleanString(body.rateNote, 100);
        if (!rateNote) return { ok: false, error: 'Keep the pay note under 100 characters.' };
    }
    if (body.termsOk !== true) return { ok: false, error: 'Please tick the box to say the playing you shared is yours.' };
    return { ok: true, value: { name, email: email.toLowerCase(), instruments, styles, bio, sampleUrl: body.sampleUrl as string, availability, rateNote } };
}

export interface RequestInput { musicianId: string; fromName: string; fromEmail: string; artistName: string | null; message: string }

export function parseRequest(body: Record<string, unknown>): Parsed<RequestInput> {
    const musicianId = typeof body.musicianId === 'string' ? body.musicianId : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(musicianId)) return { ok: false, error: 'Pick a musician first.' };
    const fromName = cleanString(body.fromName, 80);
    if (!fromName) return { ok: false, error: 'Add your name.' };
    const fromEmail = cleanString(body.fromEmail, 200);
    if (!fromEmail || !EMAIL_RE.test(fromEmail)) return { ok: false, error: 'Add an email address so we can reach you.' };
    let artistName: string | null = null;
    if (body.artistName !== undefined && body.artistName !== null && body.artistName !== '') {
        artistName = cleanString(body.artistName, 80);
        if (!artistName) return { ok: false, error: 'Keep the artist name under 80 characters.' };
    }
    const message = cleanString(body.message, 800);
    if (!message || message.length < 20) return { ok: false, error: 'Tell the musician what you need (at least 20 characters).' };
    return { ok: true, value: { musicianId, fromName, fromEmail: fromEmail.toLowerCase(), artistName, message } };
}

export async function createMusician(v: MusicianInput, ipHash: string): Promise<{ ok: true } | { ok: false; duplicate: true }> {
    try {
        await query(
            `insert into musicians (name, email, instruments, styles, bio, sample_url, availability, rate_note, ip_hash)
             values ($1::text, $2::text, $3::jsonb, $4::jsonb, $5::text, $6::text, $7::text, $8::text, $9::text)`,
            [v.name, v.email, JSON.stringify(v.instruments), JSON.stringify(v.styles), v.bio, v.sampleUrl, v.availability, v.rateNote, ipHash],
        );
        return { ok: true };
    } catch (err) {
        if (err instanceof Error && /musicians_email_uq|duplicate key/i.test(err.message)) return { ok: false, duplicate: true };
        throw err;
    }
}

/** Approved musicians only, with no email. */
export async function listPublicMusicians(): Promise<PublicMusician[]> {
    return query<PublicMusician>(
        `select id, name, instruments, styles, bio, sample_url, availability, rate_note
           from musicians where status = 'approved' order by (availability = 'open') desc, reviewed_at desc nulls last limit 200`,
    );
}

export async function createRequest(v: RequestInput, ipHash: string): Promise<'ok' | 'not_found' | 'too_many'> {
    const rows = await query<{ id: string }>(`select id from musicians where id = $1::uuid and status = 'approved'`, [v.musicianId]);
    if (!rows.length) return 'not_found';
    // At most 5 open requests per musician per day, so nobody's inbox gets flooded.
    const recent = await query<{ c: string }>(
        `select count(*)::text as c from collab_requests where musician_id = $1::uuid and created_at > now() - interval '1 day'`, [v.musicianId],
    );
    if (Number(recent[0]?.c ?? 0) >= 5) return 'too_many';
    await query(
        `insert into collab_requests (musician_id, from_name, from_email, artist_name, message, ip_hash)
         values ($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::text)`,
        [v.musicianId, v.fromName, v.fromEmail, v.artistName, v.message, ipHash],
    );
    return 'ok';
}

export async function listMusiciansAdmin(status?: MusicianStatus): Promise<MusicianRow[]> {
    const cols = `id, created_at, status, name, email, instruments, styles, bio, sample_url, availability, rate_note, admin_notes, reviewed_at`;
    return status
        ? query<MusicianRow>(`select ${cols} from musicians where status = $1::text order by created_at desc limit 300`, [status])
        : query<MusicianRow>(`select ${cols} from musicians order by created_at desc limit 300`);
}

export async function listRequestsAdmin(status?: RequestStatus): Promise<RequestRow[]> {
    const cols = `r.id, r.created_at, r.musician_id, m.name as musician_name, r.from_name, r.from_email, r.artist_name, r.message, r.status, r.handled_at`;
    return status
        ? query<RequestRow>(`select ${cols} from collab_requests r join musicians m on m.id = r.musician_id where r.status = $1::text order by r.created_at desc limit 300`, [status])
        : query<RequestRow>(`select ${cols} from collab_requests r join musicians m on m.id = r.musician_id order by r.created_at desc limit 300`);
}

export type MusicianAction = 'approve' | 'decline' | 'reopen';

export async function reviewMusician(id: string, action: MusicianAction, by: string, notes: string | null): Promise<MusicianRow | null> {
    const status = action === 'approve' ? 'approved' : action === 'decline' ? 'declined' : 'pending';
    const rows = await query<MusicianRow>(
        `update musicians set status = $2::text, reviewed_at = now(), reviewed_by = $3::text, admin_notes = $4::text where id = $1::uuid
         returning id, created_at, status, name, email, instruments, styles, bio, sample_url, availability, rate_note, admin_notes, reviewed_at`,
        [id, status, by, notes],
    );
    return rows[0] ?? null;
}

export async function handleRequest(id: string, status: RequestStatus, by: string): Promise<boolean> {
    const rows = await query<{ id: string }>(
        `update collab_requests set status = $2::text, handled_at = now(), handled_by = $3::text where id = $1::uuid returning id`,
        [id, status, by],
    );
    return rows.length > 0;
}
