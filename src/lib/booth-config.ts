// Rhythm booth settings, edited in the admin Booth tab and stored as the `ovr:booth-config` note.
// The same rules run inside public/booth/index.html (cleanCfg), so a config is always safe to apply.
// Safe to import from client and server code: no secrets, no server-only modules.

export const BOOTH_THEMES = ['christmas', 'nye', 'vizion', 'cyber', 'obsidian'] as const;
export type BoothTheme = (typeof BOOTH_THEMES)[number];

export const BOOTH_FEATURES = ['upload', 'studio', 'watch', 'practice', 'exportBeatmap', 'webgpu', 'stats'] as const;
export type BoothFeature = (typeof BOOTH_FEATURES)[number];

export interface BoothConfig {
    schema: 'ovr.booth-config.v1';
    theme: { mode: 'auto' | BoothTheme; enabled: BoothTheme[] };
    branding: { brand: string; banner: string; title: string };
    defaults: { level: 0 | 1 | 2 | 3; speed: 'auto' | 'slow' | 'medium' | 'fast'; noFail: boolean };
    features: Record<BoothFeature, boolean>;
    gameplay: { hitWindow: number; graduateAt: number; relaxGraduateAt: number };
    catalog: { builtIn: boolean; trackIds: string[] };
}

export const DEFAULT_BOOTH_CONFIG: BoothConfig = {
    schema: 'ovr.booth-config.v1',
    theme: { mode: 'auto', enabled: [...BOOTH_THEMES] },
    branding: { brand: '', banner: '', title: '' },
    defaults: { level: 0, speed: 'auto', noFail: false },
    features: { upload: true, studio: true, watch: true, practice: true, exportBeatmap: true, webgpu: true, stats: true },
    gameplay: { hitWindow: 1, graduateAt: 85, relaxGraduateAt: 75 },
    catalog: { builtIn: true, trackIds: [] },
};

const SPEEDS = ['auto', 'slow', 'medium', 'fast'] as const;
const TRACK_ID = /^[0-9a-f-]{36}$/i;

function obj(v: unknown): Record<string, unknown> {
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function text(v: unknown, max: number): string {
    // Strip control characters, trim, cap length. The booth renders these with textContent only.
    return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';
}

function clamp(v: unknown, min: number, max: number, fallback: number): number {
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

function isTheme(v: unknown): v is BoothTheme {
    return typeof v === 'string' && (BOOTH_THEMES as readonly string[]).includes(v);
}

/** Turn any input into a valid config. Unknown or out-of-range values fall back to defaults. */
export function sanitizeBoothConfig(input: unknown): BoothConfig {
    const x = obj(input);
    const th = obj(x.theme), br = obj(x.branding), df = obj(x.defaults);
    const fe = obj(x.features), gp = obj(x.gameplay), ca = obj(x.catalog);
    const d = DEFAULT_BOOTH_CONFIG;

    let enabled: BoothTheme[] = [...d.theme.enabled];
    if (Array.isArray(th.enabled)) {
        const picked = BOOTH_THEMES.filter(k => (th.enabled as unknown[]).includes(k));
        if (picked.length) enabled = picked;
    }
    const mode: BoothConfig['theme']['mode'] = th.mode === 'auto' || isTheme(th.mode) ? th.mode : 'auto';
    if (mode !== 'auto' && !enabled.includes(mode)) enabled.push(mode);

    const level = Number.isInteger(df.level) && (df.level as number) >= 0 && (df.level as number) <= 3
        ? (df.level as 0 | 1 | 2 | 3) : d.defaults.level;
    const speed = (SPEEDS as readonly unknown[]).includes(df.speed)
        ? (df.speed as BoothConfig['defaults']['speed']) : d.defaults.speed;

    const features = { ...d.features };
    for (const k of BOOTH_FEATURES) if (typeof fe[k] === 'boolean') features[k] = fe[k] as boolean;

    const trackIds = Array.isArray(ca.trackIds)
        ? [...new Set(ca.trackIds.filter((v): v is string => typeof v === 'string' && TRACK_ID.test(v)))].slice(0, 100)
        : [];

    return {
        schema: 'ovr.booth-config.v1',
        theme: { mode, enabled },
        branding: { brand: text(br.brand, 48), banner: text(br.banner, 48), title: text(br.title, 40) },
        defaults: { level, speed, noFail: typeof df.noFail === 'boolean' ? df.noFail : d.defaults.noFail },
        features,
        gameplay: {
            hitWindow: Math.round(clamp(gp.hitWindow, 0.7, 1.5, 1) * 100) / 100,
            graduateAt: Math.round(clamp(gp.graduateAt, 50, 100, 85)),
            relaxGraduateAt: Math.round(clamp(gp.relaxGraduateAt, 50, 100, 75)),
        },
        catalog: { builtIn: typeof ca.builtIn === 'boolean' ? ca.builtIn : d.catalog.builtIn, trackIds },
    };
}
