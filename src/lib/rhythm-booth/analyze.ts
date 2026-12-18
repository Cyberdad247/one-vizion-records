// Rhythm Booth — beat, onset and section analysis for a decoded .mp4 audio track.

import type { AudioAnalysis, Onset } from './core';

const FRAME = 1024;
const HOP = 512;
const MAX_ANALYZE_SECONDS = 8 * 60;

/** In-place radix-2 FFT. `re` and `im` must have a power-of-two length. */
function fft(re: Float32Array, im: Float32Array): void {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            const tr = re[i];
            re[i] = re[j];
            re[j] = tr;
            const ti = im[i];
            im[i] = im[j];
            im[j] = ti;
        }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const half = len >> 1;
        const angle = (-2 * Math.PI) / len;
        const wRe = Math.cos(angle);
        const wIm = Math.sin(angle);
        for (let i = 0; i < n; i += len) {
            let curRe = 1;
            let curIm = 0;
            for (let k = 0; k < half; k++) {
                const aRe = re[i + k];
                const aIm = im[i + k];
                const bRe = re[i + k + half] * curRe - im[i + k + half] * curIm;
                const bIm = re[i + k + half] * curIm + im[i + k + half] * curRe;
                re[i + k] = aRe + bRe;
                im[i + k] = aIm + bIm;
                re[i + k + half] = aRe - bRe;
                im[i + k + half] = aIm - bIm;
                const nextRe = curRe * wRe - curIm * wIm;
                curIm = curRe * wIm + curIm * wRe;
                curRe = nextRe;
            }
        }
    }
}

function smooth3(src: Float32Array): Float32Array {
    const out = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) {
        const a = src[Math.max(0, i - 1)];
        const b = src[i];
        const c = src[Math.min(src.length - 1, i + 1)];
        out[i] = (a + b * 2 + c) * 0.25;
    }
    return out;
}

function percentile(values: number[], p: number): number {
    if (values.length === 0) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)));
    return sorted[idx];
}

function yieldToUi(): Promise<void> {
    return new Promise(resolve => {
        setTimeout(resolve, 0);
    });
}

