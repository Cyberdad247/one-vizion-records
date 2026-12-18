// Rhythm Booth — canvas drawing for the DJ booth (left) and the geometric journey (right).

import {
    LANE_COLORS,
    PHASE_COLORS,
    THEME_COLORS,
    THEME_DOT_ANGLES,
    THEME_NAMES,
    themeAt,
    type Chart,
    type ChartNote,
} from '@/lib/rhythm-booth/core';
import { gateGlowPoints, gatePath, notePath, type Pt } from '@/lib/rhythm-booth/shapes';

export interface RuntimeNote extends ChartNote {
    state: 'pending' | 'hit' | 'missed' | 'ghost';
    rating?: string;
}

export interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    size: number;
    color: string;
    shape: number;
    rot: number;
    spin: number;
}

export interface Shockwave {
    at: number;
    sides: number;
    color: string;
}

export interface JourneyFx {
    particles: Particle[];
    shockwaves: Shockwave[];
    beamAt: number[];
    rating: { text: string; sub: string; color: string; at: number } | null;
    themeBanner: { theme: number; at: number } | null;
    hitAt: number;
    missAt: number;
    mediaFlashAt: number;
    phaseUpAt: number;
    themeChangeAt: number;
}

export interface JourneyState {
    chart: Chart;
    notes: RuntimeNote[];
    visualTime: number;
    travel: number;
    phaseIdx: number;
    combo: number;
    score: number;
    accuracy: number;
    themeIdx: number;
    beatPhase: number;
    beatIndex: number;
    bass: number;
    demo: boolean;
    watch: boolean;
    countin: number | null;
    fx: JourneyFx;
    now: number;
    activeLanes: boolean[];
}

export interface BoothState {
    now: number;
    beatPhase: number;
    phaseIdx: number;
    themeIdx: number;
    combo: number;
    bass: number;
    spectrum: Uint8Array | null;
    video: HTMLVideoElement | null;
    videoReady: boolean;
    playing: boolean;
    idle: boolean;
    hitAt: number;
    missAt: number;
    mediaFlashAt: number;
    phaseUpAt: number;
}

export interface JourneyGeometry {
    w: number;
    h: number;
    cx: number;
    vpY: number;
    hitY: number;
    laneW: number;
    rings: Pt[];
}

export function computeJourneyGeometry(w: number, h: number): JourneyGeometry {
    const cx = w / 2;
    const vpY = h * 0.25;
    const hitY = h * 0.75;
    const laneW = Math.min(Math.max(36, w * 0.085), 66);
    const rings: Pt[] = [];
    for (let lane = 0; lane < 5; lane++) {
        rings.push({ x: cx + (lane - 2) * laneW, y: hitY });
    }
    return { w, h, cx, vpY, hitY, laneW, rings };
}

function hexToRgb(hex: string): [number, number, number] {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return [201, 168, 76];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, alpha: number): string {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
}

function mixHex(a: string, b: string, t: number): string {
    const [r1, g1, b1] = hexToRgb(a);
    const [r2, g2, b2] = hexToRgb(b);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const bl = Math.round(b1 + (b2 - b1) * t);
    return `rgb(${r},${g},${bl})`;
}

function roundedRectPath(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
): void {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
}

