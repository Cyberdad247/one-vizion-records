// Thin wrapper over YouTube's IFrame API for the one player on the concert page.
export type YTState = 'playing' | 'paused' | 'ended';
export interface YTControl { play(): void; pause(): void; load(id: string): void; release(): void }

interface YTPlayer { playVideo?(): void; pauseVideo?(): void; loadVideoById?(id: string): void }
type YTApi = { Player: new (el: HTMLIFrameElement, opts: { events: { onStateChange: (e: { data: number }) => void } }) => YTPlayer };
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }

let api: Promise<YTApi> | null = null;
function loadApi(): Promise<YTApi> {
    api ??= new Promise(resolve => {
        if (window.YT?.Player) return resolve(window.YT);
        window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(script);
    });
    return api;
}

const STATES: Record<number, YTState> = { 0: 'ended', 1: 'playing', 2: 'paused' };

export function controlYouTube(frame: HTMLIFrameElement, onState: (s: YTState) => void): YTControl {
    let player: YTPlayer | null = null;
    let released = false;
    loadApi().then(YT => {
        if (released) return;
        player = new YT.Player(frame, { events: { onStateChange: e => { const s = STATES[e.data]; if (s && !released) onState(s); } } });
    });
    return {
        play: () => player?.playVideo?.(),
        pause: () => player?.pauseVideo?.(),
        load: id => player?.loadVideoById?.(id),
        release: () => { released = true; },
    };
}
