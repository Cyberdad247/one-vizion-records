// Rhythm Booth — shared types, constants, level ladder and chart builders.

export const LANES = 5;
export const KEYS = ['A', 'S', 'D', 'F', 'J'];
export const LANE_COLORS = ['#06b6d4', '#d946ef', '#eab308', '#22c55e', '#f97316'];

export const WINDOW_PERFECT = 0.06;
export const WINDOW_GREAT = 0.11;
export const WINDOW_GOOD = 0.17;
export const MIN_SPACING = 0.2;

export const THEME_NAMES = ['Crystal', 'Orbit', 'Star', 'Bloom', 'Cubic', 'Mandala'] as const;
export const THEME_COLORS = ['#C9A84C', '#d946ef', '#eab308', '#f472b6', '#06b6d4', '#FFD275'];
/** Golden-ish angle (degrees) for the dot spiral fan of each theme. */
export const THEME_DOT_ANGLES = [137.508, 137.508, 144, 137.508, 90, 60];

export const PHASE_NAMES = ['Triangle', 'Square', 'Pentagon', 'Hexagon'];
export const PHASE_COLORS = ['#38bdf8', '#C9A84C', '#d946ef', '#FFD275'];

export const SPEEDS = {
    slow: { name: 'Slow', travel: 1.15 },
    medium: { name: 'Medium', travel: 0.85 },
    fast: { name: 'Fast', travel: 0.62 },
} as const;
export type SpeedId = keyof typeof SPEEDS;

export type LevelId = 'relax' | 'easy' | 'normal' | 'hard' | 'expert';
export interface LevelDef {
    id: LevelId;
    name: string;
    nps: number;
    speed: SpeedId;
    blurb: string;
}

export const LEVELS: LevelDef[] = [
    { id: 'relax', name: 'Relax', nps: 0.9, speed: 'slow', blurb: 'Chill and slow. Start here.' },
    { id: 'easy', name: 'Easy', nps: 1.4, speed: 'medium', blurb: 'One gentle step up.' },
    { id: 'normal', name: 'Normal', nps: 2.0, speed: 'medium', blurb: 'The house groove.' },
    { id: 'hard', name: 'Hard', nps: 2.8, speed: 'fast', blurb: 'Fast hands.' },
    { id: 'expert', name: 'Expert', nps: 3.6, speed: 'fast', blurb: 'Full overdrive.' },
];

export interface Section {
    start: number;
    end: number;
    theme: number;
}

export interface ChartNote {
    id: number;
    lane: number;
    time: number;
    theme: number;
}

export interface Chart {
    bpm: number;
    duration: number;
    notes: ChartNote[];
    sections: Section[];
    beatPeriod: number;
    beatOffset: number;
    title: string;
}

export interface Onset {
    time: number;
    strength: number;
    /** 0 = pure high (hats/cymbals), 1 = pure low (kick/bass). */
    low: number;
}

export interface AudioAnalysis {
    duration: number;
    bpm: number;
    beatPeriod: number;
    beatOffset: number;
    onsets: Onset[];
    sections: { start: number; end: number }[];
}

export function sectionThemeAt(sections: Section[], time: number): number {
    for (let i = sections.length - 1; i >= 0; i--) {
        if (time >= sections[i].start) return sections[i].theme;
    }
    return sections[0]?.theme ?? 0;
}

export function themeAt(chart: Chart, time: number): number {
    return sectionThemeAt(chart.sections, time);
}

export function beatIndexAt(chart: { beatPeriod: number; beatOffset: number }, time: number): number {
    return Math.floor((time - chart.beatOffset) / chart.beatPeriod);
}

export function beatPhaseAt(chart: { beatPeriod: number; beatOffset: number }, time: number): number {
    const pos = (time - chart.beatOffset) / chart.beatPeriod;
    return ((pos % 1) + 1) % 1;
}

// ── Built-in set (synthesized in the browser, 120 BPM, 48 s, 107 notes) ─────

export const BUILTIN_BPM = 120;
export const BUILTIN_DURATION = 48;
const BUILTIN_SECTIONS: Section[] = [
    { start: 0, end: 12, theme: 0 },   // Crystal
    { start: 12, end: 24, theme: 1 },  // Orbit
    { start: 24, end: 36, theme: 2 },  // Star
    { start: 36, end: 48, theme: 5 },  // Mandala
];

function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const BUILTIN_FULL_COUNT = 107;
let builtinFullNotesCache: { time: number; lane: number }[] | null = null;

/** The full 107-note built-in pattern, newest first? No: sorted by time. */
export function getBuiltinFullNotes(): { time: number; lane: number }[] {
    if (builtinFullNotesCache) return builtinFullNotesCache;
    const rand = mulberry32(0xc0ffee);
    const list: { time: number; lane: number }[] = [];
    let lastLane = -1;
    let secondLastLane = -1;
    const probs = [0.88, 0.04, 0.42, 0.04]; // quarter, 16th, 8th, 16th
    const start = 2.5;

    for (let step = 0; step < 16 * 24 && list.length < BUILTIN_FULL_COUNT; step++) {
        const time = start + step * 0.125;
        if (time > 47.0) break;
        if (rand() >= probs[step % 4]) continue;
        const prev = list.length ? list[list.length - 1].time : -10;
        if (time - prev < MIN_SPACING) continue;
        let lane = Math.floor(rand() * 5);
        if (lane === lastLane && lastLane === secondLastLane) {
            lane = (lane + 1 + Math.floor(rand() * 3)) % 5;
        }
        list.push({ time, lane });
        secondLastLane = lastLane;
        lastLane = lane;
    }

    // Pad if the pattern stops short, keeping the spacing rule.
    for (let t = 3.0; t < 47.0 && list.length < BUILTIN_FULL_COUNT; t += 0.375) {
        if (list.some(n => Math.abs(n.time - t) < MIN_SPACING)) continue;
        const lane = list.length % 5;
        list.push({ time: t, lane });
    }

    list.sort((a, b) => a.time - b.time);
    builtinFullNotesCache = list;
    return list;
}

