import { NextRequest } from 'next/server';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export type AdminCheck =
    | { ok: true; userId: string; admin: SupabaseClient }
    | { ok: false; status: 401 | 403 | 503; error: string };

/**
 * Check the Authorization: Bearer <access_token> header.
 * Verifies the token with Supabase Auth, then checks the admins table.
 * Only the server can read the admins table (service-role key).
 */
export async function requireAdmin(req: NextRequest): Promise<AdminCheck> {
    const admin = getSupabaseAdmin();
    if (!admin) return { ok: false, status: 503, error: 'Server not configured' };

    const header = req.headers.get('authorization') ?? '';
    const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
    if (!token) return { ok: false, status: 401, error: 'Sign in required' };

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) return { ok: false, status: 401, error: 'Invalid session' };

    const { data: row, error: rowError } = await admin
        .from('admins')
        .select('user_id')
        .eq('user_id', userData.user.id)
        .maybeSingle();

    if (rowError) {
        console.error('[admin-auth] admins lookup failed:', rowError.message);
        return { ok: false, status: 503, error: 'Admin check unavailable' };
    }
    if (!row) return { ok: false, status: 403, error: 'Not an admin account' };

    return { ok: true, userId: userData.user.id, admin };
}
