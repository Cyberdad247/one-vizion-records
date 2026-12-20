import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';
import { checkAccessCode, createMemberSession, isMembersConfigured, MEMBER_COOKIE, memberCookieOptions } from '@/lib/members';

// 8 code attempts per IP per 10 minutes.
const LIMIT = 8;
const WINDOW_MS = 10 * 60_000;

export async function POST(req: NextRequest) {
    if (!isMembersConfigured()) {
        return NextResponse.json({ error: 'Members access is not set up yet' }, { status: 503 });
    }
    const limit = rateLimit(`member-login:${getClientIp(req)}`, LIMIT, WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Too many attempts. Try again later.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    const code = body && typeof body.code === 'string' ? body.code.slice(0, 200) : '';
    if (!code.trim()) return NextResponse.json({ error: 'Enter your access code' }, { status: 400 });

    const id = await checkAccessCode(code);
    if (!id) return NextResponse.json({ error: 'That code did not work' }, { status: 401 });

    const res = NextResponse.json({ member: true });
    res.cookies.set(MEMBER_COOKIE, await createMemberSession(id), memberCookieOptions());
    return res;
}
