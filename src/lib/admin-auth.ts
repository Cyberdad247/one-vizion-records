import { NextRequest } from 'next/server';
import { isAdminAuthConfigured, verifyAdminSession, type AdminSession } from '@/lib/admin-session';

export type AdminCheck =
    | { ok: true; session: AdminSession }
    | { ok: false; status: 401 | 403 | 503; error: string };

/**
 * Check the Authorization: Bearer <token> header.
 * The token is a signed admin session issued by POST /api/admin/login.
 */
export async function requireAdmin(req: NextRequest): Promise<AdminCheck> {
    if (!isAdminAuthConfigured()) {
        return { ok: false, status: 503, error: 'Admin access is not configured' };
    }

    const header = req.headers.get('authorization') ?? '';
    const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
    if (!token) return { ok: false, status: 401, error: 'Sign in required' };

    const session = await verifyAdminSession(token);
    if (!session) return { ok: false, status: 401, error: 'Invalid or expired session' };

    return { ok: true, session };
}
