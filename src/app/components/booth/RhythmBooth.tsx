"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Pause, Play, RotateCcw, Upload, Eye, Timer, X } from 'lucide-react';
import {
    KEYS,
    LANE_COLORS,
    LEVELS,
    PHASE_COLORS,
    SPEEDS,
    THEME_COLORS,
    WINDOW_GOOD,
    WINDOW_GREAT,
    WINDOW_PERFECT,
    beatIndexAt,
    beatPhaseAt,
    buildBuiltinChart,
    buildChartFromAnalysis,
    themeAt,
    type AudioAnalysis,
    type Chart,
    type SpeedId,
} from '@/lib/rhythm-booth/core';
import { analyzeAudioBuffer } from '@/lib/rhythm-booth/analyze';
import { scheduleBuiltinSong } from '@/lib/rhythm-booth/synth';
import {
    computeJourneyGeometry,
    drawBooth,
    drawJourney,
    type BoothState,
    type JourneyFx,
    type JourneyState,
    type RuntimeNote,
} from './boothDraw';

type UiPhase = 'idle' | 'countin' | 'playing' | 'paused' | 'results';

interface Session {
    chart: Chart;
    notes: RuntimeNote[];
    phaseIdx: number;
    combo: number;
    streak: number;
    maxCombo: number;
    score: number;
    perfect: number;
    great: number;
    good: number;
    miss: number;
    errSum: number;
    errCount: number;
    judged: number;
    travel: number;
    watch: boolean;
    levelIdx: number;
    countinEndsAt: number;
    audioStartCtx: number;
    stops: AudioScheduledSourceNode[];
    songBus: GainNode | null;
    lastTheme: number;
    fx: JourneyFx;
}

interface ResultsData {
    score: number;
    maxCombo: number;
    perfect: number;
    great: number;
    good: number;
    miss: number;
    accuracy: number;
    rank: string;
    avgErrMs: number;
    total: number;
    levelIdx: number;
    watch: boolean;
    title: string;
    bpm: number;
    graduated: boolean;
}

interface Mp4Meta {
    bpm: number;
    duration: number;
    sections: number;
    fallback: boolean;
}

interface AudioBundle {
    ctx: AudioContext | null;
    master: GainNode | null;
    analyser: AnalyserNode | null;
    videoSource: MediaElementAudioSourceNode | null;
}

interface AnalysisUi {
    status: 'idle' | 'analyzing' | 'ready' | 'error';
    message?: string;
}

interface CalibState {
    clicks: number;
    need: number;
    taps: number;
    done: boolean;
    measured?: number;
}

const COUNTIN_MS = 1500;
const CALIB_CLICKS = 10;

function createFx(): JourneyFx {
    return {
        particles: [],
        shockwaves: [],
        beamAt: [-9, -9, -9, -9, -9],
        rating: null,
        themeBanner: null,
        hitAt: -9,
        missAt: -9,
        mediaFlashAt: -9,
        phaseUpAt: -9,
        themeChangeAt: -9,
    };
}

function monoStyle(size: number): React.CSSProperties {
    return {
        fontFamily: 'var(--font-geist-mono, ui-monospace, monospace)',
        fontSize: `${size}px`,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
    };
}

