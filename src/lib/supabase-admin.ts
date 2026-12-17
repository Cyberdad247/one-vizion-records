import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase client that uses the service-role key.
 * Never import this file from a "use client" component.
 * Returns null when the server is not configured, so callers can reply 503.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
    if (!url || url === 'https://placeholder.supabase.co' || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

/**
 * Read-only client using the public anon key.
 * Safe to use for GET handlers that read public tables.
 */
export function getSupabaseRead(): SupabaseClient | null {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
    if (!url || url === 'https://placeholder.supabase.co' || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}