function mono(c: CanvasRenderingContext2D, size: number, weight = '500'): void {
    c.font = `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
}

// ─────────────────────────────────────────────────────────────────────────────
// JOURNEY
// ─────────────────────────────────────────────────────────────────────────────

function drawPhyllotaxis(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
    themeColor: string,
): void {
    const centerX = geo.cx;
    const centerY = geo.vpY + (geo.hitY - geo.vpY) * 0.44;
    const maxR = Math.min(geo.w, geo.h) * 0.46;
    const count = 70 + s.phaseIdx * 45;
    const angle = ((THEME_DOT_ANGLES[s.themeIdx] ?? 137.508) * Math.PI) / 180;
    const rotation = s.now * 0.14 + s.visualTime * 0.04;
    const pulse = 1 + s.bass * 0.07;
    c.save();
    const theme = s.themeIdx;
    for (let i = 0; i < count; i++) {
        let rr = Math.sqrt(i / count) * maxR * pulse;
        const a = i * angle + rotation;
        let x = centerX + Math.cos(a) * rr;
        let y = centerY + Math.sin(a) * rr * 0.84;
        // Each theme fans the spiral into its own pattern.
        if (theme === 3) {
            // Bloom: petal-modulated radii.
            rr *= 0.82 + 0.18 * Math.cos(6 * a);
            x = centerX + Math.cos(a) * rr;
            y = centerY + Math.sin(a) * rr * 0.84;
        } else if (theme === 4) {
            // Cubic: snap onto a lattice.
            const grid = Math.max(5, maxR * 0.045);
            x = Math.round(x / grid) * grid;
            y = Math.round(y / grid) * grid;
        } else if (theme === 5) {
            // Mandala: concentric rings of dots.
            const ringStep = Math.max(6, maxR * 0.07);
            const ring = Math.round(rr / ringStep) * ringStep;
            x = centerX + Math.cos(a) * ring;
            y = centerY + Math.sin(a) * ring * 0.84;
        }
        const size = 1 + (i / count) * 2.2;
        c.globalAlpha = 0.12 + (i / count) * 0.24 + s.bass * 0.07;
        c.fillStyle = i % 7 === 0 ? PHASE_COLORS[s.phaseIdx] : themeColor;
        c.beginPath();
        c.arc(x, y, size, 0, Math.PI * 2);
        c.fill();
    }
    c.restore();
}

function drawLissajous(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
    color: string,
): void {
    const centerX = geo.cx;
    const centerY = geo.vpY + (geo.hitY - geo.vpY) * 0.44;
    const ratios: [number, number][] = [
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
    ];
    const [rx, ry] = ratios[s.phaseIdx % ratios.length];
    const A = Math.min(geo.w * 0.4, geo.h * 0.3);
    const B = A * 0.72;
    const steps = 160;
    const base = s.now * 0.16;
    c.save();
    c.strokeStyle = color;
    c.lineWidth = 1.1;
    for (let layer = 0; layer < 2; layer++) {
        c.globalAlpha = layer === 0 ? 0.3 : 0.15;
        c.beginPath();
        const shift = layer * (Math.PI / 4);
        for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const x = centerX + Math.sin(rx * t + base + shift) * A;
            const y = centerY + Math.sin(ry * t + shift * 0.5) * B;
            if (i === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
        }
        c.stroke();
    }
    c.restore();
}

function drawRipples(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
    color: string,
): void {
    const centerX = geo.cx;
    const centerY = geo.vpY + (geo.hitY - geo.vpY) * 0.5;
    const maxR = Math.min(geo.w, geo.h) * 0.56;
    // One ring every two beats.
    const phaseInCycle = ((s.beatIndex % 2) + s.beatPhase) / 2;
    c.save();
    c.strokeStyle = color;
    for (let i = 0; i < 2; i++) {
        const p = (phaseInCycle + i * 0.5) % 1;
        const r = geo.laneW * 0.5 + p * maxR;
        c.globalAlpha = 0.26 * (1 - p) * (1 - p);
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(centerX, centerY, r, 0, Math.PI * 2);
        c.stroke();
    }
    c.restore();
}

function drawOverdrive(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
    color: string,
): void {
    const centerX = geo.cx;
    const centerY = geo.vpY + (geo.hitY - geo.vpY) * 0.46;
    const base = Math.min(geo.w, geo.h) * 0.3;
    c.save();
    c.strokeStyle = color;
    for (let i = 0; i < 2; i++) {
        const r = base * (1 + i * 0.34);
        const rot = (i === 0 ? 1 : -1) * s.now * 0.35;
        c.globalAlpha = 0.2 - i * 0.07;
        c.lineWidth = 1.5;
        const p = new Path2D();
        for (let k = 0; k < 6; k++) {
            const a = rot + (k * Math.PI) / 3;
            const x = centerX + Math.cos(a) * r;
            const y = centerY + Math.sin(a) * r;
            if (k === 0) p.moveTo(x, y);
            else p.lineTo(x, y);
        }
        p.closePath();
        c.stroke(p);
    }
    // Spirograph (hypotrochoid) across the center.
    const R = base * 1.25;
    const rr = R * 0.32;
    const d = R * 0.45;
    const rot = s.now * 0.2;
    c.globalAlpha = 0.34;
    c.lineWidth = 1.2;
    c.beginPath();
    const steps = 260;
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2 * 3;
        const x = centerX + (R - rr) * Math.cos(t + rot) + d * Math.cos(((R - rr) / rr) * t);
        const y = centerY + (R - rr) * Math.sin(t + rot) - d * Math.sin(((R - rr) / rr) * t);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
    }
    c.stroke();
    c.restore();
}

function drawGates(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
): void {
    const chart = s.chart;
    const beatPeriod = chart.beatPeriod || 0.5;
    const beatOffset = chart.beatOffset || 0;
    const t = s.visualTime;
    const travel = Math.max(0.25, s.travel);
    const startBeat = Math.ceil((t - beatOffset) / beatPeriod);
    const endBeat = Math.floor((t + travel - beatOffset) / beatPeriod);
    const phase = s.phaseIdx;
    const phaseColor = PHASE_COLORS[phase];
    const hitGlow = Math.exp(-Math.max(0, s.now - s.fx.hitAt) * 8);
    const maxGates = 16;

    for (let bi = startBeat; bi <= endBeat && bi - startBeat < maxGates; bi++) {
        if (bi < 0) continue;
        const bt = beatOffset + bi * beatPeriod;
        const p = (bt - t) / travel; // 1 at the vanishing point, 0 at the hit plane
        if (p < -0.02 || p > 1.01) continue;
        const sp = Math.max(0, Math.min(1, 1 - p));
        const gateTheme = themeAt(chart, bt);
        const themeColor = THEME_COLORS[gateTheme] ?? THEME_COLORS[0];
        const sides = 3 + phase;
        const starGate = gateTheme === 0 && phase >= 2 && bi % 2 === 0;
        const radius = geo.laneW * 3.5 * sp + 5;
        const gx = geo.cx;
        const gy = geo.vpY + (geo.hitY - geo.vpY) * sp;
        const rot = s.now * (0.25 + phase * 0.08) + bi * 0.4;
        const color = starGate ? phaseColor : mixHex(themeColor, phaseColor, 0.35);
        const path = gatePath(gateTheme, sides, 0, 0, radius, rot, starGate);

        c.save();
        c.translate(gx, gy);
        c.scale(1, 0.78);
        // Soft outer glow stroke.
        c.strokeStyle = color;
        c.lineWidth = (2.4 + 3.6 * sp + hitGlow * 1.8) / 1;
        c.globalAlpha = 0.12 + 0.14 * sp;
        c.stroke(path);
        // Bright core stroke.
        c.lineWidth = 0.9 + 1.6 * sp + hitGlow * 0.9;
        c.globalAlpha = 0.25 + 0.7 * sp;
        c.stroke(path);
        // Corner glow points.
        if (gateTheme !== 1 && gateTheme !== 3 && sp > 0.12) {
            const pts = gateGlowPoints(gateTheme, sides, 0, 0, radius, rot);
            c.fillStyle = gateTheme === 0 && !starGate ? '#FFF4D0' : phaseColor;
            for (const pt of pts) {
                c.globalAlpha = 0.35 + 0.55 * sp;
                c.beginPath();
                c.arc(pt.x, pt.y, 1.4 + 2.4 * sp, 0, Math.PI * 2);
                c.fill();
            }
        }
        c.restore();
    }
}

function drawLaneBeams(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
): void {
    c.save();
    for (let lane = 0; lane < 5; lane++) {
        const elapsed = s.now - s.fx.beamAt[lane];
        const beam = elapsed >= 0 && elapsed < 0.34 ? 0.55 * (1 - elapsed / 0.34) : 0;
        const held = s.activeLanes[lane] ? 0.22 : 0;
        const alpha = Math.max(beam, held);
        if (alpha <= 0.01) continue;
        const ring = geo.rings[lane];
        const grad = c.createLinearGradient(geo.cx, geo.vpY, ring.x, ring.y);
        grad.addColorStop(0, rgba(LANE_COLORS[lane], alpha * 0.25));
        grad.addColorStop(0.65, rgba(LANE_COLORS[lane], alpha * 0.8));
        grad.addColorStop(1, rgba(LANE_COLORS[lane], alpha));
        c.strokeStyle = grad;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(geo.cx, geo.vpY);
        c.lineTo(ring.x, ring.y);
        c.stroke();
    }
    c.restore();
}

function drawHitRings(
    c: CanvasRenderingContext2D,
    geo: JourneyGeometry,
    s: JourneyState,
): void {
    const theme = s.themeIdx;
    const pulse = Math.pow(1 - s.beatPhase, 3);
    const ringR = geo.laneW * 0.42;

    c.save();
    // Master beat ring around the lane row (pulses on every beat).
    const pr = 1 + pulse * 0.12;
    c.globalAlpha = 0.14 + pulse * 0.35;
    c.strokeStyle = PHASE_COLORS[s.phaseIdx];
    c.lineWidth = 1.2 + pulse * 1.4;
    c.beginPath();
    c.ellipse(geo.cx, geo.hitY, geo.laneW * 2.85 * pr, geo.laneW * 0.92 * pr, 0, 0, Math.PI * 2);
    c.stroke();

    // Lane rings in the current theme / lane shape.
    for (let lane = 0; lane < 5; lane++) {
        const ring = geo.rings[lane];
        const active = s.activeLanes[lane];
        const scale = 1 + pulse * 0.14 + (active ? 0.14 : 0);
        const r = ringR * scale;
        const path = notePath(theme, lane, ring.x, ring.y, r, s.now * 0.3);
        c.globalAlpha = active ? 0.95 : 0.6;
        c.fillStyle = rgba(LANE_COLORS[lane], active ? 0.28 : 0.07);
        c.fill(path);
        c.strokeStyle = LANE_COLORS[lane];
        c.lineWidth = active ? 2.6 : 1.7;
        c.globalAlpha = 1;
        c.stroke(path);
        if (pulse > 0.02) {
            c.globalAlpha = pulse * 0.5;
            c.lineWidth = 1;
            c.beginPath();
            c.arc(ring.x, ring.y, r * 1.35, 0, Math.PI * 2);
            c.stroke();
        }
    }
    c.restore();
}

function drawNotes(c: CanvasRenderingContext2D, geo: JourneyGeometry, s: JourneyState): void {
    const t = s.visualTime;
    const travel = Math.max(0.25, s.travel);
    const baseR = geo.laneW * 0.44;
    c.save();
    for (const note of s.notes) {
        if (note.state === 'hit') continue;
        const p = (note.time - t) / travel;
        if (p > 1.03 || p < -0.1) continue;
        if (note.state === 'missed' && p < -0.06) continue;
        const sp = 1 - p;
        const ring = geo.rings[note.lane];
        const x = geo.cx + (ring.x - geo.cx) * sp;
        const y = geo.vpY + (ring.y - geo.vpY) * sp;
        const alpha = p > 0.92 ? (1.03 - p) / 0.11 : p < -0.02 ? 1 + p / 0.1 : 1;
        const size = baseR * (0.34 + 0.66 * Math.max(0.3, sp)) * (p > 1 ? 0.8 : 1);
        const rot = s.now * 1.5 + note.id * 1.37;
        const path = notePath(note.theme, note.lane, x, y, size, rot);
        const laneColor = LANE_COLORS[note.lane];
        const themeColor = THEME_COLORS[note.theme] ?? '#C9A84C';

        c.save();
        c.globalAlpha = Math.max(0, Math.min(1, alpha));
        if (note.state === 'missed') {
            c.fillStyle = 'rgba(120,120,130,0.35)';
            c.strokeStyle = 'rgba(180,180,190,0.45)';
            c.lineWidth = 1.2;
            c.fill(path);
            c.stroke(path);
        } else {
            c.fillStyle = rgba(laneColor, 0.92);
            c.fill(path);
            c.strokeStyle = mixHex(laneColor, '#ffffff', 0.65);
            c.lineWidth = 1.6;
            c.stroke(path);
            // Theme accent ring on the note.
            c.strokeStyle = rgba(themeColor, 0.55);
            c.lineWidth = 0.9;
            c.stroke(path);
            // Core highlight.
            c.globalAlpha = 0.85 * alpha;
            c.fillStyle = 'rgba(255,255,255,0.85)';
            c.beginPath();
            c.arc(x, y, Math.max(1.2, size * 0.22), 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }
    c.restore();
}

function drawParticles(c: CanvasRenderingContext2D, s: JourneyState): void {
    c.save();
    for (const p of s.fx.particles) {
        const lifeRatio = p.age / p.life;
        if (lifeRatio >= 1) continue;
        const alpha = 1 - lifeRatio;
        c.globalAlpha = alpha;
        c.fillStyle = p.color;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot + p.spin * p.age);
        const size = p.size * (1 - lifeRatio * 0.4);
        if (p.shape === 1) {
            c.fillRect(-size, -size, size * 2, size * 2);
        } else if (p.shape === 2) {
            c.beginPath();
            c.moveTo(0, -size * 1.3);
            c.lineTo(size * 1.2, size);
            c.lineTo(-size * 1.2, size);
            c.closePath();
            c.fill();
        } else {
            c.beginPath();
            c.arc(0, 0, size, 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }
    c.restore();
}

function drawShockwaves(c: CanvasRenderingContext2D, geo: JourneyGeometry, s: JourneyState): void {
    const maxR = Math.min(geo.w, geo.h) * 0.58;
    c.save();
    for (const sw of s.fx.shockwaves) {
        const age = s.now - sw.at;
        if (age < 0 || age > 0.95) continue;
        const out = age / 0.95;
        const r = geo.laneW * 0.7 + out * maxR;
        const alpha = (1 - out) * 0.8;
        c.strokeStyle = sw.color;
        c.globalAlpha = alpha;
        c.lineWidth = 2.6 - out * 1.4;
        const path = gatePath(0, sw.sides, geo.cx, geo.hitY - 20, r, age * 0.8, true);
        c.stroke(path);
    }
    c.restore();
}

function drawHud(c: CanvasRenderingContext2D, geo: JourneyGeometry, s: JourneyState): void {
    const { w, h } = geo;
    const now = s.now;
    const phaseColor = PHASE_COLORS[s.phaseIdx];

    if (s.demo) {
        c.save();
        c.textAlign = 'left';
        mono(c, 10);
        c.fillStyle = 'rgba(122,98,48,0.9)';
        c.fillText('OVR · RHYTHM BOOTH', 16, 24);
        mono(c, 9);
        c.fillStyle = 'rgba(122,98,48,0.65)';
        c.fillText('PREVIEW', 16, 40);
        c.restore();
    } else {
        // Score block.
        c.save();
        c.textAlign = 'left';
        mono(c, 9);
        c.fillStyle = '#7A6230';
        c.fillText('SCORE', 16, 22);
        c.font = '700 26px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        c.fillStyle = '#F5F0E8';
        c.fillText(s.score.toLocaleString(), 16, 48);
        mono(c, 9);
        c.fillStyle = '#7A6230';
        c.fillText(`${Math.round(s.accuracy * 100)}% ACC`, 16, 64);
        c.fillStyle = phaseColor;
        c.fillText(`PHASE · ${['TRIANGLE', 'SQUARE', 'PENTAGON', 'HEXAGON'][s.phaseIdx]}`, 16, 80);
        if (s.watch) {
            c.fillStyle = '#FFD275';
            c.fillText('WATCH MODE · AUTO', 16, 96);
        }
        c.restore();

        // Combo.
        if (s.combo >= 2) {
            const overdrive = s.combo >= 32;
            const pulse = 1 + Math.exp(-Math.max(0, now - s.fx.hitAt) * 14) * 0.12;
            c.save();
            c.textAlign = 'center';
            c.translate(geo.cx, 42);
            c.scale(pulse, pulse);
            c.font = '800 30px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
            c.fillStyle = overdrive ? '#FFD275' : phaseColor;
            c.fillText(`${s.combo}×`, 0, 0);
            if (overdrive) {
                mono(c, 9, '700');
                c.fillStyle = '#FFD275';
                c.fillText('OVERDRIVE', 0, 16);
            }
            c.restore();
        }

        // BPM + theme (kept below the pause button at the top right).
        c.save();
        c.textAlign = 'right';
        mono(c, 10, '700');
        c.fillStyle = '#C9A84C';
        c.fillText(`${s.chart.bpm} BPM`, w - 16, 64);
        mono(c, 9);
        c.fillStyle = THEME_COLORS[s.themeIdx] ?? '#C9A84C';
        c.fillText(`${(THEME_NAMES[s.themeIdx] ?? 'Crystal').toUpperCase()} THEME`, w - 16, 79);
        c.restore();
    }

    // Theme banner on section change.
    if (s.fx.themeBanner) {
        const age = now - s.fx.themeBanner.at;
        if (age >= 0 && age < 2.0) {
            const theme = s.fx.themeBanner.theme;
            const alpha = Math.min(1, age / 0.14) * (1 - Math.max(0, (age - 1.3) / 0.7));
            c.save();
            c.textAlign = 'center';
            c.globalAlpha = alpha;
            c.font = 'italic 600 22px Georgia, "Times New Roman", serif';
            c.fillStyle = THEME_COLORS[theme] ?? '#C9A84C';
            c.fillText(`${THEME_NAMES[theme] ?? 'Crystal'}`, geo.cx, 96);
            mono(c, 8, '600');
            c.fillStyle = 'rgba(245,240,232,0.6)';
            c.fillText('SECTION THEME', geo.cx, 112);
            c.restore();
        }
    }

    // Rating popup.
    if (s.fx.rating) {
        const age = now - s.fx.rating.at;
        if (age >= 0 && age < 0.85) {
            const r = s.fx.rating;
            const alpha = Math.min(1, age / 0.05) * (1 - Math.max(0, (age - 0.5) / 0.35));
            const scale = 1 + 0.16 * Math.exp(-age * 14);
            c.save();
            c.textAlign = 'center';
            c.globalAlpha = Math.max(0, alpha);
            c.translate(geo.cx, Math.max(120, geo.hitY - geo.laneW * 1.7));
            c.scale(scale, scale);
            c.font = 'italic 800 32px Georgia, "Times New Roman", serif';
            c.fillStyle = r.color;
            c.fillText(r.text, 0, 0);
            if (r.sub) {
                mono(c, 10, '600');
                c.fillStyle = 'rgba(245,240,232,0.8)';
                c.fillText(r.sub.toUpperCase(), 0, 18);
            }
            c.restore();
        }
    }

    // Count-in.
    if (s.countin !== null) {
        c.save();
        c.fillStyle = 'rgba(2,2,6,0.45)';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.font = '800 84px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        c.fillStyle = '#FFD275';
        c.fillText(String(s.countin), geo.cx, h * 0.46);
        mono(c, 11, '600');
        c.fillStyle = '#C9A84C';
        c.fillText('GET READY', geo.cx, h * 0.46 + 28);
        c.restore();
    }
}

export function drawJourney(c: CanvasRenderingContext2D, geo: JourneyGeometry, s: JourneyState): void {
    const { w, h, cx, vpY } = geo;
    c.clearRect(0, 0, w, h);

    // Background.
    const bg = c.createRadialGradient(cx, vpY + (geo.hitY - vpY) * 0.4, 10, cx, h * 0.55, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#0b0a16');
    bg.addColorStop(0.55, '#05050c');
    bg.addColorStop(1, '#010102');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    const themeColor = THEME_COLORS[s.themeIdx] ?? '#C9A84C';

    drawPhyllotaxis(c, geo, s, themeColor);
    drawLissajous(c, geo, s, PHASE_COLORS[s.phaseIdx]);
    if (s.phaseIdx >= 2) drawRipples(c, geo, s, PHASE_COLORS[s.phaseIdx]);
    if (s.combo >= 32) drawOverdrive(c, geo, s, themeColor);

    drawGates(c, geo, s);
    drawLaneBeams(c, geo, s);
    drawHitRings(c, geo, s);
    drawNotes(c, geo, s);
    drawParticles(c, s);
    drawShockwaves(c, geo, s);

    // Edge vignette.
    const vig = c.createRadialGradient(cx, h * 0.5, Math.min(w, h) * 0.3, cx, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);

    drawHud(c, geo, s);
}

// ─────────────────────────────────────────────────────────────────────────────
// BOOTH
// ─────────────────────────────────────────────────────────────────────────────

function drawMediaScreen(
    c: CanvasRenderingContext2D,
    b: BoothState,
    x: number,
    y: number,
    sw: number,
    sh: number,
): void {
    c.save();
    // Bezel.
    roundedRectPath(c, x - 6, y - 6, sw + 12, sh + 12, 8);
    c.fillStyle = '#06050b';
    c.fill();
    c.strokeStyle = 'rgba(201,168,76,0.55)';
    c.lineWidth = 1.4;
    c.stroke();
    roundedRectPath(c, x - 2, y - 2, sw + 4, sh + 4, 6);
    c.strokeStyle = 'rgba(201,168,76,0.18)';
    c.lineWidth = 1;
    c.stroke();

    // Content.
    roundedRectPath(c, x, y, sw, sh, 4);
    c.save();
    c.clip();

    const flash = Math.exp(-Math.max(0, b.now - b.mediaFlashAt) * 6);
    const video = b.video;
    if (video && b.videoReady && video.videoWidth > 0 && video.videoHeight > 0) {
        // Cover-fit the video into the media screen.
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const scale = Math.max(sw / vw, sh / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        try {
            c.drawImage(video, x + (sw - dw) / 2, y + (sh - dh) / 2, dw, dh);
        } catch {
            /* frame not ready */
        }
        c.fillStyle = 'rgba(0,0,0,0.18)';
        c.fillRect(x, y, sw, sh);
    } else {
        const grad = c.createLinearGradient(x, y, x + sw, y + sh);
        grad.addColorStop(0, '#0d0b18');
        grad.addColorStop(0.5, '#07060e');
        grad.addColorStop(1, '#020204');
        c.fillStyle = grad;
        c.fillRect(x, y, sw, sh);

        // Mini tunnel in the centre of the screen.
        const mcx = x + sw / 2;
        const mcy = y + sh * 0.44;
        const maxR = Math.min(sw, sh) * 0.26;
        const sides = 3 + b.phaseIdx;
        const pulse = 1 - b.beatPhase;
        for (let i = 0; i < 4; i++) {
            const sp = (i / 4 + ((b.now * 0.35) % 1) / 4) % 1;
            const r = 4 + maxR * sp * (1 + pulse * 0.05);
            const path = gatePath(b.themeIdx, sides, mcx, mcy, r, b.now * 0.3 + i, b.themeIdx === 0 && b.phaseIdx >= 2 && i % 2 === 0);
            c.globalAlpha = 0.18 + sp * 0.6;
            c.strokeStyle = mixHex(THEME_COLORS[b.themeIdx] ?? '#C9A84C', PHASE_COLORS[b.phaseIdx], 0.4);
            c.lineWidth = 1 + sp * 1.4;
            c.stroke(path);
        }
        c.globalAlpha = 1;

        // Title.
        c.textAlign = 'center';
        c.fillStyle = 'rgba(201,168,76,0.9)';
        c.font = `600 ${Math.max(11, Math.min(22, sw * 0.045))}px Georgia, "Times New Roman", serif`;
        c.fillText('ONE VIZION RECORDS', mcx, y + sh * 0.16);
        mono(c, Math.max(6, Math.min(9, sw * 0.016)), '600');
        c.fillStyle = 'rgba(122,98,48,0.9)';
        c.fillText(b.playing ? 'LIVE FROM THE BOOTH' : 'THE BOOTH AWAITS', mcx, y + sh * 0.16 + Math.max(10, sh * 0.085));

        // Mini spectrum bars along the bottom of the screen.
        const bars = 34;
        const barW = (sw - 24) / bars;
        const baseY = y + sh - 8;
        for (let i = 0; i < bars; i++) {
            let v: number;
            if (b.spectrum && b.spectrum.length > 0) {
                const idx = Math.min(b.spectrum.length - 1, Math.floor((i / bars) * b.spectrum.length * 0.75));
                v = b.spectrum[idx] / 255;
            } else {
                v = 0.18 + 0.42 * Math.abs(Math.sin(i * 0.55 + b.now * 2.4)) * (0.5 + pulse * 0.5);
            }
            const bh = Math.max(2, v * sh * 0.2);
            c.fillStyle = i % 2 === 0 ? 'rgba(201,168,76,0.75)' : 'rgba(255,210,117,0.55)';
            c.fillRect(x + 12 + i * barW, baseY - bh, Math.max(1.5, barW * 0.55), bh);
        }

        // Overdrive: counter-rotating hexagons mirrored on the screen.
        if (b.combo >= 32) {
            for (let i = 0; i < 2; i++) {
                const hexR = Math.min(sw, sh) * (0.2 + i * 0.1);
                const rot = (i === 0 ? 1 : -1) * b.now * 0.5;
                const hp = new Path2D();
                for (let k = 0; k < 6; k++) {
                    const a = rot + (k * Math.PI) / 3;
                    const hx = mcx + Math.cos(a) * hexR;
                    const hy = mcy + Math.sin(a) * hexR * 0.78;
                    if (k === 0) hp.moveTo(hx, hy);
                    else hp.lineTo(hx, hy);
                }
                hp.closePath();
                c.globalAlpha = 0.3 - i * 0.1;
                c.strokeStyle = '#FFD275';
                c.lineWidth = 1.2;
                c.stroke(hp);
            }
            c.globalAlpha = 1;
        }
    }

    // Labels and combo sit on top of the video or the animated screen.
    c.textAlign = 'left';
    mono(c, Math.max(7, Math.min(10, sw * 0.018)), '600');
    c.fillStyle = 'rgba(3,3,7,0.55)';
    c.fillRect(x, y, sw, Math.max(20, sh * 0.11));
    c.fillStyle = 'rgba(255,210,117,0.9)';
    c.fillText(`● ${b.playing ? 'LIVE' : b.idle ? 'DEMO' : 'STANDBY'}`, x + 10, y + 16);
    c.textAlign = 'right';
    c.fillStyle = 'rgba(201,168,76,0.9)';
    c.fillText((THEME_NAMES[b.themeIdx] ?? 'CRYSTAL').toUpperCase(), x + sw - 10, y + 16);
    if (b.combo >= 8) {
        c.textAlign = 'right';
        c.font = `700 ${Math.max(12, Math.min(20, sw * 0.04))}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        c.fillStyle = 'rgba(3,3,7,0.55)';
        c.fillText(`×${b.combo}`, x + sw - 9, y + sh * 0.3 + 1);
        c.fillStyle = '#FFD275';
        c.fillText(`×${b.combo}`, x + sw - 10, y + sh * 0.3);
    }

    // Flash on phase changes.
    if (flash > 0.02) {
        c.fillStyle = rgba('#FFD275', Math.min(0.4, flash * 0.4));
        c.fillRect(x, y, sw, sh);
    }
    c.restore();

    // Scanlines.
    c.globalAlpha = 0.08;
    c.fillStyle = '#000';
    for (let ly = y; ly < y + sh; ly += 4) c.fillRect(x, ly, sw, 1.5);
    c.restore();
}