export default function RhythmBooth() {
    const boothWrapRef = useRef<HTMLDivElement | null>(null);
    const journeyWrapRef = useRef<HTMLDivElement | null>(null);
    const boothCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const journeyCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // UI state (also mirrored in refs for the animation loop).
    const [uiPhase, setUiPhase] = useState<UiPhase>('idle');
    const phaseRef = useRef<UiPhase>('idle');
    const [levelIdx, setLevelIdx] = useState(0);
    const levelIdxRef = useRef(0);
    const [speedId, setSpeedId] = useState<SpeedId>('slow');
    const speedIdRef = useRef<SpeedId>('slow');
    const [watchMode, setWatchMode] = useState(false);
    const watchRef = useRef(false);
    const [offsetMs, setOffsetMs] = useState(0);
    const offsetRef = useRef(0);
    const [unlockedIdx, setUnlockedIdx] = useState(0);
    const unlockedRef = useRef(0);
    const [sourceKind, setSourceKind] = useState<'builtin' | 'mp4'>('builtin');
    const sourceRef = useRef<'builtin' | 'mp4'>('builtin');
    const [mp4Name, setMp4Name] = useState('');
    const mp4NameRef = useRef('');
    const [mp4Meta, setMp4Meta] = useState<Mp4Meta | null>(null);
    const [analysisUi, setAnalysisUi] = useState<AnalysisUi>({ status: 'idle' });
    const [videoError, setVideoError] = useState(false);
    const videoErrorRef = useRef(false);
    const [results, setResults] = useState<ResultsData | null>(null);
    const [errorApplied, setErrorApplied] = useState(false);
    const [calibrating, setCalibrating] = useState(false);
    const calibratingRef = useRef(false);
    const [calib, setCalib] = useState<CalibState>({ clicks: 0, need: CALIB_CLICKS, taps: 0, done: false });
    const [activeLanes, setActiveLanes] = useState<boolean[]>([false, false, false, false, false]);
    const activeLanesRef = useRef<boolean[]>([false, false, false, false, false]);

    // Engine refs.
    const sessionRef = useRef<Session | null>(null);
    const audioRef = useRef<AudioBundle>({ ctx: null, master: null, analyser: null, videoSource: null });
    const analysisRef = useRef<AudioAnalysis | null>(null);
    const mp4BufferRef = useRef<AudioBuffer | null>(null);
    const mp4UseVideoAudioRef = useRef(false);
    const objectUrlRef = useRef<string | null>(null);
    const chartRef = useRef<Chart | null>(null);
    const demoChartRef = useRef<Chart | null>(null);
    const demoNotesRef = useRef<RuntimeNote[]>([]);
    const demoFxRef = useRef<JourneyFx>(createFx());
    const geometryRef = useRef(computeJourneyGeometry(360, 320));
    const visualTimeRef = useRef(0);
    const pendingStartRef = useRef<(() => void) | null>(null);
    const calibCtxRef = useRef<AudioContext | null>(null);
    const calibNodesRef = useRef<AudioScheduledSourceNode[]>([]);
    const calibTimersRef = useRef<number[]>([]);
    const calibDataRef = useRef<{ clicks: number[]; taps: (number | undefined)[]; done: boolean }>({
        clicks: [],
        taps: [],
        done: false,
    });

    const setPhase = useCallback((next: UiPhase) => {
        phaseRef.current = next;
        setUiPhase(next);
    }, []);

    const setLaneActive = useCallback((lane: number, active: boolean) => {
        activeLanesRef.current[lane] = active;
        setActiveLanes(prev => {
            if (prev[lane] === active) return prev;
            const next = [...prev];
            next[lane] = active;
            return next;
        });
    }, []);

    const setOffsetValue = useCallback((ms: number) => {
        const clamped = Math.max(-300, Math.min(300, Math.round(ms)));
        offsetRef.current = clamped;
        setOffsetMs(clamped);
        try {
            localStorage.setItem('ovr_booth_offset', String(clamped));
        } catch {
            /* storage unavailable */
        }
    }, []);

    const adjustOffset = useCallback(
        (delta: number) => {
            setOffsetValue(offsetRef.current + delta);
        },
        [setOffsetValue],
    );

    const selectLevel = useCallback((idx: number) => {
        const safe = Math.max(0, Math.min(LEVELS.length - 1, idx));
        levelIdxRef.current = safe;
        setLevelIdx(safe);
        const sp = LEVELS[safe].speed;
        speedIdRef.current = sp;
        setSpeedId(sp);
    }, []);

    const selectSpeed = useCallback((id: SpeedId) => {
        speedIdRef.current = id;
        setSpeedId(id);
    }, []);

    const toggleWatch = useCallback((next: boolean) => {
        watchRef.current = next;
        setWatchMode(next);
        if (!next && levelIdxRef.current > unlockedRef.current) {
            selectLevel(unlockedRef.current);
        }
    }, [selectLevel]);

    const ensureAudio = useCallback((): AudioBundle => {
        const a = audioRef.current;
        if (!a.ctx) {
            const Ctor = typeof AudioContext !== 'undefined' ? AudioContext : undefined;
            if (Ctor) {
                const ctx = new Ctor();
                const master = ctx.createGain();
                master.gain.value = 0.85;
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 512;
                analyser.smoothingTimeConstant = 0.72;
                master.connect(analyser);
                analyser.connect(ctx.destination);
                a.ctx = ctx;
                a.master = master;
                a.analyser = analyser;
            }
        }
        if (a.ctx && a.ctx.state === 'suspended') {
            void a.ctx.resume();
        }
        return a;
    }, []);

    useEffect(() => {
        videoErrorRef.current = videoError;
    }, [videoError]);

    // Restore saved settings after mount.
    useEffect(() => {
        let current = true;
        queueMicrotask(() => {
            if (!current) return;
            try {
                const rawOffset = localStorage.getItem('ovr_booth_offset');
                if (rawOffset !== null) {
                    const v = Number(rawOffset);
                    if (Number.isFinite(v)) {
                        const clamped = Math.max(-300, Math.min(300, Math.round(v)));
                        offsetRef.current = clamped;
                        setOffsetMs(clamped);
                    }
                }
                const rawUnlocked = localStorage.getItem('ovr_booth_unlocked');
                if (rawUnlocked !== null) {
                    const v = Number(rawUnlocked);
                    if (Number.isFinite(v)) {
                        const idx = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(v)));
                        unlockedRef.current = idx;
                        setUnlockedIdx(idx);
                    }
                }
            } catch {
                /* storage unavailable */
            }
        });
        return () => { current = false; };
    }, []);

    // ── Scoring / session helpers ──────────────────────────────────────────

    const judgeNote = useCallback(
        (note: RuntimeNote, rating: 'PERFECT' | 'GREAT' | 'GOOD', errSec: number) => {
            const s = sessionRef.current;
            if (!s || note.state !== 'pending') return;
            note.state = 'hit';
            note.rating = rating;
            s.judged++;
            s.combo++;
            s.streak++;
            if (s.combo > s.maxCombo) s.maxCombo = s.combo;
            if (rating === 'PERFECT') {
                s.perfect++;
                s.score += 100;
            } else if (rating === 'GREAT') {
                s.great++;
                s.score += 60;
            } else {
                s.good++;
                s.score += 30;
            }
            s.errSum += errSec;
            s.errCount++;

            const now = performance.now() / 1000;
            s.fx.hitAt = now;
            s.fx.beamAt[note.lane] = now;

            // Golden-angle particle burst: 16 on Perfect, 8 otherwise.
            const geo = geometryRef.current;
            const ring = geo.rings[note.lane];
            const count = rating === 'PERFECT' ? 16 : 8;
            const golden = Math.PI * (3 - Math.sqrt(5));
            const laneColor = LANE_COLORS[note.lane];
            for (let i = 0; i < count; i++) {
                const a = i * golden + now * 0.7;
                const sp = (34 + (i % 4) * 20) * (0.75 + Math.random() * 0.55);
                s.fx.particles.push({
                    x: ring.x,
                    y: ring.y,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp - 18,
                    age: 0,
                    life: 0.42 + Math.random() * 0.34,
                    size: 1.5 + Math.random() * 2.1,
                    color: i % 3 === 0 ? '#FFD275' : laneColor,
                    shape: i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
                    rot: a,
                    spin: (Math.random() - 0.5) * 8,
                });
            }
            if (s.fx.particles.length > 700) {
                s.fx.particles.splice(0, s.fx.particles.length - 700);
            }

            const timing = errSec > 0.012 ? 'late' : errSec < -0.012 ? 'early' : '';
            const sub = rating === 'PERFECT' ? '' : timing;
            const color = rating === 'PERFECT' ? '#38bdf8' : rating === 'GREAT' ? '#d946ef' : '#eab308';
            s.fx.rating = { text: rating, sub, color, at: now };

            // Clean-hit streak: every 8 evolves the gates (triangle -> square -> pentagon -> hexagon).
            const newPhase = Math.min(3, Math.floor(s.streak / 8));
            if (newPhase > s.phaseIdx) {
                s.phaseIdx = newPhase;
                s.fx.phaseUpAt = now;
                s.fx.mediaFlashAt = now;
                s.fx.shockwaves.push({ at: now, sides: 3 + newPhase, color: PHASE_COLORS[newPhase] });
            } else if (newPhase < s.phaseIdx) {
                s.phaseIdx = newPhase;
            }
        },
        [],
    );

    const judgeMiss = useCallback((note: RuntimeNote) => {
        const s = sessionRef.current;
        if (!s || note.state !== 'pending') return;
        note.state = 'missed';
        s.judged++;
        s.miss++;
        s.combo = 0;
        s.streak = 0;
        s.phaseIdx = 0;
        const now = performance.now() / 1000;
        s.fx.missAt = now;
        s.fx.rating = { text: 'MISS', sub: 'missed', color: '#ef4444', at: now };
    }, []);

    const tapLane = useCallback(
        (lane: number) => {
            const s = sessionRef.current;
            if (!s || phaseRef.current !== 'playing') return;
            const now = performance.now() / 1000;
            s.fx.beamAt[lane] = now;
            if (s.watch) return;
            // Short tick on each tap so it never clashes with the song's key.
            const a = audioRef.current;
            if (a.ctx && a.master && a.ctx.state === 'running') {
                try {
                    const ctx = a.ctx;
                    const t = ctx.currentTime;
                    const osc = ctx.createOscillator();
                    osc.type = 'triangle';
                    osc.frequency.value = 760 + lane * 130;
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(0.0001, t);
                    g.gain.linearRampToValueAtTime(0.055, t + 0.004);
                    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
                    osc.connect(g);
                    g.connect(a.master);
                    osc.start(t);
                    osc.stop(t + 0.07);
                } catch {
                    /* tick is optional */
                }
            }
            const t = visualTimeRef.current;
            let best: RuntimeNote | null = null;
            let bestAbs = Infinity;
            for (const n of s.notes) {
                if (n.lane !== lane || n.state !== 'pending') continue;
                const ad = Math.abs(t - n.time);
                if (ad <= WINDOW_GOOD && ad < bestAbs) {
                    best = n;
                    bestAbs = ad;
                }
            }
            if (best) {
                const err = t - best.time;
                const rating = bestAbs <= WINDOW_PERFECT ? 'PERFECT' : bestAbs <= WINDOW_GREAT ? 'GREAT' : 'GOOD';
                judgeNote(best, rating, err);
            } else {
                // Off-beat tap cuts the combo by 25%.
                if (s.combo > 0) s.combo = Math.floor(s.combo * 0.75);
                s.streak = 0;
                if (s.phaseIdx !== 0) s.phaseIdx = 0;
            }
        },
        [judgeNote],
    );

    const finishSet = useCallback(() => {
        const p = phaseRef.current;
        if (p === 'idle' || p === 'results') return;
        pendingStartRef.current = null;
        const s = sessionRef.current;
        const v = videoRef.current;
        if (v) {
            try {
                v.pause();
            } catch {
                /* ignore */
            }
        }
        if (s) {
            for (const src of s.stops) {
                try {
                    src.stop();
                } catch {
                    /* already stopped */
                }
            }
            s.stops = [];
            if (s.songBus) {
                try {
                    s.songBus.disconnect();
                } catch {
                    /* ignore */
                }
                s.songBus = null;
            }
        }
        if (!s) {
            setPhase('idle');
            return;
        }

        const total = s.chart.notes.length;
        const accuracy = total > 0 ? Math.min(1, (s.perfect + s.great * 0.7 + s.good * 0.4) / total) : 0;
        let rank = 'D';
        if (accuracy >= 0.95) rank = 'S';
        else if (accuracy >= 0.88) rank = 'A';
        else if (accuracy >= 0.78) rank = 'B';
        else if (accuracy >= 0.65) rank = 'C';
        const avgErrMs = s.errCount > 0 ? (s.errSum / s.errCount) * 1000 : 0;

        let graduated = false;
        if (!s.watch && accuracy >= 0.85 && s.levelIdx < LEVELS.length - 1 && s.levelIdx >= unlockedRef.current) {
            graduated = true;
            const next = s.levelIdx + 1;
            unlockedRef.current = next;
            setUnlockedIdx(next);
            try {
                localStorage.setItem('ovr_booth_unlocked', String(next));
            } catch {
                /* storage unavailable */
            }
        }

        setErrorApplied(false);
        setResults({
            score: s.score,
            maxCombo: s.maxCombo,
            perfect: s.perfect,
            great: s.great,
            good: s.good,
            miss: s.miss,
            accuracy,
            rank,
            avgErrMs,
            total,
            levelIdx: s.levelIdx,
            watch: s.watch,
            title: s.chart.title,
            bpm: s.chart.bpm,
            graduated,
        });
        setPhase('results');
    }, [setPhase]);

    const startSet = useCallback(() => {
        if (phaseRef.current !== 'idle' && phaseRef.current !== 'results') return;
        const levelIdxNow = levelIdxRef.current;
        const level = LEVELS[levelIdxNow];
        const src = sourceRef.current;
        let chart: Chart;
        if (src === 'mp4') {
            const analysis = analysisRef.current;
            if (!analysis) return;
            chart = buildChartFromAnalysis(analysis, level, mp4NameRef.current || 'Your .mp4');
        } else {
            chart = buildBuiltinChart(level);
        }
        chartRef.current = chart;

        const notes: RuntimeNote[] = chart.notes.map(n => ({ ...n, state: 'pending' }));
        const sx: Session = {
            chart,
            notes,
            phaseIdx: 0,
            combo: 0,
            streak: 0,
            maxCombo: 0,
            score: 0,
            perfect: 0,
            great: 0,
            good: 0,
            miss: 0,
            errSum: 0,
            errCount: 0,
            judged: 0,
            travel: SPEEDS[speedIdRef.current].travel,
            watch: watchRef.current,
            levelIdx: levelIdxNow,
            countinEndsAt: 0,
            audioStartCtx: 0,
            stops: [],
            songBus: null,
            lastTheme: -1,
            fx: createFx(),
        };
        sessionRef.current = sx;
        visualTimeRef.current = 0;
        setResults(null);
        setErrorApplied(false);

        const a = ensureAudio();
        const v = videoRef.current;
        if (v) {
            try {
                v.pause();
                v.currentTime = 0;
            } catch {
                /* ignore */
            }
        }

        sx.countinEndsAt = performance.now() + COUNTIN_MS;
        pendingStartRef.current = () => {
            const ctx = a.ctx;
            if (src === 'mp4') {
                if (!mp4UseVideoAudioRef.current) {
                    // Decoded audio is the master clock; the video plays muted for the screen behind the DJ.
                    if (ctx && a.master && mp4BufferRef.current) {
                        const bus = ctx.createGain();
                        bus.gain.value = 1;
                        bus.connect(a.master);
                        const node = ctx.createBufferSource();
                        node.buffer = mp4BufferRef.current;
                        node.connect(bus);
                        const startT = ctx.currentTime + 0.06;
                        node.start(startT);
                        sx.songBus = bus;
                        sx.stops = [node];
                        sx.audioStartCtx = startT;
                    }
                    if (v) {
                        v.muted = true;
                        try {
                            v.currentTime = 0;
                        } catch {
                            /* ignore */
                        }
                        void v.play().catch(() => {
                            /* video preview may be unavailable; audio still runs */
                        });
                    }
                } else {
                    if (v) {
                        v.muted = false;
                        void v.play().catch(() => {
                            /* ignore */
                        });
                    }
                }
            } else if (ctx && a.master) {
                const bus = ctx.createGain();
                bus.gain.value = 1;
                bus.connect(a.master);
                const startT = ctx.currentTime + 0.06;
                const { sources } = scheduleBuiltinSong(ctx, bus, startT);
                sx.songBus = bus;
                sx.stops = sources;
                sx.audioStartCtx = startT;
            }
            setPhase('playing');
        };
        setPhase('countin');
    }, [ensureAudio, setPhase]);

    const pauseSet = useCallback(() => {
        if (phaseRef.current !== 'playing') return;
        const s = sessionRef.current;
        if (!s) return;
        const src = sourceRef.current;
        const useCtxClock = src === 'builtin' || !mp4UseVideoAudioRef.current;
        if (useCtxClock) {
            const ctx = audioRef.current.ctx;
            if (ctx && ctx.state === 'running') void ctx.suspend();
            const v = videoRef.current;
            if (v) v.pause();
        } else {
            videoRef.current?.pause();
        }
        setPhase('paused');
    }, [setPhase]);

    const resumeSet = useCallback(() => {
        if (phaseRef.current !== 'paused') return;
        const s = sessionRef.current;
        if (!s) return;
        const src = sourceRef.current;
        const useCtxClock = src === 'builtin' || !mp4UseVideoAudioRef.current;
        s.countinEndsAt = performance.now() + COUNTIN_MS;
        pendingStartRef.current = () => {
            if (useCtxClock) {
                const ctx = audioRef.current.ctx;
                if (ctx) void ctx.resume();
                const v = videoRef.current;
                if (src === 'mp4' && v) void v.play().catch(() => {});
            } else {
                void videoRef.current?.play().catch(() => {});
            }
            setPhase('playing');
        };
        setPhase('countin');
    }, [setPhase]);

    const quitSet = useCallback(() => {
        const p = phaseRef.current;
        if (p !== 'paused' && p !== 'playing' && p !== 'countin') return;
        finishSet();
    }, [finishSet]);

    const backToStart = useCallback(() => {
        phaseRef.current = 'idle';
        setUiPhase('idle');
        sessionRef.current = null;
        pendingStartRef.current = null;
        visualTimeRef.current = 0;
        setResults(null);
        setErrorApplied(false);
    }, []);

    // ── MP4 loading & analysis ─────────────────────────────────────────────

    const loadMp4 = useCallback(
        async (file: File) => {
            if (phaseRef.current !== 'idle' && phaseRef.current !== 'results') return;
            const isVideo = file.type.startsWith('video/') || /\.(mp4|m4v|mov)$/i.test(file.name);
            if (!isVideo) {
                setAnalysisUi({ status: 'error', message: 'Pick an .mp4 video file.' });
                return;
            }
            if (file.size > 150 * 1024 * 1024) {
                setAnalysisUi({ status: 'error', message: 'Use an .mp4 under 150 MB.' });
                return;
            }
            if (phaseRef.current === 'results') backToStart();
            const a = ensureAudio();
            if (objectUrlRef.current) {
                try {
                    URL.revokeObjectURL(objectUrlRef.current);
                } catch {
                    /* ignore */
                }
            }
            const url = URL.createObjectURL(file);
            objectUrlRef.current = url;

            sourceRef.current = 'mp4';
            setSourceKind('mp4');
            mp4NameRef.current = file.name;
            setMp4Name(file.name);
            setMp4Meta(null);
            setVideoError(false);
            analysisRef.current = null;
            mp4BufferRef.current = null;
            mp4UseVideoAudioRef.current = false;

            const v = videoRef.current;
            if (v) {
                v.muted = true;
                v.src = url;
                v.load();
            }
            setAnalysisUi({ status: 'analyzing', message: `Reading the beat map of ${file.name}…` });

            try {
                const arrayBuffer = await file.arrayBuffer();
                if (!a.ctx) throw new Error('Audio is unavailable in this browser.');
                const decoded = await a.ctx.decodeAudioData(arrayBuffer);
                const analysis = await analyzeAudioBuffer(decoded);
                mp4BufferRef.current = decoded;
                analysisRef.current = analysis;
                mp4UseVideoAudioRef.current = false;
                setMp4Meta({
                    bpm: Math.round(analysis.bpm),
                    duration: analysis.duration,
                    sections: analysis.sections.length,
                    fallback: false,
                });
                setAnalysisUi({ status: 'ready' });
            } catch (err) {
                // Fallback: use the video element for sound and a 120 BPM grid for the notes.
                console.warn('Beat map analysis failed, using fallback:', err);
                mp4UseVideoAudioRef.current = true;
                if (a.ctx && a.master && v && !a.videoSource) {
                    try {
                        const node = a.ctx.createMediaElementSource(v);
                        node.connect(a.master);
                        a.videoSource = node;
                    } catch {
                        /* keep native video audio */
                    }
                }
                const duration = await new Promise<number>(resolve => {
                    if (!v) {
                        resolve(120);
                        return;
                    }
                    if (v.readyState >= 1 && isFinite(v.duration) && v.duration > 1) {
                        resolve(v.duration);
                        return;
                    }
                    let done = false;
                    const finish = () => {
                        if (done) return;
                        done = true;
                        resolve(isFinite(v.duration) && v.duration > 1 ? v.duration : 120);
                    };
                    v.addEventListener('loadedmetadata', finish, { once: true });
                    v.addEventListener('error', finish, { once: true });
                    window.setTimeout(finish, 3500);
                });
                const fallback: AudioAnalysis = {
                    duration,
                    bpm: 120,
                    beatPeriod: 0.5,
                    beatOffset: 0,
                    onsets: [],
                    sections: [],
                };
                analysisRef.current = fallback;
                mp4BufferRef.current = null;
                setMp4Meta({ bpm: 120, duration, sections: 1, fallback: true });
                setAnalysisUi({
                    status: 'ready',
                    message: 'Beat map unavailable. Using a 120 BPM grid; the video still plays.',
                });
            }
        },
        [backToStart, ensureAudio],
    );

    const pickFile = useCallback(() => {
        if (phaseRef.current !== 'idle') return;
        ensureAudio();
        fileInputRef.current?.click();
    }, [ensureAudio]);

    const useBuiltin = useCallback(() => {
        if (phaseRef.current !== 'idle') return;
        sourceRef.current = 'builtin';
        setSourceKind('builtin');
        setAnalysisUi({ status: 'idle' });
        const v = videoRef.current;
        if (v) {
            try {
                v.pause();
            } catch {
                /* ignore */
            }
        }
    }, []);

    // ── Calibration ────────────────────────────────────────────────────────

    const closeCalibration = useCallback(() => {
        calibratingRef.current = false;
        for (const timer of calibTimersRef.current) window.clearTimeout(timer);
        calibTimersRef.current = [];
        for (const node of calibNodesRef.current) {
            try {
                node.stop();
            } catch {
                /* already stopped */
            }
        }
        calibNodesRef.current = [];
        setCalibrating(false);
    }, []);

    const startCalibration = useCallback(() => {
        const a = ensureAudio();
        if (!a.ctx || !a.master) return;
        closeCalibration();
        const ctx = a.ctx;
        calibratingRef.current = true;
        setCalibrating(true);
        const first = ctx.currentTime + 0.9;
        const gap = 0.62;
        const clicks: number[] = [];
        const nodes: AudioScheduledSourceNode[] = [];
        const timers: number[] = [];
        for (let i = 0; i < CALIB_CLICKS; i++) {
            const t = first + i * gap;
            clicks.push(t);
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = 1000;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.3, t + 0.005);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
            osc.connect(g);
            g.connect(a.master);
            osc.start(t);
            osc.stop(t + 0.1);
            nodes.push(osc);
            timers.push(
                window.setTimeout(() => {
                    setCalib(prev => (prev.done ? prev : { ...prev, clicks: Math.max(prev.clicks, i + 1) }));
                }, Math.max(0, (t - ctx.currentTime) * 1000)),
            );
        }
        calibNodesRef.current = nodes;
        calibTimersRef.current = timers;
        calibCtxRef.current = ctx;
        calibDataRef.current = { clicks, taps: new Array<number | undefined>(CALIB_CLICKS).fill(undefined), done: false };
        setCalib({ clicks: 0, need: CALIB_CLICKS, taps: 0, done: false });
    }, [closeCalibration, ensureAudio]);

    const calibrationTap = useCallback(() => {
        if (!calibratingRef.current) return;
        const ctx = calibCtxRef.current ?? audioRef.current.ctx;
        if (!ctx) return;
        const data = calibDataRef.current;
        if (data.done) return;
        const t = ctx.currentTime;
        let bestIdx = -1;
        let bestDiff = Infinity;
        for (let i = 0; i < data.clicks.length; i++) {
            if (data.taps[i] !== undefined) continue;
            const diff = t - data.clicks[i];
            if (diff >= -0.15 && diff <= 0.5 && Math.abs(diff) < Math.abs(bestDiff)) {
                bestDiff = diff;
                bestIdx = i;
            }
        }
        if (bestIdx === -1) return;
        data.taps[bestIdx] = bestDiff;
        const count = data.taps.filter((v): v is number => v !== undefined).length;
        setCalib({ clicks: data.clicks.filter(c => c <= t).length, need: CALIB_CLICKS, taps: count, done: false });
        if (count >= CALIB_CLICKS) {
            data.done = true;
            const all = data.taps.filter((v): v is number => v !== undefined);
            const avg = all.reduce((sum, v) => sum + v, 0) / all.length;
            const ms = Math.max(-300, Math.min(300, Math.round(avg * 1000)));
            setCalib({ clicks: CALIB_CLICKS, need: CALIB_CLICKS, taps: CALIB_CLICKS, done: true, measured: ms });
            setOffsetValue(ms);
        }
    }, [setOffsetValue]);

    // ── Input: keyboard + visibility ───────────────────────────────────────

    useEffect(() => {
        const down = new Set<string>();
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                if (phaseRef.current === 'playing') {
                    e.preventDefault();
                    pauseSet();
                } else if (phaseRef.current === 'paused') {
                    e.preventDefault();
                    resumeSet();
                }
                return;
            }
            if (e.key === '[' || e.key === ']') {
                if (phaseRef.current === 'idle' && !calibratingRef.current) {
                    e.preventDefault();
                    adjustOffset(e.key === '[' ? -5 : 5);
                }
                return;
            }
            const upper = e.key.toUpperCase();
            const idx = KEYS.indexOf(upper);
            if (idx !== -1) {
                if (e.repeat || down.has(upper)) return;
                down.add(upper);
                setLaneActive(idx, true);
                tapLane(idx);
                e.preventDefault();
            }
        };
        const onKeyUp = (e: KeyboardEvent) => {
            const upper = e.key.toUpperCase();
            const idx = KEYS.indexOf(upper);
            if (idx !== -1) {
                down.delete(upper);
                setLaneActive(idx, false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [adjustOffset, pauseSet, resumeSet, setLaneActive, tapLane]);

    useEffect(() => {
        const onVisibility = () => {
            if (document.hidden && phaseRef.current === 'playing') pauseSet();
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [pauseSet]);

    // ── Main animation loop ────────────────────────────────────────────────

    useEffect(() => {
        let raf = 0;
        let lastTs = 0;
        const freqData = new Uint8Array(256);

        const resizeCanvas = (canvas: HTMLCanvasElement | null, wrap: HTMLDivElement | null) => {
            if (!canvas || !wrap) return null;
            const rect = wrap.getBoundingClientRect();
            const w = Math.max(1, Math.floor(rect.width));
            const h = Math.max(1, Math.floor(rect.height));
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const pw = Math.round(w * dpr);
            const ph = Math.round(h * dpr);
            if (canvas.width !== pw || canvas.height !== ph) {
                canvas.width = pw;
                canvas.height = ph;
            }
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return { ctx, w, h };
        };

        const tick = (ts: number) => {
            raf = requestAnimationFrame(tick);
            const now = ts / 1000;
            const dt = lastTs > 0 ? Math.min(0.05, now - lastTs) : 0.016;
            lastTs = now;

            if (!demoChartRef.current) {
                const dc = buildBuiltinChart(LEVELS[2]);
                demoChartRef.current = dc;
                demoNotesRef.current = dc.notes.map(n => ({ ...n, state: 'ghost' as const }));
            }
            const phase = phaseRef.current;
            const s = sessionRef.current;
            const src = sourceRef.current;
            const a = audioRef.current;
            const confTravel: number = SPEEDS[speedIdRef.current].travel;

            let chart: Chart;
            let notes: RuntimeNote[];
            let fx: JourneyFx;
            let visualTime = 0;
            let demo = false;
            let phaseIdx = 0;
            let combo = 0;
            let score = 0;
            let accuracy = 0;
            let travel: number = confTravel;
            let watch = watchRef.current;
            let countin: number | null = null;

            if (phase === 'idle' || !s) {
                chart = demoChartRef.current!;
                notes = demoNotesRef.current;
                fx = demoFxRef.current;
                demo = true;
                watch = false;
                visualTime = now % chart.duration;
                phaseIdx = Math.floor(now / 2.5) % 4;
                travel = 0.9;
            } else {
                chart = s.chart;
                notes = s.notes;
                fx = s.fx;
                travel = s.travel;
                watch = s.watch;
                if (phase === 'countin') {
                    const remaining = s.countinEndsAt - performance.now();
                    countin = Math.max(1, Math.min(3, Math.ceil(remaining / (COUNTIN_MS / 3))));
                    if (pendingStartRef.current && remaining <= 0) {
                        const fn = pendingStartRef.current;
                        pendingStartRef.current = null;
                        fn();
                    }
                    visualTime = visualTimeRef.current;
                } else if (phase === 'playing') {
                    const useCtxClock = src === 'builtin' || !mp4UseVideoAudioRef.current;
                    let audioTime: number;
                    if (useCtxClock) {
                        audioTime = a.ctx ? Math.max(0, a.ctx.currentTime - s.audioStartCtx) : 0;
                    } else {
                        audioTime = videoRef.current?.currentTime ?? 0;
                    }
                    visualTime = audioTime - offsetRef.current / 1000;
                    visualTimeRef.current = visualTime;

                    if (s.watch) {
                        for (const n of s.notes) {
                            if (n.state === 'pending' && visualTime >= n.time) {
                                judgeNote(n, 'PERFECT', 0);
                            }
                        }
                    } else {
                        for (const n of s.notes) {
                            if (n.state === 'pending' && visualTime > n.time + WINDOW_GOOD) {
                                judgeMiss(n);
                            }
                        }
                    }

                    // Theme change (section boundary) banner + shockwave.
                    const th = themeAt(chart, visualTime);
                    if (s.lastTheme === -1) {
                        s.lastTheme = th;
                    } else if (th !== s.lastTheme) {
                        s.lastTheme = th;
                        const themeNow = now;
                        s.fx.themeBanner = { theme: th, at: themeNow };
                        s.fx.themeChangeAt = themeNow;
                        s.fx.mediaFlashAt = themeNow;
                        s.fx.shockwaves.push({
                            at: themeNow,
                            sides: 3 + s.phaseIdx,
                            color: THEME_COLORS[th] ?? '#C9A84C',
                        });
                    }

                    const ended = useCtxClock
                        ? audioTime >= chart.duration - 0.02
                        : Boolean(videoRef.current?.ended);
                    if (ended && phaseRef.current === 'playing') {
                        finishSet();
                    }
                } else {
                    // paused or results: keep the last frame time frozen
                    visualTime = visualTimeRef.current;
                }
                phaseIdx = s.phaseIdx;
                combo = s.combo;
                score = s.score;
                const total = chart.notes.length;
                accuracy = total > 0 ? Math.min(1, (s.perfect + s.great * 0.7 + s.good * 0.4) / total) : 0;

                // Advance particles.
                if (s.fx.particles.length > 0) {
                    for (const p of s.fx.particles) {
                        p.age += dt;
                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                        p.vx *= 1 - 1.8 * dt;
                        p.vy = p.vy * (1 - 1.8 * dt) + 105 * dt;
                    }
                    s.fx.particles = s.fx.particles.filter(p => p.age < p.life);
                }
                // Drop old shockwaves.
                if (s.fx.shockwaves.length > 0) {
                    s.fx.shockwaves = s.fx.shockwaves.filter(sw => now - sw.at < 1.0);
                }
            }

            // Beat grid info.
            const beatIdx = beatIndexAt(chart, visualTime);
            const beatPhase = beatPhaseAt(chart, visualTime);
            const themeIdx = themeAt(chart, visualTime);

            // Audio energy for the booth.
            let bass = 0;
            let spectrum: Uint8Array | null = null;
            if (a.analyser && phase === 'playing' && !demo) {
                a.analyser.getByteFrequencyData(freqData);
                spectrum = freqData;
                let sum = 0;
                for (let i = 1; i <= 8; i++) sum += freqData[i] ?? 0;
                bass = Math.min(1, (sum / 8 / 255) * 1.25);
            } else if (demo) {
                bass = Math.pow(1 - beatPhase, 3) * 0.65;
            } else if (phase === 'countin') {
                bass = 0.12;
            }

            const video = videoRef.current;
            const videoReady = Boolean(video && !videoErrorRef.current && video.readyState >= 2 && video.videoWidth > 0);

            const booth = resizeCanvas(boothCanvasRef.current, boothWrapRef.current);
            if (booth) {
                const bstate: BoothState = {
                    now,
                    beatPhase,
                    phaseIdx,
                    themeIdx,
                    combo,
                    bass,
                    spectrum,
                    video,
                    videoReady,
                    playing: phase === 'playing' && !demo,
                    idle: phase === 'idle',
                    hitAt: fx.hitAt,
                    missAt: fx.missAt,
                    mediaFlashAt: fx.mediaFlashAt,
                    phaseUpAt: fx.phaseUpAt,
                };
                drawBooth(booth.ctx, booth.w, booth.h, bstate);
            }

            const jr = resizeCanvas(journeyCanvasRef.current, journeyWrapRef.current);
            if (jr) {
                const geo = computeJourneyGeometry(jr.w, jr.h);
                geometryRef.current = geo;
                const jstate: JourneyState = {
                    chart,
                    notes,
                    visualTime,
                    travel,
                    phaseIdx,
                    combo,
                    score,
                    accuracy,
                    themeIdx,
                    beatPhase,
                    beatIndex: beatIdx,
                    bass,
                    demo,
                    watch,
                    countin,
                    fx,
                    now,
                    activeLanes: activeLanesRef.current,
                };
                drawJourney(jr.ctx, geo, jstate);
            }
        };

        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [finishSet, judgeMiss, judgeNote]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                try {
                    URL.revokeObjectURL(objectUrlRef.current);
                } catch {
                    /* ignore */
                }
            }
            for (const timer of calibTimersRef.current) window.clearTimeout(timer);
        };
    }, []);

    // ── UI helpers ─────────────────────────────────────────────────────────

    const level = LEVELS[levelIdx];
    const isAnalyzing = analysisUi.status === 'analyzing';
    const canStart =
        sourceKind === 'builtin' || analysisUi.status === 'ready';
    const startDisabled = !canStart || isAnalyzing;
    const nextLevelIdx = results ? results.levelIdx + 1 : -1;
    const canGoNext = Boolean(
        results && nextLevelIdx < LEVELS.length && (results.graduated || nextLevelIdx <= unlockedIdx),
    );

    const onPadDown = (lane: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            /* ignore */
        }
        setLaneActive(lane, true);
        tapLane(lane);
    };
    const onPadUp = (lane: number) => () => {
        setLaneActive(lane, false);
    };

    return (
        <div className="relative w-full h-full flex flex-col lg:flex-row overflow-hidden bg-black select-none">
            {/* Left: DJ booth + media screen */}
            <div
                ref={boothWrapRef}
                className="relative w-full lg:w-[46%] h-[32%] min-h-[150px] lg:h-full shrink-0 border-b lg:border-b-0 lg:border-r"
                style={{ borderColor: '#3D2F10' }}
            >
                <canvas
                    ref={boothCanvasRef}
                    className="absolute inset-0 w-full h-full block"
                    role="img"
                    aria-label="DJ booth with a media screen behind the DJ and speaker stacks"
                />
            </div>

            {/* Right: geometric rhythm journey */}
            <div ref={journeyWrapRef} className="relative flex-1 min-h-0 min-w-0">
                <canvas
                    ref={journeyCanvasRef}
                    className="absolute inset-0 w-full h-full block"
                    role="img"
                    aria-label="Geometric rhythm tunnel journey with five hit lanes"
                />

                {/* Pause button */}
                {uiPhase === 'playing' && (
                    <button
                        type="button"
                        onClick={pauseSet}
                        aria-label="Pause the set"
                        className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95"
                        style={{
                            background: 'rgba(4,4,10,0.82)',
                            border: '1px solid rgba(201,168,76,0.55)',
                            color: '#FFD275',
                        }}
                    >
                        <Pause size={13} fill="currentColor" />
                    </button>
                )}

                {/* Touch pads */}
                <div
                    className="absolute inset-x-0 bottom-0 z-20 flex gap-1.5 px-3 pb-3"
                    style={{ touchAction: 'none' }}
                >
                    {KEYS.map((key, lane) => {
                        const active = activeLanes[lane];
                        const color = LANE_COLORS[lane];
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-label={`Lane ${lane + 1} (${key})`}
                                onPointerDown={onPadDown(lane)}
                                onPointerUp={onPadUp(lane)}
                                onPointerCancel={onPadUp(lane)}
                                onLostPointerCapture={onPadUp(lane)}
                                onContextMenu={e => e.preventDefault()}
                                className="flex-1 h-11 sm:h-12 rounded-sm font-bold transition-all active:scale-[0.97]"
                                style={{
                                    fontFamily: 'var(--font-geist-mono, ui-monospace, monospace)',
                                    fontSize: '12px',
                                    letterSpacing: '0.2em',
                                    touchAction: 'none',
                                    background: active
                                        ? color
                                        : 'linear-gradient(180deg, rgba(10,8,16,0.78), rgba(3,3,7,0.9))',
                                    color: active ? '#05050a' : color,
                                    border: `1px solid ${active ? color : 'rgba(255,255,255,0.1)'}`,
                                    boxShadow: active ? `0 0 18px ${color}` : 'inset 0 1px 0 rgba(255,255,255,0.05)',
                                    userSelect: 'none',
                                }}
                            >
                                {key}
                            </button>
                        );
                    })}
                </div>

                {/* Start card */}
                {uiPhase === 'idle' && (
                    <div
                        className="absolute inset-0 z-30 flex items-start sm:items-center justify-center overflow-y-auto p-2.5 sm:p-4"
                        style={{ background: 'rgba(2,2,6,0.5)', backdropFilter: 'blur(3px)' }}
                    >
                        <div
                            className="w-full max-w-[430px] my-auto p-4 sm:p-5"
                            style={{
                                background: 'linear-gradient(165deg, rgba(10,8,18,0.96), rgba(4,3,8,0.97))',
                                border: '1px solid #3D2F10',
                                boxShadow: '0 20px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(201,168,76,0.12)',
                            }}
                        >
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[#C9A84C] text-[10px]">⬡</span>
                                        <span style={{ ...monoStyle(8), color: '#7A6230' }}>
                                            One Vizion Records · A/V Set
                                        </span>
                                    </div>
                                    <h2
                                        className="text-2xl sm:text-3xl leading-none text-gold"
                                        style={{
                                            fontFamily: 'var(--font-cormorant, Georgia, serif)',
                                            fontWeight: 700,
                                            fontStyle: 'italic',
                                        }}
                                    >
                                        Rhythm Booth
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => toggleWatch(!watchMode)}
                                    aria-pressed={watchMode}
                                    className="flex items-center gap-1.5 px-2.5 py-1.5 shrink-0 transition-all"
                                    style={{
                                        ...monoStyle(7.5),
                                        border: `1px solid ${watchMode ? '#FFD275' : '#3D2F10'}`,
                                        background: watchMode ? 'rgba(201,168,76,0.14)' : 'transparent',
                                        color: watchMode ? '#FFD275' : '#7A6230',
                                    }}
                                    title="Watch mode: the system plays every note for you"
                                >
                                    <Eye size={10} />
                                    Watch {watchMode ? 'On' : 'Off'}
                                </button>
                            </div>

                            {/* Source */}
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <button
                                    type="button"
                                    onClick={useBuiltin}
                                    className="py-2 flex items-center justify-center gap-2 transition-all"
                                    style={{
                                        ...monoStyle(8),
                                        border: `1px solid ${sourceKind === 'builtin' ? '#C9A84C' : '#3D2F10'}`,
                                        background: sourceKind === 'builtin' ? 'rgba(201,168,76,0.12)' : 'transparent',
                                        color: sourceKind === 'builtin' ? '#FFD275' : '#7A6230',
                                    }}
                                >
                                    <Play size={10} /> Built-in set
                                </button>
                                <button
                                    type="button"
                                    onClick={pickFile}
                                    className="py-2 flex items-center justify-center gap-2 transition-all"
                                    style={{
                                        ...monoStyle(8),
                                        border: `1px solid ${sourceKind === 'mp4' ? '#C9A84C' : '#3D2F10'}`,
                                        background: sourceKind === 'mp4' ? 'rgba(201,168,76,0.12)' : 'transparent',
                                        color: sourceKind === 'mp4' ? '#FFD275' : '#7A6230',
                                    }}
                                >
                                    <Upload size={10} /> {sourceKind === 'mp4' ? 'Replace .mp4' : 'Load .mp4'}
                                </button>
                            </div>

                            {sourceKind === 'mp4' && (
                                <div
                                    className="mb-3 px-3 py-2"
                                    style={{ border: '1px solid #1a1208', background: 'rgba(0,0,0,0.45)' }}
                                >
                                    <p className="truncate" style={{ ...monoStyle(8), color: '#F5F0E8' }}>
                                        {mp4Name || 'No file yet'}
                                    </p>
                                    {isAnalyzing && (
                                        <p className="mt-1" style={{ ...monoStyle(7.5), color: '#C9A84C' }}>
                                            {analysisUi.message || 'Reading the beat map…'}
                                        </p>
                                    )}
                                    {analysisUi.status === 'error' && (
                                        <p className="mt-1" style={{ ...monoStyle(7.5), color: '#ff6b6b' }}>
                                            {analysisUi.message}
                                        </p>
                                    )}
                                    {analysisUi.status === 'ready' && mp4Meta && (
                                        <p className="mt-1" style={{ ...monoStyle(7.5), color: '#7A6230' }}>
                                            {mp4Meta.bpm} BPM · {Math.floor(mp4Meta.duration / 60)}:
                                            {String(Math.round(mp4Meta.duration % 60)).padStart(2, '0')} ·{' '}
                                            {mp4Meta.sections} section{mp4Meta.sections === 1 ? '' : 's'}
                                        </p>
                                    )}
                                    {analysisUi.status === 'ready' && analysisUi.message && (
                                        <p className="mt-1" style={{ ...monoStyle(7), color: '#C9A84C' }}>
                                            {analysisUi.message}
                                        </p>
                                    )}
                                    {videoError && (
                                        <p className="mt-1" style={{ ...monoStyle(7), color: '#C9A84C' }}>
                                            Video preview unavailable here. The beat map still works.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Level ladder */}
                            <div className="mb-3">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span style={{ ...monoStyle(7.5), color: '#7A6230' }}>
                                        Level · graduate to unlock the next
                                    </span>
                                    <span style={{ ...monoStyle(7.5), color: '#C9A84C' }}>
                                        {level.name}
                                    </span>
                                </div>
                                <div className="grid grid-cols-5 gap-1">
                                    {LEVELS.map((lv, idx) => {
                                        const locked = idx > unlockedIdx && !watchMode;
                                        const selected = idx === levelIdx;
                                        return (
                                            <button
                                                key={lv.id}
                                                type="button"
                                                disabled={locked}
                                                onClick={() => selectLevel(idx)}
                                                title={locked ? 'Graduate from the previous level to unlock' : lv.blurb}
                                                className="py-1.5 flex items-center justify-center gap-1 transition-all disabled:opacity-35"
                                                style={{
                                                    ...monoStyle(7),
                                                    border: `1px solid ${selected ? '#C9A84C' : '#1a1208'}`,
                                                    background: selected ? 'rgba(201,168,76,0.14)' : 'transparent',
                                                    color: selected ? '#FFD275' : '#7A6230',
                                                }}
                                            >
                                                {locked && <Lock size={8} />}
                                                {lv.name}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="mt-1.5" style={{ ...monoStyle(7), color: '#5c4a24', lineHeight: 1.6 }}>
                                    {level.blurb} {watchMode ? 'Watch mode plays the level for you.' : ''}
                                </p>
                            </div>

                            {/* Speed */}
                            <div className="flex items-center gap-2 mb-3">
                                <span style={{ ...monoStyle(7.5), color: '#7A6230' }}>Speed</span>
                                <div className="flex gap-1 ml-auto">
                                    {(Object.keys(SPEEDS) as SpeedId[]).map(id => {
                                        const selected = id === speedId;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                onClick={() => selectSpeed(id)}
                                                className="px-2.5 py-1 transition-all"
                                                style={{
                                                    ...monoStyle(7),
                                                    border: `1px solid ${selected ? '#C9A84C' : '#1a1208'}`,
                                                    background: selected ? 'rgba(201,168,76,0.14)' : 'transparent',
                                                    color: selected ? '#FFD275' : '#7A6230',
                                                }}
                                            >
                                                {SPEEDS[id].name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Timing offset */}
                            <div className="mb-3">
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center gap-1.5" style={{ ...monoStyle(7.5), color: '#7A6230' }}>
                                        <Timer size={10} /> Timing offset
                                    </span>
                                    <div className="flex items-center gap-1 ml-auto">
                                        <button
                                            type="button"
                                            onClick={() => adjustOffset(-5)}
                                            aria-label="Decrease timing offset by 5 milliseconds"
                                            className="w-7 h-7 flex items-center justify-center"
                                            style={{ border: '1px solid #3D2F10', color: '#C9A84C', ...monoStyle(12) }}
                                        >
                                            −
                                        </button>
                                        <span
                                            className="w-16 text-center tabular-nums"
                                            style={{ ...monoStyle(9), color: '#F5F0E8', letterSpacing: '0.05em' }}
                                        >
                                            {offsetMs > 0 ? '+' : ''}
                                            {offsetMs} ms
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => adjustOffset(5)}
                                            aria-label="Increase timing offset by 5 milliseconds"
                                            className="w-7 h-7 flex items-center justify-center"
                                            style={{ border: '1px solid #3D2F10', color: '#C9A84C', ...monoStyle(12) }}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mt-1.5 gap-2">
                                    <span style={{ ...monoStyle(7), color: '#5c4a24' }}>
                                        [ and ] keys adjust by 5 ms
                                    </span>
                                    <button
                                        type="button"
                                        onClick={startCalibration}
                                        className="px-2 py-1"
                                        style={{
                                            ...monoStyle(7),
                                            border: '1px solid #1a1208',
                                            color: '#C9A84C',
                                            background: 'transparent',
                                        }}
                                    >
                                        Calibrate by tapping
                                    </button>
                                </div>
                            </div>

                            {/* Start */}
                            <button
                                type="button"
                                disabled={startDisabled}
                                onClick={startSet}
                                className="w-full py-3.5 flex items-center justify-center gap-2 transition-all enabled:hover:brightness-110 enabled:active:scale-[0.99] disabled:opacity-40"
                                style={{
                                    ...monoStyle(10),
                                    background: watchMode
                                        ? 'linear-gradient(135deg, #C9A84C, #FFD275)'
                                        : 'linear-gradient(135deg, #C9A84C, #8a6c26)',
                                    color: '#05050a',
                                    fontWeight: 700,
                                    border: '1px solid #FFD275',
                                }}
                            >
                                {isAnalyzing ? (
                                    'Reading the beat map…'
                                ) : watchMode ? (
                                    <>
                                        <Eye size={12} /> Watch the system play
                                    </>
                                ) : (
                                    <>
                                        <Play size={12} fill="currentColor" /> Drop the needle
                                    </>
                                )}
                            </button>
                            <p className="mt-2 text-center" style={{ ...monoStyle(7), color: '#5c4a24', lineHeight: 1.6 }}>
                                Hit A S D F J · or tap the pads on a phone · Esc / P pauses
                            </p>
                        </div>
                    </div>
                )}

                {/* Paused overlay */}
                {uiPhase === 'paused' && (
                    <div
                        className="absolute inset-0 z-30 flex items-center justify-center p-4"
                        style={{ background: 'rgba(2,2,6,0.66)', backdropFilter: 'blur(2px)' }}
                    >
                        <div
                            className="w-full max-w-[280px] p-5 text-center"
                            style={{ background: 'rgba(6,5,12,0.96)', border: '1px solid #3D2F10' }}
                        >
                            <p style={{ ...monoStyle(8), color: '#7A6230' }}>Set paused</p>
                            <h3
                                className="text-3xl mt-1 mb-4 text-gold"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 700, fontStyle: 'italic' }}
                            >
                                Paused
                            </h3>
                            <button
                                type="button"
                                onClick={resumeSet}
                                className="w-full py-2.5 mb-2 flex items-center justify-center gap-2"
                                style={{ ...monoStyle(9), background: '#C9A84C', color: '#05050a', fontWeight: 700 }}
                            >
                                <Play size={11} fill="currentColor" /> Resume (3-2-1)
                            </button>
                            <button
                                type="button"
                                onClick={quitSet}
                                className="w-full py-2.5"
                                style={{ ...monoStyle(8), border: '1px solid #3D2F10', color: '#C9A84C' }}
                            >
                                Quit set
                            </button>
                        </div>
                    </div>
                )}

                {/* Results overlay */}
                {uiPhase === 'results' && results && (
                    <div
                        className="absolute inset-0 z-30 flex items-start sm:items-center justify-center overflow-y-auto p-2.5 sm:p-4"
                        style={{ background: 'rgba(2,2,6,0.58)', backdropFilter: 'blur(3px)' }}
                    >
                        <div
                            className="w-full max-w-[400px] my-auto p-4 sm:p-5"
                            style={{
                                background: 'linear-gradient(165deg, rgba(10,8,18,0.97), rgba(4,3,8,0.97))',
                                border: '1px solid #3D2F10',
                                boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
                            }}
                        >
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div>
                                    <p style={{ ...monoStyle(8), color: '#7A6230' }}>
                                        Set complete · {LEVELS[results.levelIdx].name}
                                        {results.watch ? ' · Watch' : ''}
                                    </p>
                                    <h3
                                        className="text-2xl sm:text-3xl leading-tight text-gold"
                                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 700, fontStyle: 'italic' }}
                                    >
                                        {results.watch ? 'Watch complete' : 'Set complete'}
                                    </h3>
                                    <p className="truncate mt-1" style={{ ...monoStyle(7.5), color: '#7A6230' }}>
                                        {results.title} · {results.bpm} BPM
                                    </p>
                                </div>
                                <div className="text-center shrink-0">
                                    <div
                                        className="text-5xl leading-none"
                                        style={{
                                            fontFamily: 'var(--font-cormorant, Georgia, serif)',
                                            fontWeight: 700,
                                            color: results.rank === 'S' ? '#FFD275' : '#C9A84C',
                                            textShadow: '0 0 24px rgba(201,168,76,0.45)',
                                        }}
                                    >
                                        {results.rank}
                                    </div>
                                    <p style={{ ...monoStyle(7), color: '#7A6230' }}>Rank</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <div className="p-2.5" style={{ border: '1px solid #1a1208', background: 'rgba(0,0,0,0.4)' }}>
                                    <p style={{ ...monoStyle(7), color: '#7A6230' }}>Score</p>
                                    <p style={{ ...monoStyle(16), color: '#F5F0E8', letterSpacing: '0.04em', fontWeight: 700 }}>
                                        {results.score.toLocaleString()}
                                    </p>
                                </div>
                                <div className="p-2.5" style={{ border: '1px solid #1a1208', background: 'rgba(0,0,0,0.4)' }}>
                                    <p style={{ ...monoStyle(7), color: '#7A6230' }}>Max combo</p>
                                    <p style={{ ...monoStyle(16), color: '#F5F0E8', letterSpacing: '0.04em', fontWeight: 700 }}>
                                        {results.maxCombo}×
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-between mb-3 px-1" style={{ ...monoStyle(7.5) }}>
                                <span style={{ color: '#38bdf8' }}>Perfect {results.perfect}</span>
                                <span style={{ color: '#d946ef' }}>Great {results.great}</span>
                                <span style={{ color: '#eab308' }}>Good {results.good}</span>
                                <span style={{ color: '#ef4444' }}>Miss {results.miss}</span>
                            </div>

                            <div className="flex items-center justify-between mb-3">
                                <span style={{ ...monoStyle(8), color: '#7A6230' }}>
                                    Accuracy {Math.round(results.accuracy * 100)}%
                                </span>
                                {!results.watch && (
                                    <span style={{ ...monoStyle(8), color: '#C9A84C' }}>
                                        {results.perfect + results.great + results.good === 0
                                            ? 'No notes hit'
                                            : Math.abs(results.avgErrMs) < 1
                                              ? 'On time'
                                              : `Average ${Math.abs(Math.round(results.avgErrMs))} ms ${results.avgErrMs > 0 ? 'late' : 'early'}`}
                                    </span>
                                )}
                            </div>

                            {!results.watch && Math.abs(results.avgErrMs) >= 1 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setOffsetValue(offsetRef.current + results.avgErrMs);
                                        setErrorApplied(true);
                                    }}
                                    disabled={errorApplied}
                                    className="w-full py-2 mb-3 flex items-center justify-center gap-2 disabled:opacity-50"
                                    style={{
                                        ...monoStyle(8),
                                        border: '1px solid #3D2F10',
                                        color: '#FFD275',
                                        background: errorApplied ? 'rgba(201,168,76,0.1)' : 'transparent',
                                    }}
                                >
                                    <RotateCcw size={10} />
                                    {errorApplied
                                        ? `Applied · offset now ${offsetMs > 0 ? '+' : ''}${offsetMs} ms`
                                        : `Apply ${Math.round(results.avgErrMs) > 0 ? '+' : ''}${Math.round(results.avgErrMs)} ms to timing offset`}
                                </button>
                            )}

                            {results.graduated && (
                                <div
                                    className="mb-3 px-3 py-2 text-center"
                                    style={{ border: '1px solid #C9A84C', background: 'rgba(201,168,76,0.1)' }}
                                >
                                    <p style={{ ...monoStyle(8), color: '#FFD275' }}>
                                        Graduated · {LEVELS[Math.min(LEVELS.length - 1, results.levelIdx + 1)].name} unlocked
                                    </p>
                                </div>
                            )}
                            {!results.watch && !results.graduated && results.levelIdx < LEVELS.length - 1 && (
                                <p className="mb-3 text-center" style={{ ...monoStyle(7), color: '#5c4a24' }}>
                                    Reach 85% accuracy to graduate to {LEVELS[results.levelIdx + 1].name}.
                                </p>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={startSet}
                                    className="py-2.5 flex items-center justify-center gap-2"
                                    style={{ ...monoStyle(8), background: '#C9A84C', color: '#05050a', fontWeight: 700 }}
                                >
                                    <Play size={10} fill="currentColor" /> Run it back
                                </button>
                                {canGoNext ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            selectLevel(nextLevelIdx);
                                            backToStart();
                                        }}
                                        className="py-2.5"
                                        style={{ ...monoStyle(8), border: '1px solid #C9A84C', color: '#FFD275' }}
                                    >
                                        Next level · {LEVELS[nextLevelIdx].name}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={backToStart}
                                        className="py-2.5"
                                        style={{ ...monoStyle(8), border: '1px solid #3D2F10', color: '#C9A84C' }}
                                    >
                                        Change level
                                    </button>
                                )}
                            </div>
                            {canGoNext && (
                                <button
                                    type="button"
                                    onClick={backToStart}
                                    className="w-full mt-2 py-2"
                                    style={{ ...monoStyle(7.5), color: '#7A6230' }}
                                >
                                    Change level
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Calibration overlay */}
                {calibrating && (
                    <div
                        className="absolute inset-0 z-40 flex items-center justify-center p-4"
                        style={{ background: 'rgba(2,2,6,0.93)' }}
                    >
                        <div
                            className="w-full max-w-[320px] p-5 text-center"
                            style={{ background: 'rgba(6,5,12,0.98)', border: '1px solid #3D2F10' }}
                        >
                            <p style={{ ...monoStyle(8), color: '#7A6230' }}>Calibrate by tapping</p>
                            <h3
                                className="text-2xl mt-1"
                                style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 700, fontStyle: 'italic' }}
                            >
                                {calib.done ? 'Calibrated' : 'Tap on each click'}
                            </h3>
                            {calib.done ? (
                                <>
                                    <p
                                        className="mt-3 mb-1 tabular-nums"
                                        style={{ ...monoStyle(22), color: '#FFD275', fontWeight: 700 }}
                                    >
                                        {typeof calib.measured === 'number' && calib.measured > 0 ? '+' : ''}
                                        {calib.measured ?? 0} ms
                                    </p>
                                    <p className="mb-4" style={{ ...monoStyle(7.5), color: '#7A6230', lineHeight: 1.7 }}>
                                        Offset set. Use the same headphones or speaker when you play.
                                    </p>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={startCalibration}
                                            className="py-2.5"
                                            style={{ ...monoStyle(8), border: '1px solid #3D2F10', color: '#C9A84C' }}
                                        >
                                            Try again
                                        </button>
                                        <button
                                            type="button"
                                            onClick={closeCalibration}
                                            className="py-2.5"
                                            style={{ ...monoStyle(8), background: '#C9A84C', color: '#05050a', fontWeight: 700 }}
                                        >
                                            Done
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p className="mt-1 mb-3" style={{ ...monoStyle(8), color: '#C9A84C' }}>
                                        {calib.taps}/10 taps · click {Math.min(calib.clicks + 1, 10)} of 10
                                    </p>
                                    <button
                                        type="button"
                                        onPointerDown={e => {
                                            e.preventDefault();
                                            calibrationTap();
                                        }}
                                        onKeyDown={e => {
                                            if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                                                e.preventDefault();
                                                calibrationTap();
                                            }
                                        }}
                                        className="w-36 h-36 mx-auto rounded-full flex items-center justify-center transition-transform active:scale-95"
                                        style={{
                                            ...monoStyle(14),
                                            fontWeight: 700,
                                            color: '#05050a',
                                            background: 'radial-gradient(circle at 35% 30%, #FFD275, #C9A84C 65%, #7A6230)',
                                            border: '2px solid #FFD275',
                                            boxShadow: '0 0 40px rgba(201,168,76,0.35)',
                                            touchAction: 'none',
                                        }}
                                    >
                                        TAP
                                    </button>
                                    <p className="mt-3 mb-3" style={{ ...monoStyle(7), color: '#7A6230', lineHeight: 1.7 }}>
                                        Tap the circle on every click. 10 clicks, about 6 seconds.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={closeCalibration}
                                        className="flex items-center gap-1 mx-auto py-1"
                                        style={{ ...monoStyle(7.5), color: '#7A6230' }}
                                    >
                                        <X size={10} /> Cancel
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* Hidden video (draws into the booth media screen) */}
                <video
                    ref={videoRef}
                    className="absolute left-0 top-0 pointer-events-none"
                    style={{ width: 2, height: 2, opacity: 0 }}
                    playsInline
                    preload="auto"
                    onError={() => setVideoError(true)}
                    onLoadedData={() => setVideoError(false)}
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/*"
                    className="hidden"
                    onChange={e => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void loadMp4(file);
                    }}
                />
            </div>
        </div>
    );
}
