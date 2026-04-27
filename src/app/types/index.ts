export interface Track {
    id?: string;
    title: string;
    artist: string;
    duration?: string;
    cover_url: string;
    audio_url: string;
    bpm?: number;
}

export interface PlaybackState {
    isPlaying: boolean;
    currentTime: number;
    currentTrack: Track | null;
}

