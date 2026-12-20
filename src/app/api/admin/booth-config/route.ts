import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { isNotebookConfigured, saveBoothConfig } from '@/lib/notebook';
import { sanitizeBoothConfig } from '@/lib/booth-config';
import { readJson } from '@/lib/validation';

// Admin only: save the rhythm booth settings from the admin Booth tab.
export async function PUT(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

    if (!isNotebookConfigured()) {
        return NextResponse.json({ error: 'Storage is not configured' }, { status: 503 });
    }

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const config = sanitizeBoothConfig(body.config ?? body);
    try {
        await saveBoothConfig(config);
    } catch (err) {
        console.error('[api/admin/booth-config] save failed:', err instanceof Error ? err.message : err);
        return NextResponse.json({ error: 'Could not save booth settings' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, config });
}
