import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { cleanString, readJson } from '@/lib/validation';
import { createAdminSession, isAdminAuthConfigured, verifyAdminPassword } from '@/lib/admin-session';

// 10 login attempts per IP per 5 minutes.
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 5 * 60_000;

export async function POST(req: NextRequest) {
    if (!isAdminAuthConfigured()) {
        return NextResponse.json({ error: 'Admin login is not configured' }, { status: 503 });
    }

    const limit = rateLimit(`login:${getClientIp(req)}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Too many attempts. Try again later.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const email = cleanString(body.email, 254);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !email.includes('@') || !password) {
        return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    if (!(await verifyAdminPassword(password))) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const session = await createAdminSession(email);
    return NextResponse.json({ token: session.token, expires_at: session.expires_at, email });
}
