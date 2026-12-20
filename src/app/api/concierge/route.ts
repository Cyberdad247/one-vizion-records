import { NextRequest, NextResponse } from 'next/server';
import { buildSiteBrief, hermesConfig, systemPrompt } from '@/lib/concierge';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { readJson } from '@/lib/validation';

// Ask Vizion: visitor chat guide. The browser talks only to this route; the Hermes key stays here.
// Replies stream back as plain text.

const LIMIT = 20; // messages per IP per 10 minutes
const WINDOW_MS = 10 * 60_000;
const MAX_TURNS = 12;
const MAX_CHARS = 600;

export async function GET() {
    return NextResponse.json({ enabled: hermesConfig() !== null }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
    const hermes = hermesConfig();
    if (!hermes) return NextResponse.json({ error: 'The guide is offline right now' }, { status: 503 });

    const limit = rateLimit(`concierge:${getClientIp(req)}`, LIMIT, WINDOW_MS);
    if (!limit.ok) {
        return NextResponse.json(
            { error: 'Lots of questions! Give it a few minutes and ask again.' },
            { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
        );
    }

    const body = await readJson(req);
    const raw: unknown[] = body && Array.isArray(body.messages) ? body.messages : [];
    const messages = raw
        .slice(-MAX_TURNS)
        .filter((m): m is { role: string; content: string } =>
            !!m && typeof m === 'object' && typeof (m as { content?: unknown }).content === 'string'
            && ['user', 'assistant'].includes((m as { role?: unknown }).role as string))
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content.slice(0, MAX_CHARS) }));
    if (!messages.length || messages[messages.length - 1].role !== 'user' || !messages[messages.length - 1].content.trim()) {
        return NextResponse.json({ error: 'Ask a question' }, { status: 400 });
    }

    let upstream: Response;
    try {
        upstream = await fetch(`${hermes.base}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hermes.key}` },
            body: JSON.stringify({
                model: hermes.model,
                stream: true,
                temperature: 0.5,
                max_tokens: 400,
                messages: [{ role: 'system', content: systemPrompt(await buildSiteBrief()) }, ...messages],
            }),
            redirect: 'error',
            signal: AbortSignal.timeout(60_000),
        });
    } catch {
        return NextResponse.json({ error: 'The guide did not answer. Try again in a moment.' }, { status: 502 });
    }
    if (!upstream.ok || !upstream.body) {
        console.error('[api/concierge] Hermes returned', upstream.status);
        return NextResponse.json({ error: 'The guide is having trouble right now.' }, { status: 502 });
    }

    // OpenAI-style server-sent events in, plain text out. A non-streaming JSON reply also works.
    const isJson = (upstream.headers.get('content-type') ?? '').includes('application/json');
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
            let buf = '';
            const emit = (text: unknown) => { if (typeof text === 'string' && text) controller.enqueue(encoder.encode(text)); };
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buf += decoder.decode(value, { stream: true });
                    if (isJson) continue;
                    let nl;
                    while ((nl = buf.indexOf('\n')) >= 0) {
                        const line = buf.slice(0, nl).trim();
                        buf = buf.slice(nl + 1);
                        if (!line.startsWith('data:')) continue;
                        const data = line.slice(5).trim();
                        if (data === '[DONE]') continue;
                        try { emit(JSON.parse(data)?.choices?.[0]?.delta?.content); } catch { /* skip partial or keep-alive lines */ }
                    }
                }
                if (isJson) {
                    try { emit(JSON.parse(buf)?.choices?.[0]?.message?.content); } catch { /* ignore */ }
                }
            } catch {
                emit('\n\n(The answer was cut off. Try asking again.)');
            }
            controller.close();
        },
        cancel() { reader.cancel().catch(() => {}); },
    });
    return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