function drawSpeakers(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    b: BoothState,
): void {
    const pulse = 1 + b.bass * 0.16;
    const cabW = w * 0.095;
    const cabH = h * 0.44;
    const cabY = h * 0.3;
    const positions = [w * 0.018, w - w * 0.018 - cabW];
    for (let side = 0; side < 2; side++) {
        const x = positions[side];
        const grad = c.createLinearGradient(x, cabY, x + cabW, cabY + cabH);
        grad.addColorStop(0, '#0d0c15');
        grad.addColorStop(0.5, '#060509');
        grad.addColorStop(1, '#0b0a12');
        c.fillStyle = grad;
        roundedRectPath(c, x, cabY, cabW, cabH, 5);
        c.fill();
        c.strokeStyle = 'rgba(201,168,76,0.32)';
        c.lineWidth = 1.2;
        c.stroke();

        const cx = x + cabW / 2;
        for (let d = 0; d < 2; d++) {
            const cy = cabY + cabH * (0.28 + d * 0.44);
            const base = cabW * (d === 0 ? 0.36 : 0.32);
            const r = base * (d === 0 ? pulse : 1 + (pulse - 1) * 0.8);
            // Cone.
            c.fillStyle = '#0a0a12';
            c.beginPath();
            c.arc(cx, cy, r, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = 'rgba(201,168,76,0.45)';
            c.lineWidth = 1.4;
            c.stroke();
            const cone = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 0.86);
            cone.addColorStop(0, 'rgba(201,168,76,0.35)');
            cone.addColorStop(0.55, 'rgba(20,18,28,0.9)');
            cone.addColorStop(1, 'rgba(8,8,14,1)');
            c.fillStyle = cone;
            c.beginPath();
            c.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
            c.fill();
            // Dust cap.
            c.fillStyle = 'rgba(201,168,76,0.85)';
            c.beginPath();
            c.arc(cx, cy, Math.max(2, r * 0.24), 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#05050a';
            c.beginPath();
            c.arc(cx, cy, Math.max(1, r * 0.09), 0, Math.PI * 2);
            c.fill();
        }
    }
}

function drawDjUpgrades(
    c: CanvasRenderingContext2D,
    cx: number,
    headY: number,
    headR: number,
    b: BoothState,
    layer: 'behind' | 'front',
): void {
    const phase = b.phaseIdx;
    const nod = -Math.exp(-Math.max(0, b.now - b.hitAt) * 12) * headR * 0.16;
    const missJerk = -Math.exp(-Math.max(0, b.now - b.missAt) * 9) * headR * 0.35;
    const bob = Math.sin(b.beatPhase * Math.PI * 2) * headR * 0.07;
    const hy = headY + nod + missJerk + bob;

    if (layer === 'behind') {
        // Flower halo behind the head (Square and up), petals grow each phase.
        if (phase >= 1) {
            const petals = 8 + (phase - 1) * 2;
            const haloR = headR * 1.9;
            const rot = b.now * 0.35;
            c.save();
            c.translate(cx, hy - headR * 0.1);
            for (let i = 0; i < petals; i++) {
                const a = rot + (i * Math.PI * 2) / petals;
                c.save();
                c.rotate(a);
                c.globalAlpha = 0.22;
                c.fillStyle = '#FFD275';
                c.beginPath();
                c.ellipse(haloR, 0, headR * 0.62, headR * 0.2, 0, 0, Math.PI * 2);
                c.fill();
                c.globalAlpha = 0.4;
                c.strokeStyle = 'rgba(201,168,76,0.55)';
                c.lineWidth = 1;
                c.stroke();
                c.restore();
            }
            c.restore();
        }
        // Rotating light rays behind the DJ (Hexagon).
        if (phase >= 3) {
            c.save();
            c.translate(cx, hy + headR * 0.6);
            c.rotate(b.now * 0.18);
            const rays = 14;
            const len = Math.max(headR * 8, 220);
            for (let i = 0; i < rays; i++) {
                const a = (i * Math.PI * 2) / rays;
                c.globalAlpha = 0.035 + b.bass * 0.05;
                c.fillStyle = '#FFD275';
                c.beginPath();
                c.moveTo(0, 0);
                c.lineTo(Math.cos(a - 0.07) * len, Math.sin(a - 0.07) * len);
                c.lineTo(Math.cos(a + 0.07) * len, Math.sin(a + 0.07) * len);
                c.closePath();
                c.fill();
            }
            c.restore();
        }
        return;
    }

    // front layer: shades, chain, sleeve LEDs, crown, orbiters.
    if (phase >= 1) {
        // Gold shades with a moving glint.
        const lensW = headR * 0.66;
        const lensH = headR * 0.34;
        const lensY = hy - headR * 0.06;
        c.save();
        for (let i = 0; i < 2; i++) {
            const lx = cx + (i === 0 ? -1 : 1) * headR * 0.42;
            roundedRectPath(c, lx - lensW / 2, lensY - lensH / 2, lensW, lensH, lensH * 0.42);
            const lg = c.createLinearGradient(lx - lensW / 2, lensY, lx + lensW / 2, lensY);
            lg.addColorStop(0, '#3a2c0c');
            lg.addColorStop(0.5, '#C9A84C');
            lg.addColorStop(1, '#FFE7A0');
            c.fillStyle = lg;
            c.fill();
            c.strokeStyle = '#FFE7A0';
            c.lineWidth = 1.2;
            c.stroke();
            // Glint sweeps across each lens.
            const sweep = ((b.now * 0.55 + i * 0.37) % 1) * lensW;
            c.save();
            roundedRectPath(c, lx - lensW / 2, lensY - lensH / 2, lensW, lensH, lensH * 0.42);
            c.clip();
            c.globalAlpha = 0.7;
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(lx - lensW / 2 + sweep, lensY - lensH / 2);
            c.lineTo(lx - lensW / 2 + sweep - lensH * 0.6, lensY + lensH / 2);
            c.stroke();
            c.restore();
        }
        c.globalAlpha = 0.9;
        c.strokeStyle = '#C9A84C';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(cx - headR * 0.1, lensY);
        c.lineTo(cx + headR * 0.1, lensY);
        c.stroke();
        c.restore();
    }

    if (phase >= 2) {
        // Chain with glowing hex pendant.
        c.save();
        c.strokeStyle = '#C9A84C';
        c.lineWidth = Math.max(1.4, headR * 0.08);
        c.globalAlpha = 0.95;
        c.beginPath();
        c.moveTo(cx - headR * 0.55, hy + headR * 0.95);
        c.quadraticCurveTo(cx, hy + headR * 2.25, cx + headR * 0.55, hy + headR * 0.95);
        c.stroke();
        const py = hy + headR * 1.75;
        const pr = headR * 0.32;
        const hex = gatePath(5, 6, cx, py, pr, b.now * 0.2, false);
        const pg = c.createRadialGradient(cx, py, 1, cx, py, pr * 1.6);
        pg.addColorStop(0, 'rgba(255,231,160,0.95)');
        pg.addColorStop(0.5, 'rgba(201,168,76,0.5)');
        pg.addColorStop(1, 'rgba(201,168,76,0)');
        c.fillStyle = pg;
        c.beginPath();
        c.arc(cx, py, pr * 1.6, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FFD275';
        c.fill(hex);
        c.strokeStyle = '#FFF4D0';
        c.lineWidth = 1.2;
        c.stroke(hex);
        c.restore();
    }

    if (phase >= 3) {
        // Gold crown with a gem.
        const crownY = hy - headR * 1.02;
        const cw = headR * 1.5;
        const ch = headR * 0.62;
        c.save();
        c.fillStyle = '#C9A84C';
        c.beginPath();
        c.moveTo(cx - cw / 2, crownY);
        c.lineTo(cx - cw * 0.42, crownY - ch);
        c.lineTo(cx - cw * 0.2, crownY - ch * 0.45);
        c.lineTo(cx, crownY - ch * 1.12);
        c.lineTo(cx + cw * 0.2, crownY - ch * 0.45);
        c.lineTo(cx + cw * 0.42, crownY - ch);
        c.lineTo(cx + cw / 2, crownY);
        c.closePath();
        const cg = c.createLinearGradient(cx - cw / 2, crownY - ch, cx + cw / 2, crownY);
        cg.addColorStop(0, '#FFD275');
        cg.addColorStop(0.5, '#C9A84C');
        cg.addColorStop(1, '#FFE7A0');
        c.fillStyle = cg;
        c.fill();
        c.strokeStyle = '#FFF4D0';
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = '#d946ef';
        c.beginPath();
        c.arc(cx, crownY - ch * 0.32, Math.max(1.6, headR * 0.12), 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#FFF4D0';
        c.lineWidth = 1;
        c.stroke();
        c.restore();
    }

    // Orbiters: one per phase reached (triangle, square, pentagon).
    const orbCount = Math.min(3, phase);
    if (orbCount > 0) {
        const orbitR = headR * 2.15;
        c.save();
        for (let i = 0; i < orbCount; i++) {
            const a = b.now * 0.9 + (i * Math.PI * 2) / orbCount;
            const ox = cx + Math.cos(a) * orbitR;
            const oy = hy + headR * 0.9 + Math.sin(a) * orbitR * 0.42;
            const sides = i === 0 ? 3 : i === 1 ? 4 : 5;
            const path = gatePath(0, sides, ox, oy, headR * 0.26, b.now + i, false);
            c.globalAlpha = 0.9;
            c.fillStyle = PHASE_COLORS[Math.min(3, i + 1)];
            c.fill(path);
            c.strokeStyle = '#FFF4D0';
            c.lineWidth = 1;
            c.stroke(path);
        }
        c.restore();
    }
}

function drawBoothScene(c: CanvasRenderingContext2D, w: number, h: number, b: BoothState): void {
    c.clearRect(0, 0, w, h);

    // Background.
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a0713');
    bg.addColorStop(0.55, '#050409');
    bg.addColorStop(1, '#000000');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const glow = c.createRadialGradient(w / 2, h * 0.32, 10, w / 2, h * 0.32, Math.max(w, h) * 0.65);
    glow.addColorStop(0, 'rgba(201,168,76,0.1)');
    glow.addColorStop(1, 'rgba(201,168,76,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);

    const cx = w / 2;
    const headY = h * 0.39;
    const headR = Math.min(w * 0.075, h * 0.095);
    const screenX = w * 0.135;
    const screenY = h * 0.05;
    const screenW = w * 0.73;
    const screenH = h * 0.4;

    drawMediaScreen(c, b, screenX, screenY, screenW, screenH);
    drawSpeakers(c, w, h, b);

    // DJ halo and rays behind the DJ.
    drawDjUpgrades(c, cx, headY, headR, b, 'behind');

    const nod = -Math.exp(-Math.max(0, b.now - b.hitAt) * 12) * headR * 0.16;
    const missJerk = -Math.exp(-Math.max(0, b.now - b.missAt) * 9) * headR * 0.35;
    const bob = Math.sin(b.beatPhase * Math.PI * 2) * headR * 0.07;
    const hy = headY + nod + missJerk + bob;
    const deskY = h * 0.68;
    const deskH = h * 0.18;
    const shoulderW = Math.min(w * 0.29, headR * 4.2);
    const bodyTop = hy + headR * 0.85;

    // Seat / body silhouette.
    c.save();
    c.fillStyle = '#07060c';
    c.strokeStyle = 'rgba(201,168,76,0.28)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(cx - shoulderW * 0.34, bodyTop);
    c.quadraticCurveTo(cx - shoulderW * 0.52, bodyTop + headR * 0.15, cx - shoulderW * 0.54, bodyTop + headR * 0.9);
    c.lineTo(cx - shoulderW * 0.68, deskY + deskH * 0.15);
    c.lineTo(cx + shoulderW * 0.68, deskY + deskH * 0.15);
    c.lineTo(cx + shoulderW * 0.54, bodyTop + headR * 0.9);
    c.quadraticCurveTo(cx + shoulderW * 0.52, bodyTop + headR * 0.15, cx + shoulderW * 0.34, bodyTop);
    c.closePath();
    c.fill();
    c.stroke();

    // Arms: left arm on the deck, right arm raises on a phase-up.
    const armRaiseRaw = Math.max(0, 1 - (b.now - b.phaseUpAt) / 1.0);
    const armRaise = armRaiseRaw * armRaiseRaw * (3 - 2 * armRaiseRaw);
    const shoulderY = bodyTop + headR * 0.35;
    const armW = Math.max(4, headR * 0.46);
    c.lineCap = 'round';
    // Left arm.
    c.strokeStyle = '#07060c';
    c.lineWidth = armW;
    c.beginPath();
    c.moveTo(cx - shoulderW * 0.46, shoulderY);
    c.lineTo(cx - shoulderW * 0.7, deskY - 6);
    c.stroke();
    // Right arm (animated).
    const restElbowX = cx + shoulderW * 0.66;
    const restHandY = deskY - 6;
    const raisedHandX = cx + shoulderW * 0.78;
    const raisedHandY = hy - headR * 1.35;
    const handX = restElbowX + (raisedHandX - restElbowX) * armRaise;
    const handY = restHandY + (raisedHandY - restHandY) * armRaise;
    c.beginPath();
    c.moveTo(cx + shoulderW * 0.46, shoulderY);
    c.lineTo(handX, handY);
    c.stroke();

    // LED sleeve stripes (Pentagon and up).
    if (b.phaseIdx >= 2) {
        c.save();
        c.strokeStyle = PHASE_COLORS[b.phaseIdx];
        c.lineWidth = Math.max(1.2, headR * 0.09);
        c.globalAlpha = 0.85;
        c.beginPath();
        c.moveTo(cx - shoulderW * 0.47, shoulderY + 2);
        c.lineTo(cx - shoulderW * 0.69, deskY - 8);
        c.moveTo(cx + shoulderW * 0.47, shoulderY + 2);
        c.lineTo(handX, handY);
        c.stroke();
        c.restore();
    }

    // Neck and head.
    c.fillStyle = '#07060c';
    c.fillRect(cx - headR * 0.26, hy + headR * 0.55, headR * 0.52, headR * 0.5);
    c.beginPath();
    c.arc(cx, hy, headR, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(201,168,76,0.35)';
    c.lineWidth = 1.3;
    c.stroke();

    // Headphones: band + ear cups.
    c.strokeStyle = '#15131e';
    c.lineWidth = Math.max(3, headR * 0.24);
    c.beginPath();
    c.arc(cx, hy, headR * 1.02, Math.PI * 1.08, Math.PI * 1.92);
    c.stroke();
    for (let i = 0; i < 2; i++) {
        const ex = cx + (i === 0 ? -1 : 1) * headR * 1.0;
        roundedRectPath(c, ex - headR * 0.2, hy - headR * 0.32, headR * 0.4, headR * 0.68, headR * 0.16);
        c.fillStyle = '#15131e';
        c.fill();
        c.strokeStyle = 'rgba(201,168,76,0.5)';
        c.lineWidth = 1;
        c.stroke();
    }
    // Sweep of the headphones' gold accent.
    c.fillStyle = 'rgba(201,168,76,0.55)';
    c.beginPath();
    c.arc(cx - headR * 1.0, hy, Math.max(1.5, headR * 0.1), 0, Math.PI * 2);
    c.fill();
    c.restore();

    drawDjUpgrades(c, cx, headY, headR, b, 'front');

    // Booth console.
    const deskX = w * 0.055;
    const deskW = w * 0.89;
    c.save();
    const dg = c.createLinearGradient(0, deskY, 0, deskY + deskH);
    dg.addColorStop(0, '#13111c');
    dg.addColorStop(0.35, '#090811');
    dg.addColorStop(1, '#020204');
    c.fillStyle = dg;
    roundedRectPath(c, deskX, deskY, deskW, deskH, 6);
    c.fill();
    c.strokeStyle = 'rgba(201,168,76,0.45)';
    c.lineWidth = 1.3;
    c.stroke();
    // Top edge highlight.
    c.strokeStyle = 'rgba(255,210,117,0.5)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(deskX + 8, deskY + 1);
    c.lineTo(deskX + deskW - 8, deskY + 1);
    c.stroke();

    // Turntables.
    const deckR = Math.min(w * 0.07, deskH * 0.62);
    const deckY = deskY + deskH * 0.44;
    for (let side = 0; side < 2; side++) {
        const dx = cx + (side === 0 ? -1 : 1) * Math.min(w * 0.24, deskW * 0.29);
        c.save();
        // Platter rim.
        c.fillStyle = '#16141f';
        c.beginPath();
        c.arc(dx, deckY, deckR * 1.12, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = 'rgba(201,168,76,0.55)';
        c.lineWidth = 1.2;
        c.stroke();
        // Vinyl.
        const spin = b.playing ? b.now * 3.4 : b.now * 0.25;
        c.save();
        c.translate(dx, deckY);
        c.rotate(spin);
        const vg = c.createRadialGradient(0, 0, deckR * 0.1, 0, 0, deckR);
        vg.addColorStop(0, '#1a1922');
        vg.addColorStop(0.7, '#0b0b12');
        vg.addColorStop(1, '#17161f');
        c.fillStyle = vg;
        c.beginPath();
        c.arc(0, 0, deckR * 0.93, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = 'rgba(201,168,76,0.2)';
        c.lineWidth = 1;
        for (let g = 0; g < 3; g++) {
            c.beginPath();
            c.arc(0, 0, deckR * (0.42 + g * 0.16), 0, Math.PI * 2);
            c.stroke();
        }
        // Gold label.
        c.fillStyle = '#C9A84C';
        c.beginPath();
        c.arc(0, 0, deckR * 0.28, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#0a0810';
        c.beginPath();
        c.arc(0, 0, deckR * 0.07, 0, Math.PI * 2);
        c.fill();
        // Label glint mark to show rotation.
        c.strokeStyle = 'rgba(255,231,160,0.8)';
        c.lineWidth = Math.max(1.4, deckR * 0.06);
        c.beginPath();
        c.moveTo(deckR * 0.32, 0);
        c.lineTo(deckR * 0.6, 0);
        c.stroke();
        c.restore();
        // Tonearm.
        c.strokeStyle = 'rgba(201,168,76,0.65)';
        c.lineWidth = Math.max(1.2, deckR * 0.05);
        c.beginPath();
        c.arc(dx + deckR * 0.95, deckY - deckR * 1.1, deckR * 0.16, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(dx + deckR * 0.95, deckY - deckR * 1.02);
        c.lineTo(dx + deckR * 0.55, deckY - deckR * 0.35);
        c.stroke();
        c.restore();
    }

    // Mixer.
    const mixW = Math.min(w * 0.18, deskW * 0.24);
    const mixX = cx - mixW / 2;
    const mixY = deskY + deskH * 0.15;
    const mixH = deskH * 0.72;
    c.fillStyle = '#0b0a13';
    roundedRectPath(c, mixX, mixY, mixW, mixH, 4);
    c.fill();
    c.strokeStyle = 'rgba(201,168,76,0.35)';
    c.lineWidth = 1;
    c.stroke();
    // VU meters.
    const segs = 8;
    for (let ch = 0; ch < 2; ch++) {
        const vx = mixX + mixW * (0.2 + ch * 0.18);
        const level = Math.min(1, b.bass * 1.05 + (b.playing ? 0.18 * Math.abs(Math.sin(b.now * 6 + ch * 1.3)) : 0.1));
        for (let i = 0; i < segs; i++) {
            const lit = i / segs < level;
            c.fillStyle = lit ? (i > segs - 3 ? '#ff6b6b' : i > segs - 5 ? '#FFD275' : '#4ade80') : 'rgba(255,255,255,0.07)';
            c.fillRect(vx, mixY + mixH - 5 - (i + 1) * ((mixH - 10) / segs), mixW * 0.1, (mixH - 10) / segs - 1.5);
        }
    }
    // Faders + knobs.
    for (let i = 0; i < 2; i++) {
        const fx = mixX + mixW * (0.62 + i * 0.17);
        c.strokeStyle = 'rgba(201,168,76,0.25)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(fx, mixY + 6);
        c.lineTo(fx, mixY + mixH - 6);
        c.stroke();
        const fk = mixY + mixH * (0.35 + i * 0.25);
        c.fillStyle = '#C9A84C';
        c.fillRect(fx - mixW * 0.045, fk - 2, mixW * 0.09, 4);
    }
    c.fillStyle = 'rgba(201,168,76,0.75)';
    for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(mixX + mixW * (0.22 + i * 0.28), mixY + 7, Math.max(2, mixW * 0.032), 0, Math.PI * 2);
        c.fill();
    }

    // Front panel label.
    mono(c, Math.max(7, Math.min(10, w * 0.014)), '600');
    c.textAlign = 'center';
    c.fillStyle = 'rgba(201,168,76,0.4)';
    c.fillText('ONE VIZION RECORDS · DJ BOOTH', cx, deskY + deskH - 4);
    c.restore();
}

export function drawBooth(c: CanvasRenderingContext2D, w: number, h: number, b: BoothState): void {
    drawBoothScene(c, w, h, b);
}
