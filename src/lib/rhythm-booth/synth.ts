// Rhythm Booth — the built-in 120 BPM set, synthesized with Web Audio.
// 24 bars (48 s), four 6-bar sections that match the chart's shape themes.

import { BUILTIN_BPM, BUILTIN_DURATION } from './core';

export interface BuiltinSongHandle {
    sources: AudioScheduledSourceNode[];
}

export function scheduleBuiltinSong(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number,
): BuiltinSongHandle {
    const sources: AudioScheduledSourceNode[] = [];

    // Shared noise buffer for drums.
    const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;

    const track = (node: AudioScheduledSourceNode): void => {
        sources.push(node);
    };

    const envGain = (peak: number, attack: number, hold: number, decay: number, time: number): GainNode => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(peak, time + attack);
        g.gain.setValueAtTime(peak, time + attack + hold);
        g.gain.exponentialRampToValueAtTime(0.0001, time + attack + hold + decay);
        g.connect(dest);
        return g;
    };

    const kick = (time: number): void => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(44, time + 0.12);
        const g = envGain(0.62, 0.004, 0.02, 0.2, time);
        osc.connect(g);
        osc.start(time);
        osc.stop(time + 0.32);
        track(osc);
    };

    const snare = (time: number): void => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1700;
        hp.Q.value = 0.7;
        const g = envGain(0.2, 0.003, 0.01, 0.14, time);
        src.connect(hp);
        hp.connect(g);
        src.start(time, 0, 0.22);
        track(src);

        const body = ctx.createOscillator();
        body.type = 'triangle';
        body.frequency.setValueAtTime(190, time);
        body.frequency.exponentialRampToValueAtTime(120, time + 0.07);
        const bg = envGain(0.08, 0.004, 0.005, 0.08, time);
        body.connect(bg);
        body.start(time);
        body.stop(time + 0.14);
        track(body);
    };

    const hat = (time: number, open: boolean): void => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7600;
        const decay = open ? 0.2 : 0.035;
        const g = envGain(open ? 0.07 : 0.06, 0.002, 0.004, decay, time);
        src.connect(hp);
        hp.connect(g);
        src.start(time, 0.1, decay + 0.05);
        track(src);
    };

    const bass = (time: number, freq: number, dur: number): void => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, time);
        lp.frequency.exponentialRampToValueAtTime(130, time + dur);
        lp.Q.value = 4;
        const g = envGain(0.2, 0.012, dur * 0.35, dur * 0.65, time);
        osc.connect(lp);
        lp.connect(g);
        osc.start(time);
        osc.stop(time + dur + 0.08);
        track(osc);
    };

    const pluck = (time: number, freq: number, dur: number, type: OscillatorType, peak: number): void => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, time);
        lp.frequency.exponentialRampToValueAtTime(700, time + dur);
        const g = envGain(peak, 0.006, dur * 0.2, dur * 0.8, time);
        osc.connect(lp);
        lp.connect(g);
        osc.start(time);
        osc.stop(time + dur + 0.06);
        track(osc);
    };

    const pad = (time: number, freqs: number[], dur: number): void => {
        for (const freq of freqs) {
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            osc.detune.value = (Math.random() - 0.5) * 8;
            const g = envGain(0.03, 0.45, dur * 0.3, dur * 0.6, time);
            osc.connect(g);
            osc.start(time);
            osc.stop(time + dur + 0.1);
            track(osc);
        }
    };

    const beatDur = 60 / BUILTIN_BPM;
    const barDur = beatDur * 4;
    const bars = Math.floor(BUILTIN_DURATION / barDur); // 24
    const roots = [55, 43.65, 65.41, 49]; // A1, F1, C2, G1
    const pentatonic = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

    for (let bar = 0; bar < bars; bar++) {
        const t0 = startTime + bar * barDur;
        const root = roots[bar % roots.length];
        const section = Math.floor(bar / 6); // 0..3

        if (section === 0) {
            pad(t0, [root * 4, root * 6, root * 8], barDur);
        }

        for (let beat = 0; beat < 4; beat++) {
            const tb = t0 + beat * beatDur;
            const isKick = section === 0 ? beat === 0 || beat === 2 : true;
            if (isKick) kick(tb);
            if (beat === 1 || beat === 3) snare(tb);

            hat(tb, false);
            hat(tb + beatDur * 0.5, section >= 2 && beat === 3);

            bass(tb, root, beatDur * 0.42);
            if (section !== 0 || beat % 2 === 1) {
                bass(tb + beatDur * 0.5, root, beatDur * 0.32);
            }

            if (section === 0) {
                if (beat === 0) pluck(tb, pentatonic[bar % 5], 0.5, 'triangle', 0.035);
            } else if (section === 1) {
                pluck(tb, pentatonic[(bar + beat) % 5], 0.32, 'triangle', 0.045);
                if (beat % 2 === 1) {
                    pluck(tb + beatDur * 0.5, pentatonic[(bar * 2 + beat) % 6], 0.26, 'triangle', 0.035);
                }
            } else if (section === 2) {
                for (let k = 0; k < 2; k++) {
                    pluck(
                        tb + k * beatDur * 0.5,
                        pentatonic[(bar * 2 + beat * 2 + k) % 6],
                        0.22,
                        'square',
                        0.032,
                    );
                }
            } else {
                for (let k = 0; k < 4; k++) {
                    pluck(
                        tb + k * beatDur * 0.25,
                        pentatonic[(bar * 3 + beat * 4 + k) % 7],
                        0.14,
                        'square',
                        0.026,
                    );
                }
            }
        }
    }

    return { sources };
}
