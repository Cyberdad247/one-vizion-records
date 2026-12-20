// Artist applications: validation, storage and the admin review actions. Server only.
import { createHash } from 'node:crypto';
import { query } from '@/lib/db';
import { cleanString, isHttpsUrl } from '@/lib/validation';

export const TERMS_VERSION = 'label-2026-12';
export const AI_TOOLS = ['Suno', 'Udio', 'Stable Audio', 'ElevenLabs Music', 'Other'] as const;
export const LINK_KEYS = ['suno', 'spotify', 'youtube', 'instagram', 'website'] as const;
export type LinkKey = (typeof LINK_KEYS)[number];
export type AppStatus = 'pending' | 'approved' | 'declined' | 'waitlist';

export interface ApplicationInput {
    artistName: string;
    contactName: string;
    email: string;
    genre: string;
    tagline: string | null;
    bio: string;
    aiTools: string[];
    links: Partial<Record<LinkKey, string>>;
    sampleUrls: string[];
    wantsHumanMusician: boolean;
    hasHumanCollaborator: boolean;
}

export interface ApplicationRow {
    id: string;
    created_at: string;
    status: AppStatus;
    artist_name: string;
    contact_name: string;
    email: string;
    genre: string;
    tagline: string | null;
    bio: string;
    ai_tools: string[];
    links: Partial<Record<LinkKey, string>>;
    sample_urls: string[];
    wants_human_musician: boolean;
    has_human_collaborator: boolean;
    admin_notes: string | null;
    reviewed_at: string | null;
    reviewed_by: string | null;
    artist_slug: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Parsed = { ok: true; value: ApplicationInput } | { ok: false; error: string };

/** Check a public form body. Every field is validated and capped; unknown fields are ignored. */
export function parseApplication(body: Record<string, unknown>): Parsed {
    const artistName = cleanString(body.artistName, 80);
    if (!artistName || artistName.length < 2) return { ok: false, error: 'Add your artist name (2 to 80 characters).' };
    const contactName = cleanString(body.contactName, 80);
    if (!contactName) return { ok: false, error: 'Add your name.' };
    const email = cleanString(body.email, 200);
    if (!email || !EMAIL_RE.test(email)) return { ok: false, error: 'Add an email address we can reach you on.' };
    const genre = cleanString(body.genre, 80);
    if (!genre) return { ok: false, error: 'Add your genre.' };
    let tagline: string | null = null;
    if (body.tagline !== undefined && body.tagline !== null && body.tagline !== '') {
        tagline = cleanString(body.tagline, 100);
        if (!tagline) return { ok: false, error: 'Keep the tagline under 100 characters.' };
    }
    const bio = cleanString(body.bio, 1200);
    if (!bio || bio.length < 40) return { ok: false, error: 'Tell us about your sound in at least 40 characters.' };

    const tools = Array.isArray(body.aiTools) ? body.aiTools : [];
    const aiTools = [...new Set(tools.filter((t): t is string => typeof t === 'string' && (AI_TOOLS as readonly string[]).includes(t)))].slice(0, 6);
    if (!aiTools.length) return { ok: false, error: 'Pick at least one tool you make your music with.' };

    const rawLinks = body.links && typeof body.links === 'object' && !Array.isArray(body.links) ? (body.links as Record<string, unknown>) : {};
    const links: Partial<Record<LinkKey, string>> = {};
    for (const k of LINK_KEYS) {
        const v = rawLinks[k];
        if (v === undefined || v === null || v === '') continue;
        if (!isHttpsUrl(v) || v.length > 300) return { ok: false, error: `The ${k} link must be a full https:// address.` };
        links[k] = v;
    }

    const samples = Array.isArray(body.sampleUrls) ? body.sampleUrls : [];
    const sampleUrls: string[] = [];
    for (const v of samples) {
        if (v === '' || v === null || v === undefined) continue;
        if (!isHttpsUrl(v) || v.length > 300) return { ok: false, error: 'Each sample song link must be a full https:// address.' };
        sampleUrls.push(v);
    }
    if (!sampleUrls.length) return { ok: false, error: 'Add at least one link to a song we can hear.' };
    if (sampleUrls.length > 3) return { ok: false, error: 'Share up to 3 sample songs.' };

    if (body.rightsConfirmed !== true) return { ok: false, error: 'Please confirm you own or hold the commercial rights to the songs you share.' };
    if (body.aiDisclosed !== true) return { ok: false, error: 'Please confirm you are happy to be listed as an AI artist.' };

    return {
        ok: true,
        value: {
            artistName, contactName, email: email.toLowerCase(), genre, tagline, bio, aiTools, links, sampleUrls,
            wantsHumanMusician: body.wantsHumanMusician === true,
            hasHumanCollaborator: body.hasHumanCollaborator === true,
        },
    };
}

export function hashIp(ip: string): string {
    return createHash('sha256').update(`${process.env.ADMIN_SESSION_SECRET ?? ''}|${ip}`).digest('hex').slice(0, 32);
}

export type CreateResult = { ok: true; id: string } | { ok: false; duplicate: true };

export async function createApplication(v: ApplicationInput, ipHash: string): Promise<CreateResult> {
    try {
        const rows = await query<{ id: string }>(
            `insert into artist_applications
               (artist_name, contact_name, email, genre, tagline, bio, ai_tools, links, sample_urls,
                wants_human_musician, has_human_collaborator, rights_confirmed, ai_disclosed, terms_version, ip_hash)
             values ($1::text,$2::text,$3::text,$4::text,$5::text,$6::text,$7::jsonb,$8::jsonb,$9::jsonb,
                     $10::boolean,$11::boolean,true,true,$12::text,$13::text)
             returning id`,
            [v.artistName, v.contactName, v.email, v.genre, v.tagline, v.bio, JSON.stringify(v.aiTools), JSON.stringify(v.links),
                JSON.stringify(v.sampleUrls), v.wantsHumanMusician, v.hasHumanCollaborator, TERMS_VERSION, ipHash],
        );
        return { ok: true, id: rows[0].id };
    } catch (err) {
        if (/artist_applications_open_uq|duplicate key/i.test(String((err as Error)?.message))) return { ok: false, duplicate: true };
        throw err;
    }
}

const COLS = `id, created_at, status, artist_name, contact_name, email, genre, tagline, bio, ai_tools, links, sample_urls,
    wants_human_musician, has_human_collaborator, admin_notes, reviewed_at, reviewed_by, artist_slug`;

export async function listApplications(status?: AppStatus): Promise<ApplicationRow[]> {
    return query<ApplicationRow>(
        `select ${COLS} from artist_applications where ($1::text is null or status = $1::text) order by created_at desc limit 200`,
        [status ?? null],
    );
}

const ACCENTS = ['#C9A84C', '#38bdf8', '#f472b6', '#34d399', '#fb923c', '#c084fc', '#facc15'];
export function accentFor(name: string): string {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return ACCENTS[h % ACCENTS.length];
}

export type ReviewAction = 'approve' | 'decline' | 'waitlist' | 'reopen';
export type ReviewResult =
    | { ok: true; row: ApplicationRow }
    | { ok: false; status: 404 | 409; error: string };

export async function reviewApplication(
    id: string, action: ReviewAction, by: string, opts: { slug?: string; notes?: string | null } = {},
): Promise<ReviewResult> {
    const notes = opts.notes ?? null;
    if (action === 'approve') {
        if (!opts.slug) return { ok: false, status: 409, error: 'A page address is required to approve.' };
        try {
            const rows = await query<{ id: string }>(
                `with upd as (
                    update artist_applications
                       set status = 'approved', reviewed_at = now(), reviewed_by = $2::text, artist_slug = $3::text,
                           admin_notes = coalesce($4::text, admin_notes)
                     where id = $1::uuid and status <> 'approved'
                 returning *)
                 insert into label_artists (slug, name, tagline, genre, bio, accent, links, wants_human_musician, application_id)
                 select $3::text, artist_name, coalesce(tagline, ''), genre, bio, $5::text, links, wants_human_musician, id from upd
                 returning application_id as id`,
                [id, by, opts.slug, notes, accentFor(opts.slug)],
            );
            if (!rows.length) return { ok: false, status: 409, error: 'That application is already approved or no longer exists.' };
        } catch (err) {
            if (/label_artists_pkey|duplicate key/i.test(String((err as Error)?.message))) {
                return { ok: false, status: 409, error: 'That page address is taken. Pick another.' };
            }
            throw err;
        }
    } else {
        const status = action === 'decline' ? 'declined' : action === 'waitlist' ? 'waitlist' : 'pending';
        try {
            const rows = await query<{ artist_slug: string | null }>(
                `update artist_applications
                    set status = $2::text, reviewed_at = now(), reviewed_by = $3::text, admin_notes = coalesce($4::text, admin_notes)
                  where id = $1::uuid returning artist_slug`,
                [id, status, by, notes],
            );
            if (!rows.length) return { ok: false, status: 404, error: 'Application not found.' };
            // Moving an approved artist back out of "approved" takes their page down.
            if (rows[0].artist_slug) await query(`update label_artists set published = false where slug = $1::text`, [rows[0].artist_slug]);
        } catch (err) {
            if (/artist_applications_open_uq|duplicate key/i.test(String((err as Error)?.message))) {
                return { ok: false, status: 409, error: 'Another open application already exists for this artist and email.' };
            }
            throw err;
        }
    }
    const rows = await query<ApplicationRow>(`select ${COLS} from artist_applications where id = $1::uuid`, [id]);
    if (!rows.length) return { ok: false, status: 404, error: 'Application not found.' };
    return { ok: true, row: rows[0] };
}

export async function getApplication(id: string): Promise<ApplicationRow | null> {
    const rows = await query<ApplicationRow>(`select ${COLS} from artist_applications where id = $1::uuid`, [id]);
    return rows[0] ?? null;
}
