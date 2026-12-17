import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
    const check = await requireAdmin(req);
    if (!check.ok) {
        return NextResponse.json({ admin: false, error: check.error }, { status: check.status });
    }
    return NextResponse.json({ admin: true, user_id: check.userId });
}
