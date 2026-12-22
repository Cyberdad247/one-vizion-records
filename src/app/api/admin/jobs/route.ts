import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { isDbConfigured } from '@/lib/db';
import { handleRequest, listMusiciansAdmin, listRequestsAdmin, reviewMusician, type MusicianAction, type MusicianStatus, type RequestStatus } from '@/lib/musicians';
import { cleanString, isUuid, readJson } from '@/lib/validation';

const M_STATUS = ['pending', 'approved', 'declined'];
const R_STATUS = ['new', 'passed_on', 'closed'];

export async function GET(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    if (!isDbConfigured()) return NextResponse.json({ error: 'DATABASE_URL is not set', configured: false }, { status: 503 });
    const p = req.nextUrl.searchParams;
    const view = p.get('view') === 'requests' ? 'requests' : 'musicians';
    const status = p.get('status') ?? undefined;
    try {
        if (view === 'requests') {
            if (status && !R_STATUS.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
            return NextResponse.json({ requests: await listRequestsAdmin(status as RequestStatus | undefined) });
        }
        if (status && !M_STATUS.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        return NextResponse.json({ musicians: await listMusiciansAdmin(status as MusicianStatus | undefined) });
    } catch (err) {
        console.error('[api/admin/jobs] list failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load the job board' }, { status: 500 });
    }
}

/** Body: { kind: 'musician', id, action: approve|decline|reopen, notes? } or { kind: 'request', id, status: new|passed_on|closed } */
export async function PATCH(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    if (!isDbConfigured()) return NextResponse.json({ error: 'DATABASE_URL is not set' }, { status: 503 });
    const body = await readJson(req);
    if (!body || !isUuid(body.id)) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    try {
        if (body.kind === 'request') {
            if (typeof body.status !== 'string' || !R_STATUS.includes(body.status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
            const ok = await handleRequest(body.id, body.status as RequestStatus, check.session.email);
            return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Request not found' }, { status: 404 });
        }
        if (body.kind === 'musician') {
            const action = body.action as MusicianAction;
            if (!['approve', 'decline', 'reopen'].includes(action)) return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
            const notes = body.notes === undefined || body.notes === null || body.notes === '' ? null : cleanString(body.notes, 1000);
            if (body.notes && !notes) return NextResponse.json({ error: 'Notes must be under 1000 characters' }, { status: 400 });
            const row = await reviewMusician(body.id, action, check.session.email, notes);
            return row ? NextResponse.json({ musician: row }) : NextResponse.json({ error: 'Musician not found' }, { status: 404 });
        }
        return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
    } catch (err) {
        console.error('[api/admin/jobs] update failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not update' }, { status: 500 });
    }
}