export async function analyzeAudioBuffer(buffer: AudioBuffer): Promise<AudioAnalysis> {
    const sr = buffer.sampleRate;
    const duration = buffer.duration;
    const channel0 = buffer.getChannelData(0);
    const channel1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;

    const maxSamples = Math.min(channel0.length, Math.floor(MAX_ANALYZE_SECONDS * sr));
    const frames = Math.max(1, Math.floor((maxSamples - FRAME) / HOP) + 1);

    // Hann window.
    const win = new Float32Array(FRAME);
    for (let i = 0; i < FRAME; i++) {
        win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1));
    }

    const lowBin = Math.max(2, Math.round((180 * FRAME) / sr));
    const midBin = Math.max(lowBin + 2, Math.round((2200 * FRAME) / sr));
    const highBin = Math.min(Math.floor(FRAME / 2), Math.max(midBin + 2, Math.round((9000 * FRAME) / sr)));

    const flux = new Float32Array(frames);
    const lowFlux = new Float32Array(frames);
    const highFlux = new Float32Array(frames);
    const lowEnergy = new Float32Array(frames);
    const midEnergy = new Float32Array(frames);
    const highEnergy = new Float32Array(frames);

    const re = new Float32Array(FRAME);
    const im = new Float32Array(FRAME);
    let prevMag = new Float32Array(FRAME / 2 + 1);
    let curMag = new Float32Array(FRAME / 2 + 1);

    for (let f = 0; f < frames; f++) {
        const off = f * HOP;
        for (let i = 0; i < FRAME; i++) {
            const idx = off + i;
            let sample = channel0[idx] ?? 0;
            if (channel1) sample = (sample + (channel1[idx] ?? 0)) * 0.5;
            re[i] = sample * win[i];
            im[i] = 0;
        }
        fft(re, im);

        let totalFlux = 0;
        let lowF = 0;
        let highF = 0;
        let lowE = 0;
        let midE = 0;
        let highE = 0;
        for (let k = 1; k <= highBin; k++) {
            const mag = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
            curMag[k] = mag;
            const diff = mag - prevMag[k];
            const energy = mag * mag;
            if (k <= lowBin) {
                lowE += energy;
                if (diff > 0) lowF += diff;
            } else if (k <= midBin) {
                midE += energy;
            } else {
                highE += energy;
                if (diff > 0) highF += diff;
            }
            if (diff > 0) totalFlux += diff;
        }
        flux[f] = totalFlux;
        lowFlux[f] = lowF;
        highFlux[f] = highF;
        lowEnergy[f] = lowE;
        midEnergy[f] = midE;
        highEnergy[f] = highE;

        const tmp = prevMag;
        prevMag = curMag;
        curMag = tmp;
        curMag[0] = 0;

        if (f % 350 === 349) await yieldToUi();
    }

    // Normalize the onset envelope using mean/std (z-score).
    const smoothed = smooth3(flux);
    let mean = 0;
    for (let i = 0; i < frames; i++) mean += smoothed[i];
    mean /= frames;
    let variance = 0;
    for (let i = 0; i < frames; i++) {
        const d = smoothed[i] - mean;
        variance += d * d;
    }
    const std = Math.sqrt(variance / frames) + 1e-9;
    const z = new Float32Array(frames);
    const pos = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
        const v = (smoothed[i] - mean) / std;
        z[i] = v;
        pos[i] = v > 0 ? v : 0;
    }

    // ── Onset peaks (local maxima over a short window, above a local mean) ──
    const onsets: Onset[] = [];
    const frameSec = HOP / sr;
    const peakRadiusFrames = 14;
    for (let f = 2; f < frames - 2; f++) {
        const v = z[f];
        if (v <= 0.4) continue;
        if (!(v >= z[f - 1] && v >= z[f + 1] && v >= z[f - 2] && v >= z[f + 2])) continue;
        const a = Math.max(0, f - peakRadiusFrames);
        const b = Math.min(frames - 1, f + peakRadiusFrames);
        let localSum = 0;
        for (let i = a; i <= b; i++) localSum += pos[i];
        const localMean = localSum / (b - a + 1);
        if (v < localMean * 1.6 + 0.35) continue;
        const time = (f * HOP + FRAME / 2) / sr;
        if (time < 0.25 || time > duration - 0.05) continue;
        const lf = lowFlux[f];
        const hf = highFlux[f];
        const low = Math.max(0, Math.min(1, lf / (lf + hf + 1e-9)));
        onsets.push({ time, strength: v, low });
    }

    // ── Tempo: autocorrelation of the onset envelope, 60–200 BPM ──────────
    let bestBpm = 120;
    let bestScore = -Infinity;
    const scanFrames = frames;
    for (let bpm = 60; bpm <= 200; bpm += 0.5) {
        const lag = 60 / bpm / frameSec; // in frames (fractional)
        const whole = Math.floor(lag);
        const frac = lag - whole;
        if (whole + 2 >= scanFrames) continue;
        let sum = 0;
        let weight = 0;
        for (let i = 0; i + whole + 1 < scanFrames; i += 2) {
            const a = pos[i];
            if (a <= 0) continue;
            const b = pos[i + whole] * (1 - frac) + pos[i + whole + 1] * frac;
            sum += a * b;
            weight += a;
        }
        const corr = sum / (weight + 1e-9);
        // Mild prior around 120 BPM so sparse / double-tempo tracks stay sane.
        const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.95, 2));
        const score = corr * (0.72 + 0.28 * prior);
        if (score > bestScore) {
            bestScore = score;
            bestBpm = bpm;
        }
    }
    let bpm = bestBpm;
    if (bpm > 180) bpm /= 2;
    if (bpm < 70) bpm *= 2;
    // Refine to 0.1 BPM around the winner (cheap re-scan).
    let refinedBpm = bpm;
    let refinedScore = -Infinity;
    for (let cand = bpm - 1.5; cand <= bpm + 1.5; cand += 0.1) {
        const lag = 60 / cand / frameSec;
        const whole = Math.floor(lag);
        const frac = lag - whole;
        if (whole + 2 >= scanFrames) continue;
        let sum = 0;
        let weight = 0;
        for (let i = 0; i + whole + 1 < scanFrames; i += 2) {
            const a = pos[i];
            if (a <= 0) continue;
            const b = pos[i + whole] * (1 - frac) + pos[i + whole + 1] * frac;
            sum += a * b;
            weight += a;
        }
        const corr = sum / (weight + 1e-9);
        if (corr > refinedScore) {
            refinedScore = corr;
            refinedBpm = cand;
        }
    }
    bpm = Math.round(refinedBpm * 10) / 10;
    if (bpm < 60) bpm *= 2;
    if (bpm > 200) bpm /= 2;

    const beatPeriod = 60 / bpm;

    // ── Beat phase: shift the grid to line up with the strongest onsets ────
    let beatOffset = 0;
    let bestPhaseScore = -Infinity;
    const phaseSteps = 40;
    const phaseLimit = Math.min(duration, MAX_ANALYZE_SECONDS);
    for (let p = 0; p < phaseSteps; p++) {
        const phase = (p / phaseSteps) * beatPeriod;
        let sum = 0;
        let count = 0;
        for (let t = phase; t < phaseLimit; t += beatPeriod) {
            const fi = Math.round((t * sr - FRAME / 2) / HOP);
            if (fi >= 1 && fi < frames - 1) {
                sum += pos[fi] + 0.5 * (pos[fi - 1] + pos[fi + 1]);
                count++;
            }
        }
        const score = sum / Math.max(1, count);
        if (score > bestPhaseScore) {
            bestPhaseScore = score;
            beatOffset = phase;
        }
    }

    // ── Sections: split bars where the texture changes most ────────────────
    const sections: { start: number; end: number }[] = [];
    const barLength = beatPeriod * 4;
    const barCount = Math.floor((Math.min(duration, MAX_ANALYZE_SECONDS) - beatOffset) / barLength);

    if (barCount >= 12) {
        const dims = 4;
        const features: number[][] = [];
        for (let b = 0; b < barCount; b++) {
            const startTime = beatOffset + b * barLength;
            const f0 = Math.max(0, Math.floor((startTime * sr) / HOP));
            const f1 = Math.min(frames, Math.floor(((startTime + barLength) * sr) / HOP));
            let l = 0;
            let m = 0;
            let hi = 0;
            let fl = 0;
            const n = Math.max(1, f1 - f0);
            for (let f = f0; f < f1; f++) {
                l += Math.log1p(lowEnergy[f]);
                m += Math.log1p(midEnergy[f]);
                hi += Math.log1p(highEnergy[f]);
                fl += flux[f];
            }
            features.push([l / n, m / n, hi / n, fl / n]);
        }
        // Per-dimension z-score so no single band dominates.
        for (let d = 0; d < dims; d++) {
            let mu = 0;
            for (let b = 0; b < barCount; b++) mu += features[b][d];
            mu /= barCount;
            let va = 0;
            for (let b = 0; b < barCount; b++) va += (features[b][d] - mu) ** 2;
            const sd = Math.sqrt(va / barCount) + 1e-6;
            for (let b = 0; b < barCount; b++) features[b][d] = (features[b][d] - mu) / sd;
        }

        const dist = (a: number[], b: number[]) => {
            let s = 0;
            for (let d = 0; d < dims; d++) s += (a[d] - b[d]) ** 2;
            return Math.sqrt(s);
        };
        const barMean = (from: number, to: number): number[] => {
            const out = new Array<number>(dims).fill(0);
            let n = 0;
            for (let b = Math.max(0, from); b < Math.min(barCount, to); b++) {
                for (let d = 0; d < dims; d++) out[d] += features[b][d];
                n++;
            }
            if (n > 0) for (let d = 0; d < dims; d++) out[d] /= n;
            return out;
        };

        const win = 2;
        const boundaryScores: { bar: number; score: number }[] = [];
        for (let b = win; b <= barCount - win; b++) {
            boundaryScores.push({ bar: b, score: dist(barMean(b - win, b), barMean(b, b + win)) });
        }
        const scoreValues = boundaryScores.map(s => s.score);
        const maxScore = scoreValues.length ? Math.max(...scoreValues) : 0;
        const avgScore = scoreValues.length ? scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length : 0;
        const boundaries: number[] = [];
        if (maxScore > 0.9) {
            const sorted = boundaryScores.slice().sort((a, b) => b.score - a.score);
            const threshold = Math.max(avgScore * 1.35, maxScore * 0.42);
            for (const cand of sorted) {
                if (boundaries.length >= 7) break;
                if (cand.score < threshold) break;
                if (cand.bar < 4 || cand.bar > barCount - 4) continue;
                if (boundaries.some(b => Math.abs(b - cand.bar) < 8)) continue;
                boundaries.push(cand.bar);
            }
        }
        boundaries.sort((a, b) => a - b);

        if (boundaries.length === 0) {
            // Uniform fallback: a new section every 16 bars.
            for (let b = 16; b < barCount - 4; b += 16) boundaries.push(b);
        }

        let cursor = 0;
        for (const b of boundaries) {
            const start = cursor === 0 ? 0 : beatOffset + cursor * barLength;
            const end = beatOffset + b * barLength;
            if (end - start > 1.5) sections.push({ start, end });
            cursor = b;
        }
        const tailStart = cursor === 0 ? 0 : beatOffset + cursor * barLength;
        sections.push({ start: Math.min(tailStart, duration), end: duration });
    }

    if (sections.length === 0) sections.push({ start: 0, end: duration });

    // Keep at most 8 sections; merge/trim if needed.
    if (sections.length > 8) {
        const merged: { start: number; end: number }[] = [];
        for (let i = 0; i < 8; i++) {
            const from = Math.floor((i * sections.length) / 8);
            const to = Math.floor(((i + 1) * sections.length) / 8) - 1;
            merged.push({ start: sections[from].start, end: sections[Math.max(from, to)].end });
        }
        sections.length = 0;
        sections.push(...merged);
    }

    // Drop onsets that are far weaker than typical strong peaks (keeps charts clean).
    const strengths = onsets.map(o => o.strength);
    const floor = strengths.length ? percentile(strengths, 0.15) : 0;
    const filtered = onsets.filter(o => o.strength >= floor);

    return {
        duration,
        bpm,
        beatPeriod,
        beatOffset,
        onsets: filtered,
        sections,
    };
}
