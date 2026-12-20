import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { bifrost, relay } from '@/lib/bifrost';

const ID = /^[0-9a-f]{32}$/;

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const check = await requireAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const { id } = await params;
    if (!ID.test(id)) return NextResponse.json({ error: 'Invalid song id' }, { status: 400 });
    return relay(() => bifrost('GET', `/v1/songs/${id}`));
}
