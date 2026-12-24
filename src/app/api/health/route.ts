// Process liveness only. No upstream calls or configuration disclosure.
export const dynamic = 'force-dynamic';
export function GET() {
    return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
}
