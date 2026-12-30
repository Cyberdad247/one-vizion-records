'use client';

import { useCallback, useEffect, useRef } from 'react';
import { getAdminToken } from '@/lib/admin-client';

// Hosts the standalone rhythm booth (public/booth/index.html) in a same-origin iframe.
// The page owns all network calls: it sends the booth its config and the track catalog,
// saves settings from the Developer panel (admin role) and posts scores (player role).
//
// Messages, all same-origin:
//   booth → page: ovr:ready, ovr:result, ovr:track, ovr:submitScore, ovr:saveConfig
//   page → booth: ovr:init { role, config, tracks }, ovr:config, ovr:saved, ovr:scoreSaved

type Role = 'player' | 'admin';
type BoothMessage = { type?: unknown; [key: string]: unknown };

const GUEST_KEY = 'ovr_guest_id';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SONG = /^[a-z0-9-]{1,40}$/;

function guestId(): string {
    let id: string | null = null;
    try { id = window.localStorage.getItem(GUEST_KEY); } catch { /* storage blocked */ }
    if (!id || !UUID.test(id)) {
        id = crypto.randomUUID();
        try { window.localStorage.setItem(GUEST_KEY, id); } catch { /* storage blocked */ }
    }
    return id;
}

const wholeNumber = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

export default function BoothFrame({ role = 'player', title = 'One Vizion rhythm booth' }: { role?: Role; title?: string }) {
    const frame = useRef<HTMLIFrameElement>(null);
    const payload = useRef<{ config: unknown; tracks: unknown[] } | null>(null);

    const send = useCallback((msg: unknown) => {
        frame.current?.contentWindow?.postMessage(msg, window.location.origin);
    }, []);

    // The home page is prerendered, so the booth can load before React is listening.
    // Init is therefore sent whenever data arrives, when the booth says it is ready, and when the frame loads.
    // The booth treats repeated inits as the same settings.
    const sendInit = useCallback(() => {
        if (payload.current) send({ type: 'ovr:init', role, ...payload.current });
    }, [role, send]);

    // Load settings and catalog once, then hand them to the booth.
    useEffect(() => {
        let alive = true;
        const get = (url: string) => fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        Promise.all([get('/api/booth-config'), get('/api/tracks')]).then(([cfg, cat]) => {
            if (!alive) return;
            payload.current = {
                config: cfg?.config ?? {},
                tracks: Array.isArray(cat?.tracks) ? cat.tracks : [],
            };
            sendInit();
        });
        return () => { alive = false; };
    }, [sendInit]);

    useEffect(() => {
        async function saveConfig(config: unknown) {
            const token = getAdminToken();
            if (!token) return send({ type: 'ovr:saved', ok: false, error: 'Session expired. Sign in again.' });
            try {
                const res = await fetch('/api/admin/booth-config', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ config }),
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) return send({ type: 'ovr:saved', ok: false, error: json.error ?? `HTTP ${res.status}` });
                if (payload.current) payload.current.config = json.config;
                send({ type: 'ovr:saved', ok: true });
            } catch {
                send({ type: 'ovr:saved', ok: false, error: 'Network error' });
            }
        }

        async function submitScore(result: Record<string, unknown>, displayName: unknown) {
            if (result.watch || result.studio) return send({ type: 'ovr:scoreSaved', ok: false, error: 'Practice runs are not ranked' });
            try {
                const res = await fetch('/api/leaderboard', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: guestId(),
                        display_name: typeof displayName === 'string' ? displayName.slice(0, 24) : 'Guest',
                        score: wholeNumber(result.score),
                        combo: wholeNumber(result.maxCombo),
                        perfect: wholeNumber(result.perfect),
                        track_id: typeof result.trackId === 'string' && UUID.test(result.trackId) ? result.trackId : null,
                        song: typeof result.song === 'string' && SONG.test(result.song) ? result.song : undefined,
                        song_title: typeof result.songTitle === 'string' ? result.songTitle.slice(0, 80) : undefined,
                        accuracy: typeof result.accuracy === 'number' && result.accuracy >= 0 && result.accuracy <= 100 ? result.accuracy : undefined,
                        level: typeof result.level === 'number' && Number.isInteger(result.level) && result.level >= 0 && result.level <= 3 ? result.level : undefined,
                        grade: typeof result.rank === 'string' && /^[SABC]$/.test(result.rank) ? result.rank : undefined,
                    }),
                });
                const json = await res.json().catch(() => ({}));
                send({
                    type: 'ovr:scoreSaved',
                    ok: res.ok,
                    place: res.ok && typeof json.place === 'number' ? json.place : undefined,
                    allPlace: res.ok && typeof json.all_time_place === 'number' ? json.all_time_place : undefined,
                    error: res.ok ? undefined : json.error ?? `HTTP ${res.status}`,
                });
            } catch {
                send({ type: 'ovr:scoreSaved', ok: false, error: 'Network error' });
            }
        }

        function onMessage(e: MessageEvent) {
            if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
            const m = e.data as BoothMessage;
            if (!m || typeof m !== 'object') return;
            if (m.type === 'ovr:ready') sendInit();
            else if (m.type === 'ovr:saveConfig' && role === 'admin') void saveConfig(m.config);
            else if (m.type === 'ovr:submitScore' && role === 'player' && m.result && typeof m.result === 'object') {
                void submitScore(m.result as Record<string, unknown>, m.display_name);
            }
        }

        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, [role, send, sendInit]);

    return (
        <iframe
            ref={frame}
            src={role === 'admin' ? '/booth/index.html#developer' : '/booth/index.html'}
            title={title}
            allow="autoplay; fullscreen; web-share; clipboard-write"
            onLoad={sendInit}
            style={{ border: 0, width: '100%', height: '100%', display: 'block', background: '#050507' }}
        />
    );
}
