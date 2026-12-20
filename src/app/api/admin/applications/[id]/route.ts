import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { isDbConfigured } from '@/lib/db';
import { getApplication, reviewApplication, type ReviewAction } from '@/lib/applications';
import { getRoster, slugify } from '@/lib/roster';
import { cleanString, isUuid, readJson } from '@/lib/validation';

const ACTIONS: ReviewAction[] = ['approve', 'decline', 'waitlist', 'reopen'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    if (!isDbConfigured()) return NextResponse.json({ error: 'DATABASE_URL is not set' }, { status: 503 });

    const { id } = await params;
    if (!isUuid(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    const action = body.action as ReviewAction;
    if (!ACTIONS.includes(action)) return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

    const notes = body.notes === undefined || body.notes === null || body.notes === '' ? null : cleanString(body.notes, 1000);
    if (body.notes && !notes) return NextResponse.json({ error: 'Notes must be under 1000 characters' }, { status: 400 });

    try {
        let slug: string | undefined;
        if (action === 'approve') {
            const app = await getApplication(id);
            if (!app) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
            const wanted = body.slug === undefined || body.slug === '' ? slugify(app.artist_name) : String(body.slug).toLowerCase();
            if (!SLUG_RE.test(wanted) || wanted.length > 60) {
                return NextResponse.json({ error: 'The page address can use letters, numbers and dashes only.' }, { status: 400 });
            }
            const taken = new Set((await getRoster()).artists.map(a => a.slug));
            if (taken.has(wanted)) return NextResponse.json({ error: 'That page address is taken. Pick another.' }, { status: 409 });
            slug = wanted;
        }
        const result = await reviewApplication(id, action, check.session.email, { slug, notes });
        if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
        return NextResponse.json({ application: result.row });
    } catch (err) {
        console.error('[api/admin/applications] review failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not update the application' }, { status: 500 });
    }
}
