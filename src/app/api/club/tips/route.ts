import { NextResponse } from 'next/server';

// Separate fixed-price links. Configure only after verifying the label account,
// USD amount, one-time payment, locked quantity and receipt on each hosted page.
export function GET(request: Request) {
    const query = new URL(request.url).searchParams;
    const amount = query.get('amount') ?? '';
    const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
    const raw = process.env.CLUB_TIPS_ENABLED === 'true' && /^(1|3|5|10)$/.test(amount)
        ? process.env['CLUB_TIP_USD_' + amount] : undefined;
    const link = raw && /^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_-]+$/.test(raw)
        && !raw.includes('/test_') ? raw : null;
    if (query.get('go') === '1') {
        return link ? NextResponse.redirect(link, {status: 303, headers})
            : new Response('Tipping is unavailable. Go back to continue for free.', {status: 503, headers});
    }
    return NextResponse.json({ available: Boolean(link) }, { headers });
}
