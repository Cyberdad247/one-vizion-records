import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { bifrost, relay } from '@/lib/bifrost';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const { id } = await params;
    if (!/^[0-9a-f]{32}$/.test(id)) return NextResponse.json({ error: 'Invalid song id' }, { status: 400 });
    return relay(() => bifrost('POST', `/v1/songs/${id}/stop`, { actor: { id: check.session.email } }));
}