export function buildBuiltinChart(level: LevelDef): Chart {
    const full = getBuiltinFullNotes();
    let picked = full;
    const target = Math.max(24, Math.min(full.length, Math.round(level.nps * 45)));

    if (target < full.length) {
        const gap = Math.max(MIN_SPACING, 0.42 / Math.max(level.nps, 0.2));
        const subset: { time: number; lane: number }[] = [];
        let last = -10;
        for (const n of full) {
            if (subset.length >= target) break;
            if (n.time - last >= gap) {
                subset.push(n);
                last = n.time;
            }
        }
        if (subset.length >= target * 0.7) picked = subset;
        else picked = full.slice(0, target);
    }

    const notes: ChartNote[] = picked.map((n, i) => ({
        id: i,
        lane: n.lane,
        time: n.time,
        theme: sectionThemeAt(BUILTIN_SECTIONS, n.time),
    }));

    return {
        bpm: BUILTIN_BPM,
        duration: BUILTIN_DURATION,
        notes,
        sections: BUILTIN_SECTIONS,
        beatPeriod: 60 / BUILTIN_BPM,
        beatOffset: 0,
        title: 'Built-in set',
    };
}

// ── Chart from a decoded .mp4 audio track ───────────────────────────────────

function insertSorted(times: number[], t: number): number {
    let lo = 0;
    let hi = times.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (times[mid] < t) lo = mid + 1;
        else hi = mid;
    }
    times.splice(lo, 0, t);
    return lo;
}

export function buildChartFromAnalysis(
    analysis: AudioAnalysis,
    level: LevelDef,
    title: string,
): Chart {
    const duration = Math.max(1, analysis.duration);
    let sections: Section[] = analysis.sections
        .filter(s => s.end - s.start > 1)
        .map((s, i) => ({ start: s.start, end: s.end, theme: i % THEME_NAMES.length }));
    if (sections.length === 0) {
        sections = [{ start: 0, end: duration, theme: 0 }];
    } else {
        // Cover the whole song even if the first beat is slightly after 0.
        sections[0] = { ...sections[0], start: 0 };
        sections[sections.length - 1] = { ...sections[sections.length - 1], end: duration };
    }

    const target = Math.max(8, Math.round(level.nps * Math.min(duration, 300)));
    const candidates = analysis.onsets
        .filter(o => o.time >= 0.8 && o.time <= duration - 0.4)
        .slice()
        .sort((a, b) => b.strength - a.strength);

    const selected: { time: number; low: number }[] = [];
    const times: number[] = [];
    for (const c of candidates) {
        if (selected.length >= target) break;
        // Must be at least MIN_SPACING from every already picked note.
        let ok = true;
        for (let i = 0; i < times.length; i++) {
            if (Math.abs(times[i] - c.time) < MIN_SPACING) {
                ok = false;
                break;
            }
        }
        if (!ok) continue;
        insertSorted(times, c.time);
        selected.push({ time: c.time, low: c.low });
    }

    // If the track gave us too few hits, fill in on the beat grid.
    const fillLow = [0.2, 0.8, 0.5, 0.2, 0.8];
    if (selected.length < target * 0.7 && analysis.beatPeriod > 0) {
        const gap = Math.max(MIN_SPACING, 0.95 / Math.max(level.nps, 0.3));
        let fillIndex = 0;
        for (let t = 1.4; t < duration - 0.5 && selected.length < target; t += gap) {
            let ok = true;
            for (let i = 0; i < times.length; i++) {
                if (Math.abs(times[i] - t) < MIN_SPACING) {
                    ok = false;
                    break;
                }
            }
            if (!ok) continue;
            insertSorted(times, t);
            selected.push({ time: t, low: fillLow[fillIndex++ % fillLow.length] });
        }
    }

    selected.sort((a, b) => a.time - b.time);

    let lowSeq = 0;
    let highSeq = 0;
    let last = -1;
    let secondLast = -1;
    const notes: ChartNote[] = selected.map((hit, i) => {
        let lane: number;
        if (hit.low >= 0.6) {
            lane = lowSeq % 2 === 0 ? 0 : 1;
            lowSeq++;
        } else if (hit.low <= 0.34) {
            lane = highSeq % 2 === 0 ? 3 : 4;
            highSeq++;
        } else {
            lane = 2;
        }
        if (lane === last && lane === secondLast) {
            if (lane === 0) lane = 1;
            else if (lane === 1) lane = 0;
            else if (lane === 3) lane = 4;
            else if (lane === 4) lane = 3;
            else lane = 2;
        }
        secondLast = last;
        last = lane;
        return { id: i, lane, time: hit.time, theme: sectionThemeAt(sections, hit.time) };
    });

    return {
        bpm: Math.round(analysis.bpm),
        duration,
        notes,
        sections,
        beatPeriod: analysis.beatPeriod || 0.5,
        beatOffset: analysis.beatOffset || 0,
        title,
    };
}
