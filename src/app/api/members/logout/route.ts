import { NextResponse } from 'next/server';
import { MEMBER_COOKIE, memberCookieOptions } from '@/lib/members';

export async function POST() {
    const res = NextResponse.json({ member: false });
    res.cookies.set(MEMBER_COOKIE, '', memberCookieOptions(0));
    return res;
}
