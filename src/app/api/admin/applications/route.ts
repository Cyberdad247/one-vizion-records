import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { isDbConfigured } from '@/lib/db';
import { listApplications, type AppStatus } from '@/lib/applications';

const STATUSES = ['pending', 'approved', 'declined', 'waitlist'];

export async function GET(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    if (!isDbConfigured()) return NextResponse.json({ error: 'DATABASE_URL is not set', configured: false }, { status: 503 });

    const status = req.nextUrl.searchParams.get('status');
    if (status && !STATUSES.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    try {
        const applications = await listApplications((status as AppStatus | null) ?? undefined);
        return NextResponse.json({ applications });
    } catch (err) {
        console.error('[api/admin/applications] list failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not load applications' }, { status: 500 });
    }
}
